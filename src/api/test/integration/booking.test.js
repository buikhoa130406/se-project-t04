import { describe, beforeAll, afterAll, beforeEach, expect, test } from '@jest/globals';
/**
 * Integration Tests — Booking & Notifications API against Real PostgreSQL 16 (PA5-05)
 * ESM-compatible with src/api/package.json ("type": "module").
 * Requires dedicated TEST_DATABASE_URL (never falls back to DATABASE_URL).
 */

import crypto from 'node:crypto';
import pg from 'pg';
import { resetDatabase } from '../../scripts/db-reset.js';
import { BookingRepository } from '../../src/modules/booking/booking.repository.js';
import { BookingService } from '../../src/modules/booking/booking.service.js';
import { NotificationsRepository } from '../../src/modules/notifications/notifications.repository.js';
import { NotificationsService } from '../../src/modules/notifications/notifications.service.js';

const { Pool } = pg;
const TEST_DB_URL = process.env.TEST_DATABASE_URL?.trim();

describe('Booking & Notifications API Integration (PostgreSQL 16 — PA5-05)', () => {
  let pool;
  let bookingRepo;
  let bookingService;
  let notificationsService;
  let currentNow;

  beforeAll(async () => {
    if (!TEST_DB_URL) {
      throw new Error(
        'TEST_DATABASE_URL is required to run integration/booking.test.js. Refusing to run against DATABASE_URL.'
      );
    }
    pool = new Pool({ connectionString: TEST_DB_URL });
    bookingRepo = new BookingRepository(pool);
    const notifRepo = new NotificationsRepository(pool);
    currentNow = new Date('2026-12-20T08:00:00.000Z');
    bookingService = new BookingService({
      repository: bookingRepo,
      clock: () => currentNow,
    });
    notificationsService = new NotificationsService({
      repository: notifRepo,
      clock: () => currentNow,
    });
  });

  beforeEach(async () => {
    currentNow = new Date('2026-12-20T08:00:00.000Z');
    bookingService.presenceMap.clear();
    bookingService.testHooks = {};
    await resetDatabase({ useTest: true, seedName: 'test', logger: { log: () => {} } });
  });

  afterAll(async () => {
    if (pool) await pool.end();
  });

  test('TC-102 & TC-170: multi-court hold splits price at 18:30 (520,000 VND) and confirms into one booking', async () => {
    const k1 = crypto.randomUUID();
    const holdRes = await bookingService.createHold(
      '3',
      'PLAYER',
      '1',
      [
        { courtId: '1', slotStartTimes: ['2026-12-20T11:00:00.000Z', '2026-12-20T11:30:00.000Z'] },
        {
          courtId: '2',
          slotStartTimes: [
            '2026-12-20T12:00:00.000Z',
            '2026-12-20T12:30:00.000Z',
            '2026-12-20T13:00:00.000Z',
          ],
        },
      ],
      false,
      { idempotencyKey: k1, path: '/api/v1/holds' }
    );

    expect(holdRes.httpStatus).toBe(201);
    expect(holdRes.body.totalPrice).toBe(520000);
    expect(holdRes.body.items).toHaveLength(5);

    const entryRows = await pool.query(
      "SELECT * FROM schedule_entry WHERE hold_id = $1 AND entry_type = 'HOLD' AND is_active = true",
      [holdRes.body.holdId]
    );
    expect(entryRows.rowCount).toBe(3);

    const k2 = crypto.randomUUID();
    const confirmRes = await bookingService.confirmBooking('3', holdRes.body.holdId, false, {
      idempotencyKey: k2,
      path: `/api/v1/holds/${holdRes.body.holdId}/confirm`,
    });
    expect(confirmRes.httpStatus).toBe(201);
    expect(confirmRes.body.status).toBe('CONFIRMED');
    expect(confirmRes.body.totalPrice).toBe(520000);
  });

  test('TC-121, TC-122 & TC-131: Idempotency-Key replays cached response and rejects payload mismatch', async () => {
    const key = crypto.randomUUID();
    const selections = [{ courtId: '1', slotStartTimes: ['2026-12-20T11:00:00.000Z'] }];

    const first = await bookingService.createHold('3', 'PLAYER', '1', selections, false, {
      idempotencyKey: key,
      path: '/api/v1/holds',
    });
    expect(first.httpStatus).toBe(201);

    const replay = await bookingService.createHold('3', 'PLAYER', '1', selections, false, {
      idempotencyKey: key,
      path: '/api/v1/holds',
    });
    expect(replay.replayed).toBe(true);
    expect(replay.body.holdId).toBe(first.body.holdId);

    await expect(
      bookingService.createHold(
        '3',
        'PLAYER',
        '1',
        [{ courtId: '2', slotStartTimes: ['2026-12-20T11:00:00.000Z'] }],
        false,
        { idempotencyKey: key, path: '/api/v1/holds' }
      )
    ).rejects.toMatchObject({ httpStatus: 422, code: 'IDEMPOTENCY_KEY_REUSED' });

    const confirmKey = crypto.randomUUID();
    const c1 = await bookingService.confirmBooking('3', first.body.holdId, false, {
      idempotencyKey: confirmKey,
      path: `/api/v1/holds/${first.body.holdId}/confirm`,
    });
    const c2 = await bookingService.confirmBooking('3', first.body.holdId, false, {
      idempotencyKey: confirmKey,
      path: `/api/v1/holds/${first.body.holdId}/confirm`,
    });
    expect(c2.replayed).toBe(true);
    expect(c2.body.bookingId).toBe(c1.body.bookingId);
  });

  test('TC-172: concurrent request with same Idempotency-Key while first holds advisory lock returns 409 IDEMPOTENCY_IN_FLIGHT regardless of payload', async () => {
    const key = crypto.randomUUID();
    let releasePause;
    let notifyPaused;
    const pausedPromise = new Promise((r) => {
      notifyPaused = r;
    });
    const resumePromise = new Promise((r) => {
      releasePause = r;
    });

    bookingService.testHooks.afterIdempotencyLock = async () => {
      notifyPaused();
      await resumePromise;
    };

    const req1Promise = bookingService.createHold(
      '3',
      'PLAYER',
      '1',
      [{ courtId: '1', slotStartTimes: ['2026-12-20T11:00:00.000Z'] }],
      false,
      { idempotencyKey: key, path: '/api/v1/holds' }
    );

    await pausedPromise;
    bookingService.testHooks.afterIdempotencyLock = null;

    await expect(
      bookingService.createHold(
        '3',
        'PLAYER',
        '1',
        [{ courtId: '1', slotStartTimes: ['2026-12-20T11:00:00.000Z'] }],
        false,
        { idempotencyKey: key, path: '/api/v1/holds' }
      )
    ).rejects.toMatchObject({ httpStatus: 409, code: 'IDEMPOTENCY_IN_FLIGHT' });

    await expect(
      bookingService.createHold(
        '3',
        'PLAYER',
        '1',
        [{ courtId: '2', slotStartTimes: ['2026-12-20T11:00:00.000Z'] }],
        false,
        { idempotencyKey: key, path: '/api/v1/holds' }
      )
    ).rejects.toMatchObject({ httpStatus: 409, code: 'IDEMPOTENCY_IN_FLIGHT' });

    releasePause();
    const res1 = await req1Promise;
    expect(res1.httpStatus).toBe(201);
  });

  test('TC-151/152 & TC-157/158/160: historical price snapshot preserved; 3-hour cancel boundary on multi-court booking', async () => {
    const detail1 = await bookingService.getBookingDetail('3', '1');
    expect(detail1.totalPrice).toBe(160000);

    currentNow = new Date('2026-12-21T08:00:01.000Z');
    await expect(bookingService.cancelBookingByPlayer('3', '2', 'Too late')).rejects.toMatchObject({
      httpStatus: 422,
      code: 'CANCEL_DEADLINE_PASSED',
    });

    currentNow = new Date('2026-12-21T08:00:00.000Z');
    const cancelled = await bookingService.cancelBookingByPlayer('3', '2', 'Plans changed');
    expect(cancelled.status).toBe('CANCELLED_BY_PLAYER');

    const activeEntries = await pool.query(
      'SELECT * FROM schedule_entry WHERE booking_id = 2 AND is_active = true'
    );
    expect(activeEntries.rowCount).toBe(0);
  });

  test('API-NTF: lists unread notifications and marks as read with ownership enforcement', async () => {
    const list1 = await notificationsService.listNotifications('3', { unreadOnly: true });
    expect(list1.unreadCount).toBe(1);
    expect(list1.items[0].reason).toBe('BLOCKED_PERIOD');
    expect(list1.items[0].affectedSummary.affectedItems[0].courtId).toBe('2');

    await expect(notificationsService.markRead('4', '1')).rejects.toMatchObject({
      httpStatus: 403,
      code: 'NOT_OWNER',
    });

    const updated = await notificationsService.markRead('3', '1');
    expect(updated).toEqual({ id: '1', isRead: true });

    const list2 = await notificationsService.listNotifications('3', { unreadOnly: true });
    expect(list2.unreadCount).toBe(0);
  });

  test('TC-139 / TC-314: releaseHold commits EXPIRED/ReleaseFailed to PostgreSQL before returning 503 RELEASE_FAILED', async () => {
    const holdRes = await bookingService.createHold(
      '3',
      'PLAYER',
      '1',
      [{ courtId: '1', slotStartTimes: ['2026-12-20T11:00:00.000Z'] }],
      false,
      { idempotencyKey: crypto.randomUUID(), path: '/api/v1/holds' }
    );

    bookingService.testHooks.shouldFailRelease = () => true;
    await expect(bookingService.releaseHold('3', holdRes.body.holdId)).rejects.toMatchObject({
      httpStatus: 503,
      code: 'RELEASE_FAILED',
    });

    // Subsequent poll via GET /holds/:holdId MUST observe committed EXPIRED / ReleaseFailed
    const polled = await bookingService.getHoldById('3', holdRes.body.holdId);
    expect(polled.status).toBe('EXPIRED');
    expect(polled.releaseState).toBe('ReleaseFailed');
  });

  test('Bidirectional hold source guard & direct-hold owner verification keep DB state unchanged on rejection', async () => {
    // 1. Cross-owner direct hold (O2 userId=2 on F1 owned by O1 userId=1) -> 403 NOT_FACILITY_OWNER, 0 holds written
    await expect(
      bookingService.createHold(
        '2',
        'FACILITY_OWNER',
        '1',
        [{ courtId: '1', slotStartTimes: ['2026-12-20T11:00:00.000Z'] }],
        true,
        { idempotencyKey: crypto.randomUUID(), path: '/api/v1/owner/facilities/1/direct-holds' }
      )
    ).rejects.toMatchObject({ httpStatus: 403, code: 'NOT_FACILITY_OWNER' });

    // 2. O1 creates valid IN_PERSON direct hold on F1 (even 30 min ahead -> exempt from 60-min cutoff)
    currentNow = new Date('2026-12-20T10:30:00.000Z'); // 17:30+07 for 18:00+07 slot
    const directHold = await bookingService.createHold(
      '1',
      'FACILITY_OWNER',
      '1',
      [{ courtId: '1', slotStartTimes: ['2026-12-20T11:00:00.000Z'] }],
      true,
      { idempotencyKey: crypto.randomUUID(), path: '/api/v1/owner/facilities/1/direct-holds' }
    );
    expect(directHold.httpStatus).toBe(201);
    expect(directHold.body.source).toBe('IN_PERSON');

    // 3. Attempting to confirm IN_PERSON hold via APP flow (isDirect=false) -> 403 NOT_OWNER; hold stays ACTIVE, 0 bookings
    await expect(
      bookingService.confirmBooking('1', directHold.body.holdId, false, {
        idempotencyKey: crypto.randomUUID(),
        path: `/api/v1/holds/${directHold.body.holdId}/confirm`,
      })
    ).rejects.toMatchObject({ httpStatus: 403, code: 'NOT_OWNER' });

    const holdAfterReject = await pool.query('SELECT status FROM hold WHERE id = $1', [directHold.body.holdId]);
    expect(holdAfterReject.rows[0].status).toBe('ACTIVE');
    const bookingAfterReject = await pool.query('SELECT id FROM booking WHERE hold_id = $1', [directHold.body.holdId]);
    expect(bookingAfterReject.rowCount).toBe(0);

    // 4. Attempting to confirm APP hold via direct flow (isDirect=true) -> 403 NOT_OWNER; hold stays ACTIVE, 0 bookings
    currentNow = new Date('2026-12-20T08:00:00.000Z');
    const appHold = await bookingService.createHold(
      '3',
      'PLAYER',
      '1',
      [{ courtId: '2', slotStartTimes: ['2026-12-20T11:00:00.000Z'] }],
      false,
      { idempotencyKey: crypto.randomUUID(), path: '/api/v1/holds' }
    );
    await expect(
      bookingService.confirmBooking('3', appHold.body.holdId, true, {
        idempotencyKey: crypto.randomUUID(),
        path: `/api/v1/owner/facilities/1/direct-holds/${appHold.body.holdId}/confirm`,
      })
    ).rejects.toMatchObject({ httpStatus: 403, code: 'NOT_OWNER' });

    const appHoldAfterReject = await pool.query('SELECT status FROM hold WHERE id = $1', [appHold.body.holdId]);
    expect(appHoldAfterReject.rows[0].status).toBe('ACTIVE');
    const appBookingAfterReject = await pool.query('SELECT id FROM booking WHERE hold_id = $1', [appHold.body.holdId]);
    expect(appBookingAfterReject.rowCount).toBe(0);
  });
});
