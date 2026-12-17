import { describe, beforeAll, afterAll, beforeEach, expect, test } from '@jest/globals';
/**
 * Concurrency & Timing Integration Tests against Real PostgreSQL 16 (PA5-05)
 * ESM-compatible with src/api/package.json ("type": "module").
 * Requires dedicated TEST_DATABASE_URL (never falls back to DATABASE_URL).
 */

import crypto from 'node:crypto';
import pg from 'pg';
import { resetDatabase } from '../../scripts/db-reset.js';
import { BookingRepository } from '../../src/modules/booking/booking.repository.js';
import { BookingService } from '../../src/modules/booking/booking.service.js';

const { Pool } = pg;
const TEST_DB_URL = process.env.TEST_DATABASE_URL?.trim();

describe('Hold & Booking Concurrency Invariants (PostgreSQL 16 — NFR-02 / NFR-03)', () => {
  let pool;
  let repo;
  let service;
  let currentNow;

  beforeAll(async () => {
    if (!TEST_DB_URL) {
      throw new Error(
        'TEST_DATABASE_URL is required to run hold-concurrency.test.js. Refusing to run against DATABASE_URL.'
      );
    }
    pool = new Pool({ connectionString: TEST_DB_URL, max: 15 });
    repo = new BookingRepository(pool);
    currentNow = new Date('2026-12-20T08:00:00.000Z');
    service = new BookingService({
      repository: repo,
      clock: () => currentNow,
    });
  });

  beforeEach(async () => {
    currentNow = new Date('2026-12-20T08:00:00.000Z');
    service.presenceMap.clear();
    await resetDatabase({ useTest: true, seedName: 'test', logger: { log: () => {} } });
  });

  afterAll(async () => {
    if (pool) await pool.end();
  });

  async function assertZeroOverlaps() {
    const res = await pool.query(`
      SELECT a.id AS a_id, b.id AS b_id
      FROM schedule_entry a
      JOIN schedule_entry b
        ON a.court_id = b.court_id
       AND a.id < b.id
       AND a.is_active = true
       AND b.is_active = true
       AND tstzrange(a.start_time, a.end_time, '[)') && tstzrange(b.start_time, b.end_time, '[)')
    `);
    expect(res.rowCount).toBe(0);
  }

  test('TC-118 (NFR-02): 10 independent concurrent runs on C1 19:00 yield exactly 1 hold and 1 booking each', async () => {
    const targetSlot = '2026-12-20T12:00:00.000Z';

    for (let run = 1; run <= 10; run += 1) {
      await resetDatabase({ useTest: true, seedName: 'test', logger: { log: () => {} } });
      service.presenceMap.clear();

      const results = await Promise.allSettled([
        service.createHold('3', 'PLAYER', '1', [{ courtId: '1', slotStartTimes: [targetSlot] }], false, {
          idempotencyKey: crypto.randomUUID(),
          path: '/api/v1/holds',
        }),
        service.createHold('4', 'PLAYER', '1', [{ courtId: '1', slotStartTimes: [targetSlot] }], false, {
          idempotencyKey: crypto.randomUUID(),
          path: '/api/v1/holds',
        }),
      ]);

      const fulfilled = results.filter((r) => r.status === 'fulfilled');
      const rejected = results.filter((r) => r.status === 'rejected');

      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);
      expect(rejected[0].reason.httpStatus).toBe(409);
      expect(rejected[0].reason.code).toBe('SLOT_CONFLICT');

      const winnerHoldId = fulfilled[0].value.body.holdId;
      const winnerUserId = results[0].status === 'fulfilled' ? '3' : '4';

      const confirmed = await service.confirmBooking(winnerUserId, winnerHoldId, false, {
        idempotencyKey: crypto.randomUUID(),
        path: `/api/v1/holds/${winnerHoldId}/confirm`,
      });
      expect(confirmed.httpStatus).toBe(201);
      await assertZeroOverlaps();
    }
  }, 60000);

  test('TC-119: concurrent overlapping multi-court selections leave zero partial holds', async () => {
    const results = await Promise.allSettled([
      service.createHold(
        '3',
        'PLAYER',
        '1',
        [
          { courtId: '1', slotStartTimes: ['2026-12-20T11:00:00.000Z'] },
          { courtId: '2', slotStartTimes: ['2026-12-20T11:00:00.000Z'] },
        ],
        false,
        { idempotencyKey: crypto.randomUUID(), path: '/api/v1/holds' }
      ),
      service.createHold(
        '4',
        'PLAYER',
        '1',
        [
          { courtId: '2', slotStartTimes: ['2026-12-20T11:00:00.000Z'] },
          { courtId: '1', slotStartTimes: ['2026-12-20T11:00:00.000Z'] },
        ],
        false,
        { idempotencyKey: crypto.randomUUID(), path: '/api/v1/holds' }
      ),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason.httpStatus).toBe(409);

    const activeHolds = await pool.query("SELECT * FROM hold WHERE status = 'ACTIVE'");
    expect(activeHolds.rowCount).toBe(1);
    await assertZeroOverlaps();
  });

  test('TC-123: player APP hold vs owner IN_PERSON direct hold on same slot yields exactly one winner', async () => {
    const targetSlot = '2026-12-20T11:00:00.000Z';
    const results = await Promise.allSettled([
      service.createHold('3', 'PLAYER', '1', [{ courtId: '1', slotStartTimes: [targetSlot] }], false, {
        idempotencyKey: crypto.randomUUID(),
        path: '/api/v1/holds',
      }),
      service.createHold('1', 'FACILITY_OWNER', '1', [{ courtId: '1', slotStartTimes: [targetSlot] }], true, {
        idempotencyKey: crypto.randomUUID(),
        path: '/api/v1/owner/facilities/1/direct-holds',
      }),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
    await assertZeroOverlaps();
  });

  test('TC-132: concurrent confirm calls for the same hold create exactly one booking', async () => {
    const hold = await service.createHold(
      '3',
      'PLAYER',
      '1',
      [{ courtId: '1', slotStartTimes: ['2026-12-20T11:00:00.000Z'] }],
      false,
      { idempotencyKey: crypto.randomUUID(), path: '/api/v1/holds' }
    );

    const results = await Promise.allSettled([
      service.confirmBooking('3', hold.body.holdId, false, {
        idempotencyKey: crypto.randomUUID(),
        path: `/api/v1/holds/${hold.body.holdId}/confirm`,
      }),
      service.confirmBooking('3', hold.body.holdId, false, {
        idempotencyKey: crypto.randomUUID(),
        path: `/api/v1/holds/${hold.body.holdId}/confirm`,
      }),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);

    const bookings = await pool.query('SELECT * FROM booking WHERE hold_id = $1', [hold.body.holdId]);
    expect(bookings.rowCount).toBe(1);
  });

  test('TC-133: concurrent confirm and ReleaseJob at expiry yield one consistent outcome', async () => {
    const hold = await service.createHold(
      '3',
      'PLAYER',
      '1',
      [{ courtId: '1', slotStartTimes: ['2026-12-20T11:00:00.000Z'] }],
      false,
      { idempotencyKey: crypto.randomUUID(), path: '/api/v1/holds' }
    );

    currentNow = new Date('2026-12-20T08:05:00.000Z');

    const [confirmResult] = await Promise.allSettled([
      service.confirmBooking('3', hold.body.holdId, false, {
        idempotencyKey: crypto.randomUUID(),
        path: `/api/v1/holds/${hold.body.holdId}/confirm`,
      }),
      service.releaseExpiredHolds(currentNow),
    ]);

    expect(confirmResult.status).toBe('rejected');
    expect([409]).toContain(confirmResult.reason.httpStatus);

    const holdRow = (await pool.query('SELECT status FROM hold WHERE id = $1', [hold.body.holdId])).rows[0];
    expect(holdRow.status).toBe('RELEASED');

    const bookings = await pool.query('SELECT * FROM booking WHERE hold_id = $1', [hold.body.holdId]);
    expect(bookings.rowCount).toBe(0);
  });
});
