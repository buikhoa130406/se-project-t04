/**
 * Integration Tests — PostgreSQL 16 Schedule Constraints & Atomicity (PA5-02)
 * ESM-compatible with src/api/package.json ("type": "module").
 *
 * Verifies:
 *  - Dedicated TEST_DATABASE_URL enforcement (never falls back to DATABASE_URL)
 *  - btree_gist extension & GiST EXCLUDE constraint (23P01) preventing overlapping HOLD/BOOKING/BLOCK
 *  - Adjacent half-open ranges [18:00, 18:30) and [18:30, 19:00) are allowed
 *  - Full transaction rollback (All-or-Nothing) when one slot in a multi-court hold conflicts
 *  - 30-minute boundary & sub-second alignment (23514)
 *  - Fixed 5-minute hold expiry (23514), 1 ACTIVE hold/user (23505)
 *  - BLOCK rows cannot be deactivated (23514)
 *  - api_request_result idempotency table & advisory lock helper
 */

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import bcrypt from 'bcryptjs';
import pg from 'pg';
import { resolveDatabaseUrl } from '../../scripts/db-migrate.js';
import { resetDatabase } from '../../scripts/db-reset.js';

const { Pool } = pg;

describe('Dedicated TEST_DATABASE_URL safety guard (PA5-02)', () => {
  const origTestUrl = process.env.TEST_DATABASE_URL;
  const origDbUrl = process.env.DATABASE_URL;

  afterEach(() => {
    if (origTestUrl === undefined) delete process.env.TEST_DATABASE_URL;
    else process.env.TEST_DATABASE_URL = origTestUrl;
    if (origDbUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = origDbUrl;
  });

  test('refuses to fall back to DATABASE_URL when TEST_DATABASE_URL is missing in test mode', () => {
    delete process.env.TEST_DATABASE_URL;
    process.env.DATABASE_URL = 'postgres://postgres:postgres@127.0.0.1:5432/courtconnect_dev';
    expect(() => resolveDatabaseUrl(true)).toThrow(/Missing TEST_DATABASE_URL/i);
  });

  test('refuses when TEST_DATABASE_URL equals DATABASE_URL', () => {
    const shared = 'postgres://postgres:postgres@127.0.0.1:5432/courtconnect_test';
    process.env.TEST_DATABASE_URL = shared;
    process.env.DATABASE_URL = shared;
    expect(() => resolveDatabaseUrl(true)).toThrow(/must not equal DATABASE_URL/i);
  });
});

const TEST_DB_URL = process.env.TEST_DATABASE_URL?.trim();

describe('PostgreSQL schedule_entry GiST constraints & transaction atomicity (PA5-02)', () => {
  let pool;

  beforeAll(async () => {
    if (!TEST_DB_URL) {
      throw new Error(
        'TEST_DATABASE_URL is required to run schedule-constraints.test.js. Refusing to run against DATABASE_URL.'
      );
    }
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
      await createHoldWithSlot(client, {
        userId: 3,
        facilityId: 1,
        courtId: 1,
        startTime: '2026-12-20 18:00:00+07',
        endTime: '2026-12-20 19:00:00+07',
      });

      await expect(
        createHoldWithSlot(client, {
          userId: 4,
          facilityId: 1,
          courtId: 1,
          startTime: '2026-12-20 18:30:00+07',
          endTime: '2026-12-20 19:30:00+07',
        })
      ).rejects.toMatchObject({ code: '23P01' });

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

      await client.query('BEGIN');
      let caughtError = null;
      try {
        const holdRes = await client.query(
          "INSERT INTO hold (user_id, facility_id, source) VALUES (3, 1, 'APP') RETURNING id"
        );
        const holdId = holdRes.rows[0].id;

        await client.query(
          `INSERT INTO schedule_entry (court_id, facility_id, start_time, end_time, entry_type, hold_id, unit_price)
           VALUES (2, 1, '2026-12-20 18:00:00+07', '2026-12-20 19:00:00+07', 'HOLD', $1, 100000)`,
          [holdId]
        );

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
      await expect(
        createHoldWithSlot(client, {
          userId: 3,
          facilityId: 1,
          courtId: 1,
          startTime: '2026-12-20 18:15:00+07',
          endTime: '2026-12-20 19:00:00+07',
        })
      ).rejects.toMatchObject({ code: '23514' });

      await expect(
        createHoldWithSlot(client, {
          userId: 3,
          facilityId: 1,
          courtId: 1,
          startTime: '2026-12-20 18:00:00.250+07',
          endTime: '2026-12-20 19:00:00+07',
        })
      ).rejects.toMatchObject({ code: '23514' });

      await expect(
        client.query(
          `INSERT INTO hold (user_id, facility_id, source, expires_at)
           VALUES (3, 1, 'APP', now() + interval '10 minutes')`
        )
      ).rejects.toMatchObject({ code: '23514' });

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

      const lockKeyRes = await client.query(
        "SELECT idempotency_lock_key(3, 'POST', '/api/v1/holds', '00000000-0000-4000-8000-000000000001') AS k"
      );
      expect(lockKeyRes.rows[0].k).toBeTruthy();

      await client.query(
        `INSERT INTO api_request_result
           (user_id, method, path, idempotency_key, request_hash, status, http_status, response_body)
         VALUES (3, 'POST', '/api/v1/holds', '00000000-0000-4000-8000-000000000001', 'abc123', 'COMPLETED', 201, '{"holdId":"10"}'::jsonb)`
      );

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

  test(
    'verifies bcrypt.compare passes for seeded FACILITY_OWNER and PLAYER accounts in test.sql and demo.sql (NFR-05)',
    async () => {
      const expectedRoles = [
        { id: 1, role: 'FACILITY_OWNER' },
        { id: 2, role: 'FACILITY_OWNER' },
        { id: 3, role: 'PLAYER' },
        { id: 4, role: 'PLAYER' },
      ];

      const verifySeededUsers = async (expectedPassword) => {
        const res = await pool.query(
          'SELECT id, email, role, password_hash FROM app_user ORDER BY id ASC'
        );
        expect(res.rows.map((r) => ({ id: Number(r.id), role: r.role }))).toEqual(expectedRoles);

        for (const row of res.rows) {
          expect(row.password_hash).toMatch(/^\$2[ab]\$10\$/);
          expect(await bcrypt.compare(expectedPassword, row.password_hash)).toBe(true);
          expect(await bcrypt.compare('WrongPassword123!', row.password_hash)).toBe(false);
        }
      };

      // beforeEach already ran resetDatabase({ seedName: 'test' })
      await verifySeededUsers('TestPass123!');

      await resetDatabase({ useTest: true, seedName: 'demo', logger: { log: () => {} } });
      await verifySeededUsers('DemoPass123!');
    },
    15000
  );
});
