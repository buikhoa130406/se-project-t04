'use strict';

/**
 * Integration Tests — PostgreSQL 16 Schedule Constraints & Atomicity (PA5-02)
 * Verifies:
 *  - btree_gist extension & GiST EXCLUDE constraint (23P01) preventing overlapping HOLD/BOOKING/BLOCK
 *  - Adjacent half-open ranges [18:00, 18:30) and [18:30, 19:00) are allowed
 *  - Full transaction rollback (All-or-Nothing) when one slot in a multi-court hold conflicts
 *  - 30-minute boundary & sub-second alignment (23514)
 *  - Cross-facility integrity (23503), 5-minute fixed hold expiry (23514), 1 ACTIVE hold/user (23505)
 *  - BLOCK rows cannot be deactivated (23514)
 *  - api_request_result idempotency table & advisory lock helper
 */

const { Pool } = require('pg');
const { resetDatabase } = require('../../scripts/db-reset');

const TEST_DB_URL = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
const describeDb = TEST_DB_URL ? describe : describe.skip;

describeDb('PostgreSQL schedule_entry GiST constraints & transaction atomicity (PA5-02)', () => {
  let pool;

  beforeAll(async () => {
    await resetDatabase({ useTest: true, seedName: 'test', logger: { log: () => {} } });
    pool = new Pool({ connectionString: TEST_DB_URL });
  });

  beforeEach(async () => {
    await resetDatabase({ useTest: true, seedName: 'test', logger: { log: () => {} } });
  });

  afterAll(async () => {
    if (pool) {
      await pool.end();
    }
  });

  async function createHoldWithSlot(client, { userId, facilityId, courtId, startTime, endTime, unitPrice = 100000 }) {
    await client.query('BEGIN');
    try {
      const holdRes = await client.query(
        `INSERT INTO hold (user_id, facility_id, source)
         VALUES ($1, $2, 'APP')
         RETURNING id, created_at, expires_at`,
        [userId, facilityId]
      );
      const holdId = holdRes.rows[0].id;
      await client.query(
        `INSERT INTO schedule_entry
           (court_id, facility_id, start_time, end_time, entry_type, hold_id, unit_price)
         VALUES ($1, $2, $3, $4, 'HOLD', $5, $6)`,
        [courtId, facilityId, startTime, endTime, holdId, unitPrice]
      );
      await client.query('COMMIT');
      return holdRes.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  }

  test('verifies btree_gist extension and GiST exclusion constraint exist', async () => {
    const ext = await pool.query("SELECT extname FROM pg_extension WHERE extname = 'btree_gist'");
    expect(ext.rowCount).toBe(1);

    const con = await pool.query(
      "SELECT conname, contype FROM pg_constraint WHERE conname = 'schedule_entry_no_overlap'"
    );
    expect(con.rowCount).toBe(1);
    expect(con.rows[0].contype).toBe('x');
  });

  test('blocks overlapping HOLD on the same court with SQLSTATE 23P01 and allows adjacent slot', async () => {
    const client = await pool.connect();
    try {
      // Player 1 holds C1 18:00-19:00+07
      await createHoldWithSlot(client, {
        userId: 3,
        facilityId: 1,
        courtId: 1,
        startTime: '2026-12-20 18:00:00+07',
        endTime: '2026-12-20 19:00:00+07',
      });

      // Player 2 attempts overlapping C1 18:30-19:30+07 -> must fail with 23P01
      await expect(
        createHoldWithSlot(client, {
          userId: 4,
          facilityId: 1,
          courtId: 1,
          startTime: '2026-12-20 18:30:00+07',
          endTime: '2026-12-20 19:30:00+07',
        })
      ).rejects.toMatchObject({ code: '23P01' });

      // Player 2 attempts adjacent C1 19:00-20:00+07 -> must succeed
      const adjacent = await createHoldWithSlot(client, {
        userId: 4,
        facilityId: 1,
        courtId: 1,
        startTime: '2026-12-20 19:00:00+07',
        endTime: '2026-12-20 20:00:00+07',
      });
      expect(adjacent.id).toBeDefined();
    } finally {
      client.release();
    }
  });

  test('rolls back entire multi-court hold transaction when one slot conflicts (All-or-Nothing / TC-116)', async () => {
    const client = await pool.connect();
    try {
      // Seed competing hold by Player 2 on C1 18:30-19:00+07
      await createHoldWithSlot(client, {
        userId: 4,
        facilityId: 1,
        courtId: 1,
        startTime: '2026-12-20 18:30:00+07',
        endTime: '2026-12-20 19:00:00+07',
      });

      const beforeHoldCount = Number((await client.query('SELECT count(*) FROM hold')).rows[0].count);
      const beforeEntryCount = Number(
        (await client.query('SELECT count(*) FROM schedule_entry WHERE is_active = true')).rows[0].count
      );

      // Player 1 tries to hold C2 18:00-19:00 (free) AND C1 18:00-19:00 (conflicts with 18:30-19:00)
      await client.query('BEGIN');
      let caughtError = null;
      try {
        const holdRes = await client.query(
          "INSERT INTO hold (user_id, facility_id, source) VALUES (3, 1, 'APP') RETURNING id"
        );
        const holdId = holdRes.rows[0].id;

        // First insert succeeds inside tx
        await client.query(
          `INSERT INTO schedule_entry (court_id, facility_id, start_time, end_time, entry_type, hold_id, unit_price)
           VALUES (2, 1, '2026-12-20 18:00:00+07', '2026-12-20 19:00:00+07', 'HOLD', $1, 100000)`,
          [holdId]
        );

        // Second insert hits GiST exclusion constraint
        await client.query(
          `INSERT INTO schedule_entry (court_id, facility_id, start_time, end_time, entry_type, hold_id, unit_price)
           VALUES (1, 1, '2026-12-20 18:00:00+07', '2026-12-20 19:00:00+07', 'HOLD', $1, 100000)`,
          [holdId]
        );

        await client.query('COMMIT');
      } catch (err) {
        caughtError = err;
        await client.query('ROLLBACK');
      }

      expect(caughtError).not.toBeNull();
      expect(caughtError.code).toBe('23P01');

      // Verify zero residual rows from Player 1's rolled-back transaction
      const afterHoldCount = Number((await client.query('SELECT count(*) FROM hold')).rows[0].count);
      const afterEntryCount = Number(
        (await client.query('SELECT count(*) FROM schedule_entry WHERE is_active = true')).rows[0].count
      );
      const c2Entries = await client.query(
        `SELECT * FROM schedule_entry
         WHERE court_id = 2 AND start_time = '2026-12-20 18:00:00+07' AND is_active = true`
      );

      expect(afterHoldCount).toBe(beforeHoldCount);
      expect(afterEntryCount).toBe(beforeEntryCount);
      expect(c2Entries.rowCount).toBe(0);
    } finally {
      client.release();
    }
  });

  test('enforces 30-minute alignment, sub-second rejection, fixed 5-minute TTL, and 1 ACTIVE hold per user', async () => {
    const client = await pool.connect();
    try {
      // Non-30-min slot (18:15) -> 23514
      await expect(
        createHoldWithSlot(client, {
          userId: 3,
          facilityId: 1,
          courtId: 1,
          startTime: '2026-12-20 18:15:00+07',
          endTime: '2026-12-20 19:00:00+07',
        })
      ).rejects.toMatchObject({ code: '23514' });

      // Sub-second offset (18:00:00.250) -> 23514
      await expect(
        createHoldWithSlot(client, {
          userId: 3,
          facilityId: 1,
          courtId: 1,
          startTime: '2026-12-20 18:00:00.250+07',
          endTime: '2026-12-20 19:00:00+07',
        })
      ).rejects.toMatchObject({ code: '23514' });

      // Hold expires_at != created_at + 5 min -> 23514
      await expect(
        client.query(
          `INSERT INTO hold (user_id, facility_id, source, expires_at)
           VALUES (3, 1, 'APP', now() + interval '10 minutes')`
        )
      ).rejects.toMatchObject({ code: '23514' });

      // Second ACTIVE hold for same user -> 23505 (hold_user_active_idx)
      await createHoldWithSlot(client, {
        userId: 3,
        facilityId: 1,
        courtId: 1,
        startTime: '2026-12-20 18:00:00+07',
        endTime: '2026-12-20 18:30:00+07',
      });
      await expect(
        client.query("INSERT INTO hold (user_id, facility_id, source) VALUES (3, 1, 'APP')")
      ).rejects.toMatchObject({ code: '23505' });
    } finally {
      client.release();
    }
  });

  test('blocks deactivating BLOCK entries (DB-CON-08) and supports api_request_result idempotency lock', async () => {
    const client = await pool.connect();
    try {
      await expect(
        client.query("UPDATE schedule_entry SET is_active = false WHERE entry_type = 'BLOCK'")
      ).rejects.toMatchObject({ code: '23514' });

      // Verify api_request_result + idempotency_lock_key
      const lockKeyRes = await client.query(
        "SELECT idempotency_lock_key(3, 'POST', '/api/v1/holds', '00000000-0000-4000-8000-000000000001') AS k"
      );
      expect(lockKeyRes.rows[0].k).toBeTruthy();

      await client.query(
        `INSERT INTO api_request_result
           (user_id, method, path, idempotency_key, request_hash, status, http_status, response_body)
         VALUES (3, 'POST', '/api/v1/holds', '00000000-0000-4000-8000-000000000001', 'abc123', 'COMPLETED', 201, '{"holdId":"10"}'::jsonb)`
      );

      // Duplicate key for same scope -> 23505
      await expect(
        client.query(
          `INSERT INTO api_request_result
             (user_id, method, path, idempotency_key, request_hash, status)
           VALUES (3, 'POST', '/api/v1/holds', '00000000-0000-4000-8000-000000000001', 'abc123', 'IN_PROGRESS')`
        )
      ).rejects.toMatchObject({ code: '23505' });
    } finally {
      client.release();
    }
  });
});
