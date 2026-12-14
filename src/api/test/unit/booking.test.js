import { describe, expect, test } from '@jest/globals';
/**
 * Unit Tests — Booking, Hold, ReleaseJob & Notifications Business Logic (PA5-05)
 * ESM-compatible with src/api/package.json ("type": "module").
 * Uses mocked repositories and injectable clock (no DB required).
 */

import {
  BookingService,
  parsePositiveBigIntId,
  validateIdempotencyKey,
  validateSelectionInput,
  mergePricedSlotsToRanges,
  computeReleaseState,
  computeDerivedDisplayStatus,
  validatePlayerCancel,
} from '../../src/modules/booking/booking.service.js';
import { ReleaseJob } from '../../src/modules/booking/release-job.js';
import { NotificationsService } from '../../src/modules/notifications/notifications.service.js';

const COURTS = new Map([
  ['1', { id: '1', facility_id: '1', name: 'Court 1', status: 'ACTIVE' }],
  ['2', { id: '2', facility_id: '1', name: 'Court 2', status: 'ACTIVE' }],
  ['3', { id: '3', facility_id: '1', name: 'Court 3 Deleted', status: 'DELETED' }],
  ['4', { id: '4', facility_id: '2', name: 'Court A', status: 'ACTIVE' }],
]);

const HOURS_ALL_DAYS = new Map(
  [1, 2, 3, 4, 5, 6, 7].map((dow) => [dow, { day_of_week: dow, open_time: '06:00:00', close_time: '22:00:00' }])
);

describe('BookingService — Pure Validation & Price Splitting (UC-05)', () => {
  const now1500 = new Date('2026-12-20T08:00:00.000Z'); // D 15:00+07

  test('TC-101/102: accepts valid multi-court selection with different start times and slot counts', () => {
    const slots = validateSelectionInput({
      facilityId: '1',
      selections: [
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
      courtsById: COURTS,
      operatingHoursByDow: HOURS_ALL_DAYS,
      now: now1500,
      isDirect: false,
    });
    expect(slots).toHaveLength(5);
  });

  test('BVA-12 / TC-102: splits contiguous slots across 18:30 price boundary (100k + 120k) and merges equal-price C2 (300k)', () => {
    const merged = mergePricedSlotsToRanges([
      { courtId: '1', startTime: '2026-12-20T11:00:00.000Z', endTime: '2026-12-20T11:30:00.000Z', unitPrice: 100000 },
      { courtId: '1', startTime: '2026-12-20T11:30:00.000Z', endTime: '2026-12-20T12:00:00.000Z', unitPrice: 120000 },
      { courtId: '2', startTime: '2026-12-20T12:00:00.000Z', endTime: '2026-12-20T12:30:00.000Z', unitPrice: 100000 },
      { courtId: '2', startTime: '2026-12-20T12:30:00.000Z', endTime: '2026-12-20T13:00:00.000Z', unitPrice: 100000 },
      { courtId: '2', startTime: '2026-12-20T13:00:00.000Z', endTime: '2026-12-20T13:30:00.000Z', unitPrice: 100000 },
    ]);
    expect(merged).toHaveLength(3);
    expect(merged[0]).toMatchObject({ courtId: '1', unitPrice: 100000, slotCount: 1 });
    expect(merged[1]).toMatchObject({ courtId: '1', unitPrice: 120000, slotCount: 1 });
    expect(merged[2]).toMatchObject({
      courtId: '2',
      startTime: '2026-12-20T12:00:00.000Z',
      endTime: '2026-12-20T13:30:00.000Z',
      unitPrice: 100000,
      slotCount: 3,
    });
    const total = merged.reduce((sum, r) => sum + r.unitPrice * r.slotCount, 0);
    expect(total).toBe(520000);
  });

  test('TC-105: rejects non-consecutive slots, duplicate courts, or empty court slot list', () => {
    expect(() =>
      validateSelectionInput({
        facilityId: '1',
        selections: [{ courtId: '1', slotStartTimes: ['2026-12-20T11:00:00.000Z', '2026-12-20T12:00:00.000Z'] }],
        courtsById: COURTS,
        operatingHoursByDow: HOURS_ALL_DAYS,
        now: now1500,
      })
    ).toThrow(expect.objectContaining({ httpStatus: 422, code: 'SELECTION_INVALID', details: { reason: 'INVALID_SEQUENCE' } }));

    expect(() =>
      validateSelectionInput({
        facilityId: '1',
        selections: [
          { courtId: '1', slotStartTimes: ['2026-12-20T11:00:00.000Z'] },
          { courtId: '1', slotStartTimes: ['2026-12-20T11:30:00.000Z'] },
        ],
        courtsById: COURTS,
        operatingHoursByDow: HOURS_ALL_DAYS,
        now: now1500,
      })
    ).toThrow(expect.objectContaining({ httpStatus: 422, details: { reason: 'INVALID_SEQUENCE' } }));

    expect(() =>
      validateSelectionInput({
        facilityId: '1',
        selections: [{ courtId: '1', slotStartTimes: [] }],
        courtsById: COURTS,
        operatingHoursByDow: HOURS_ALL_DAYS,
        now: now1500,
      })
    ).toThrow(expect.objectContaining({ httpStatus: 422, details: { reason: 'INVALID_SEQUENCE' } }));
  });

  test('TC-106: rejects selection spanning two facilities (NOT_SINGLE_FACILITY)', () => {
    expect(() =>
      validateSelectionInput({
        facilityId: '1',
        selections: [
          { courtId: '1', slotStartTimes: ['2026-12-20T11:00:00.000Z'] },
          { courtId: '4', slotStartTimes: ['2026-12-20T11:00:00.000Z'] },
        ],
        courtsById: COURTS,
        operatingHoursByDow: HOURS_ALL_DAYS,
        now: now1500,
      })
    ).toThrow(expect.objectContaining({ httpStatus: 422, code: 'SELECTION_INVALID', details: { reason: 'NOT_SINGLE_FACILITY' } }));
  });

  test('TC-107/108/109: rejects unaligned 30-min, empty selection, unknown/inactive court, closed day & outside hours', () => {
    expect(() =>
      validateSelectionInput({
        facilityId: '1',
        selections: [{ courtId: '1', slotStartTimes: ['2026-12-20T11:15:00.000Z'] }],
        courtsById: COURTS,
        operatingHoursByDow: HOURS_ALL_DAYS,
        now: now1500,
      })
    ).toThrow(expect.objectContaining({ httpStatus: 422, code: 'SELECTION_INVALID' }));

    expect(() =>
      validateSelectionInput({
        facilityId: '1',
        selections: [{ courtId: '1', slotStartTimes: ['2026-12-20T11:00:00.001Z'] }],
        courtsById: COURTS,
        operatingHoursByDow: HOURS_ALL_DAYS,
        now: now1500,
      })
    ).toThrow(expect.objectContaining({ httpStatus: 422, code: 'SELECTION_INVALID' }));

    expect(() =>
      validateSelectionInput({
        facilityId: '1',
        selections: [],
        courtsById: COURTS,
        operatingHoursByDow: HOURS_ALL_DAYS,
        now: now1500,
      })
    ).toThrow(expect.objectContaining({ httpStatus: 422, code: 'SELECTION_INVALID' }));

    expect(() =>
      validateSelectionInput({
        facilityId: '1',
        selections: [{ courtId: '999', slotStartTimes: ['2026-12-20T11:00:00.000Z'] }],
        courtsById: COURTS,
        operatingHoursByDow: HOURS_ALL_DAYS,
        now: now1500,
      })
    ).toThrow(expect.objectContaining({ httpStatus: 422, details: { reason: 'COURT_INACTIVE' } }));

    expect(() =>
      validateSelectionInput({
        facilityId: '1',
        selections: [{ courtId: '3', slotStartTimes: ['2026-12-20T11:00:00.000Z'] }],
        courtsById: COURTS,
        operatingHoursByDow: HOURS_ALL_DAYS,
        now: now1500,
      })
    ).toThrow(expect.objectContaining({ httpStatus: 422, details: { reason: 'COURT_INACTIVE' } }));

    // Closed day (Sunday dow=7 omitted)
    const closedSunday = new Map([...HOURS_ALL_DAYS.entries()].filter(([dow]) => dow !== 7));
    expect(() =>
      validateSelectionInput({
        facilityId: '1',
        selections: [{ courtId: '1', slotStartTimes: ['2026-12-20T11:00:00.000Z'] }],
        courtsById: COURTS,
        operatingHoursByDow: closedSunday,
        now: now1500,
      })
    ).toThrow(expect.objectContaining({ httpStatus: 422, details: { reason: 'OUTSIDE_HOURS' } }));

    // Outside hours: 22:00+07 = 15:00Z
    expect(() =>
      validateSelectionInput({
        facilityId: '1',
        selections: [{ courtId: '1', slotStartTimes: ['2026-12-20T15:00:00.000Z'] }],
        courtsById: COURTS,
        operatingHoursByDow: HOURS_ALL_DAYS,
        now: now1500,
      })
    ).toThrow(expect.objectContaining({ httpStatus: 422, details: { reason: 'OUTSIDE_HOURS' } }));
  });

  test('TC-110/111/250/252: 60-minute player lead-time boundary vs direct-booking exemption & past slot', () => {
    const slot1800 = '2026-12-20T11:00:00.000Z';

    const ok = validateSelectionInput({
      facilityId: '1',
      selections: [{ courtId: '1', slotStartTimes: [slot1800] }],
      courtsById: COURTS,
      operatingHoursByDow: HOURS_ALL_DAYS,
      now: new Date('2026-12-20T10:00:00.000Z'),
      isDirect: false,
    });
    expect(ok).toHaveLength(1);

    expect(() =>
      validateSelectionInput({
        facilityId: '1',
        selections: [{ courtId: '1', slotStartTimes: [slot1800] }],
        courtsById: COURTS,
        operatingHoursByDow: HOURS_ALL_DAYS,
        now: new Date('2026-12-20T10:00:00.001Z'),
        isDirect: false,
      })
    ).toThrow(expect.objectContaining({ httpStatus: 422, details: { reason: 'TOO_LATE_60M' } }));

    // Direct booking 30 min ahead -> ACCEPTED
    const directOk = validateSelectionInput({
      facilityId: '1',
      selections: [{ courtId: '1', slotStartTimes: [slot1800] }],
      courtsById: COURTS,
      operatingHoursByDow: HOURS_ALL_DAYS,
      now: new Date('2026-12-20T10:30:00.000Z'),
      isDirect: true,
    });
    expect(directOk).toHaveLength(1);

    // Direct booking already started -> REJECTED (TC-252)
    expect(() =>
      validateSelectionInput({
        facilityId: '1',
        selections: [{ courtId: '1', slotStartTimes: [slot1800] }],
        courtsById: COURTS,
        operatingHoursByDow: HOURS_ALL_DAYS,
        now: new Date('2026-12-20T11:00:00.000Z'),
        isDirect: true,
      })
    ).toThrow(expect.objectContaining({ httpStatus: 422, details: { reason: 'TOO_LATE_60M' } }));
  });
});

describe('BookingService — Hold Recovery, Heartbeat, Release, Confirm & Cancel (UC-06, UC-07, UC-08)', () => {
  const baseHold = {
    id: '10',
    user_id: '3',
    facility_id: '1',
    source: 'APP',
    status: 'ACTIVE',
    created_at: '2026-12-20T08:00:00.000Z',
    expires_at: '2026-12-20T08:05:00.000Z',
    released_at: null,
    release_failed_at: null,
  };
  const baseEntries = [
    {
      court_id: '1',
      court_name: 'Court 1',
      start_time: '2026-12-20T11:00:00.000Z',
      end_time: '2026-12-20T11:30:00.000Z',
      entry_type: 'HOLD',
      unit_price: '100000',
      is_active: true,
    },
  ];

  test('TC-138 / STM-01: computeReleaseState transitions at 4.9s, 5.0s, 5.1s, CONFIRMED & RELEASED', () => {
    const expiresAt = '2026-12-20T10:05:00.000Z';
    const activeHold = { status: 'ACTIVE', expires_at: expiresAt, release_failed_at: null };

    expect(computeReleaseState(null, new Date(expiresAt))).toBe('None');
    expect(computeReleaseState({ status: 'CONFIRMED', expires_at: expiresAt }, new Date(expiresAt))).toBe('None');
    expect(computeReleaseState(activeHold, new Date('2026-12-20T10:04:59.999Z'))).toBe('None');
    expect(computeReleaseState(activeHold, new Date('2026-12-20T10:05:04.900Z'))).toBe('Releasing');
    expect(computeReleaseState(activeHold, new Date('2026-12-20T10:05:05.000Z'))).toBe('Releasing');
    expect(computeReleaseState(activeHold, new Date('2026-12-20T10:05:05.100Z'))).toBe('ReleaseFailed');
    expect(
      computeReleaseState({ status: 'EXPIRED', expires_at: expiresAt, release_failed_at: expiresAt }, new Date(expiresAt))
    ).toBe('ReleaseFailed');
    expect(computeReleaseState({ status: 'RELEASED', expires_at: expiresAt }, new Date('2026-12-20T10:05:01.000Z'))).toBe(
      'Released'
    );
  });

  test('TC-150 / STM-03: computeDerivedDisplayStatus returns COMPLETED after latestEndTime', () => {
    const latestEnd = '2026-12-20T12:00:00.000Z';
    expect(computeDerivedDisplayStatus('CONFIRMED', latestEnd, new Date('2026-12-20T11:59:59.999Z'))).toBe('CONFIRMED');
    expect(computeDerivedDisplayStatus('CONFIRMED', latestEnd, new Date('2026-12-20T12:00:00.000Z'))).toBe('COMPLETED');
    expect(computeDerivedDisplayStatus('CANCELLED_BY_OWNER', latestEnd, new Date('2026-12-20T13:00:00.000Z'))).toBe(
      'CANCELLED_BY_OWNER'
    );
  });

  test('TC-140/141: getActiveHold, getHoldById & recordHeartbeat enforce ownership and preserve expiry', async () => {
    const repo = {
      withTransaction: async (fn) => fn({}),
      getActiveHoldByUser: async (_, uid) => (uid === '3' ? baseHold : null),
      getHoldById: async (_, hid) => (hid === '10' ? baseHold : null),
      getHoldEntries: async () => baseEntries,
    };
    const svc = new BookingService({
      repository: repo,
      clock: () => new Date('2026-12-20T08:02:00.000Z'),
    });

    const active = await svc.getActiveHold('3');
    expect(active.activeHold.holdId).toBe('10');
    expect(active.activeHold.expiresAt).toBe('2026-12-20T08:05:00.000Z');
    expect(svc.presenceMap.has('10')).toBe(true);

    const none = await svc.getActiveHold('4');
    expect(none.activeHold).toBeNull();

    const byQuery = await svc.getActiveHold('3', { holdId: '10' });
    expect(byQuery.activeHold.holdId).toBe('10');
    await expect(svc.getActiveHold('4', { holdId: '10' })).rejects.toMatchObject({ httpStatus: 403, code: 'NOT_OWNER' });
    await expect(svc.getActiveHold('3', { holdId: '999' })).rejects.toMatchObject({
      httpStatus: 404,
      code: 'HOLD_NOT_FOUND',
    });

    const byId = await svc.getHoldById('3', '10');
    expect(byId.status).toBe('ACTIVE');
    await expect(svc.getHoldById('4', '10')).rejects.toMatchObject({ httpStatus: 403, code: 'NOT_OWNER' });
    await expect(svc.getHoldById('3', '999')).rejects.toMatchObject({ httpStatus: 404, code: 'HOLD_NOT_FOUND' });

    const hb = await svc.recordHeartbeat('3', '10');
    expect(hb.status).toBe('ACTIVE');
    await expect(svc.recordHeartbeat('4', '10')).rejects.toMatchObject({ httpStatus: 403, code: 'NOT_OWNER' });
    await expect(svc.recordHeartbeat('3', '999')).rejects.toMatchObject({ httpStatus: 404, code: 'HOLD_NOT_FOUND' });
  });

  test('TC-142/139: releaseHold handles normal release, already released, confirmed conflict, and 503 failure', async () => {
    const makeSvc = (holdRow, testHooks = {}) =>
      new BookingService({
        repository: {
          withTransaction: async (fn) => fn({}),
          getHoldById: async () => holdRow,
          releaseHold: async () => ({ ...holdRow, status: 'RELEASED' }),
          markHoldReleaseFailed: async () => ({ ...holdRow, status: 'EXPIRED' }),
        },
        clock: () => new Date('2026-12-20T08:02:00.000Z'),
        testHooks,
      });

    const ok = await makeSvc(baseHold).releaseHold('3', '10');
    expect(ok.httpStatus).toBe(200);
    expect(ok.body.releaseState).toBe('Released');

    const already = await makeSvc({ ...baseHold, status: 'RELEASED' }).releaseHold('3', '10');
    expect(already.httpStatus).toBe(200);

    await expect(makeSvc({ ...baseHold, status: 'CONFIRMED' }).releaseHold('3', '10')).rejects.toMatchObject({
      httpStatus: 409,
      code: 'HOLD_ALREADY_CONFIRMED',
    });

    await expect(makeSvc(baseHold).releaseHold('4', '10')).rejects.toMatchObject({
      httpStatus: 403,
      code: 'NOT_OWNER',
    });

    await expect(makeSvc(null).releaseHold('3', '999')).rejects.toMatchObject({
      httpStatus: 404,
      code: 'HOLD_NOT_FOUND',
    });

    await expect(makeSvc(baseHold, { shouldFailRelease: () => true }).releaseHold('3', '10')).rejects.toMatchObject({
      httpStatus: 503,
      code: 'RELEASE_FAILED',
    });
  });

  test('TC-157/158/159/162/163/164/169: 3-hour cancellation BVA and ownership/state checks', () => {
    const booking = { id: '2', user_id: '3', status: 'CONFIRMED' };
    const earliestStart = '2026-12-21T11:00:00.000Z';
    const latestEnd = '2026-12-21T13:00:00.000Z';

    expect(() =>
      validatePlayerCancel({ booking: null, userId: '3', earliestStartTime: earliestStart, latestEndTime: latestEnd, now: new Date() })
    ).toThrow(expect.objectContaining({ httpStatus: 404, code: 'BOOKING_NOT_FOUND' }));

    expect(() =>
      validatePlayerCancel({
        booking,
        userId: '3',
        earliestStartTime: earliestStart,
        latestEndTime: latestEnd,
        now: new Date('2026-12-21T08:00:00.000Z'),
      })
    ).not.toThrow();

    expect(() =>
      validatePlayerCancel({
        booking,
        userId: '3',
        earliestStartTime: earliestStart,
        latestEndTime: latestEnd,
        now: new Date('2026-12-21T08:00:00.001Z'),
      })
    ).toThrow(expect.objectContaining({ httpStatus: 422, code: 'CANCEL_DEADLINE_PASSED' }));

    expect(() =>
      validatePlayerCancel({
        booking,
        userId: '4',
        earliestStartTime: earliestStart,
        latestEndTime: latestEnd,
        now: new Date('2026-12-21T07:00:00.000Z'),
      })
    ).toThrow(expect.objectContaining({ httpStatus: 403, code: 'NOT_OWNER' }));

    expect(() =>
      validatePlayerCancel({
        booking: { ...booking, status: 'CANCELLED_BY_PLAYER' },
        userId: '3',
        earliestStartTime: earliestStart,
        latestEndTime: latestEnd,
        now: new Date('2026-12-21T07:00:00.000Z'),
      })
    ).toThrow(expect.objectContaining({ httpStatus: 409, code: 'BOOKING_INVALID_STATE' }));

    expect(() =>
      validatePlayerCancel({
        booking,
        userId: '3',
        earliestStartTime: earliestStart,
        latestEndTime: latestEnd,
        now: new Date('2026-12-21T11:30:00.000Z'),
      })
    ).toThrow(expect.objectContaining({ httpStatus: 409, code: 'BOOKING_INVALID_STATE' }));

    expect(() =>
      validatePlayerCancel({
        booking,
        userId: '3',
        earliestStartTime: earliestStart,
        latestEndTime: latestEnd,
        now: new Date('2026-12-21T13:00:00.000Z'),
      })
    ).toThrow(expect.objectContaining({ httpStatus: 409, code: 'BOOKING_INVALID_STATE' }));
  });

  test('TC-126/127/128/129/130: confirmBooking enforces 4:59.999 vs 5:00.000, ownership, direct flag & state', async () => {
    const validKey = '11111111-1111-4111-8111-111111111111';
    const makeRepo = (holdRow = baseHold, entries = baseEntries) => ({
      withTransaction: async (fn) => fn({}),
      tryAcquireIdempotencyLock: async () => true,
      findIdempotencyRecord: async () => null,
      upsertIdempotencyInProgress: async () => {},
      completeIdempotencyRecord: async () => {},
      getHoldById: async () => holdRow,
      getHoldEntries: async () => entries,
      confirmHoldToBooking: async (_, args) => ({
        id: '201',
        hold_id: args.holdId,
        user_id: args.userId,
        facility_id: args.facilityId,
        source: args.source,
        status: 'CONFIRMED',
        created_at: args.confirmedAt.toISOString(),
      }),
    });

    const svcOk = new BookingService({
      repository: makeRepo(),
      clock: () => new Date('2026-12-20T08:04:59.999Z'),
    });
    const res = await svcOk.confirmBooking('3', '10', false, { idempotencyKey: validKey });
    expect(res.httpStatus).toBe(201);
    expect(res.body.bookingId).toBe('201');
    expect(res.body.totalPrice).toBe(100000);

    // Missing or malformed Idempotency-Key -> 400 VALIDATION_ERROR
    await expect(svcOk.confirmBooking('3', '10')).rejects.toMatchObject({ httpStatus: 400, code: 'VALIDATION_ERROR' });
    await expect(svcOk.confirmBooking('3', '10', false, { idempotencyKey: 'not-a-uuid' })).rejects.toMatchObject({
      httpStatus: 400,
      code: 'VALIDATION_ERROR',
    });

    // Direct confirm on APP hold -> 403
    await expect(svcOk.confirmBooking('3', '10', true, { idempotencyKey: validKey })).rejects.toMatchObject({
      httpStatus: 403,
      code: 'NOT_OWNER',
    });

    // APP confirm on IN_PERSON hold -> 403 (bidirectional source guard)
    const svcInPersonHold = new BookingService({
      repository: makeRepo({ ...baseHold, source: 'IN_PERSON' }),
      clock: () => new Date('2026-12-20T08:02:00.000Z'),
    });
    await expect(svcInPersonHold.confirmBooking('3', '10', false, { idempotencyKey: validKey })).rejects.toMatchObject({
      httpStatus: 403,
      code: 'NOT_OWNER',
    });

    // Direct createHold with non-FACILITY_OWNER actorRole -> 403 NOT_FACILITY_OWNER
    await expect(
      svcOk.createHold('3', 'PLAYER', '1', [{ courtId: '1', slotStartTimes: ['2026-12-20T11:00:00.000Z'] }], true, {
        idempotencyKey: validKey,
      })
    ).rejects.toMatchObject({
      httpStatus: 403,
      code: 'NOT_FACILITY_OWNER',
    });

    // Released hold -> 409 HOLD_INVALID_STATE (TC-130)
    const svcRel = new BookingService({
      repository: makeRepo({ ...baseHold, status: 'RELEASED' }),
      clock: () => new Date('2026-12-20T08:02:00.000Z'),
    });
    await expect(svcRel.confirmBooking('3', '10', false, { idempotencyKey: validKey })).rejects.toMatchObject({
      httpStatus: 409,
      code: 'HOLD_INVALID_STATE',
    });

    // Empty active entries -> 409 SLOT_CONFLICT (TC-134)
    const svcNoSlots = new BookingService({
      repository: makeRepo(baseHold, []),
      clock: () => new Date('2026-12-20T08:02:00.000Z'),
    });
    await expect(svcNoSlots.confirmBooking('3', '10', false, { idempotencyKey: validKey })).rejects.toMatchObject({
      httpStatus: 409,
      code: 'SLOT_CONFLICT',
    });

    // At 5:00.000 -> 409 HOLD_EXPIRED
    const svcExp = new BookingService({
      repository: makeRepo(),
      clock: () => new Date('2026-12-20T08:05:00.000Z'),
    });
    await expect(svcExp.confirmBooking('3', '10', false, { idempotencyKey: validKey })).rejects.toMatchObject({
      httpStatus: 409,
      code: 'HOLD_EXPIRED',
    });

    await expect(svcOk.confirmBooking('4', '10', false, { idempotencyKey: validKey })).rejects.toMatchObject({
      httpStatus: 403,
      code: 'NOT_OWNER',
    });

    const svcMissing = new BookingService({
      repository: makeRepo(null),
      clock: () => new Date('2026-12-20T08:02:00.000Z'),
    });
    await expect(svcMissing.confirmBooking('3', '999', false, { idempotencyKey: validKey })).rejects.toMatchObject({
      httpStatus: 404,
      code: 'HOLD_NOT_FOUND',
    });
  });

  test('Input validation guards: rejects out-of-range bigint IDs and invalid UUID v4 Idempotency-Key with 400 VALIDATION_ERROR', async () => {
    expect(parsePositiveBigIntId('9223372036854775807', 'holdId')).toBe('9223372036854775807');
    expect(() => parsePositiveBigIntId('9223372036854775808', 'holdId')).toThrow(
      expect.objectContaining({ httpStatus: 400, code: 'VALIDATION_ERROR' })
    );
    expect(() => parsePositiveBigIntId('0', 'facilityId')).toThrow(
      expect.objectContaining({ httpStatus: 400, code: 'VALIDATION_ERROR' })
    );
    expect(() => parsePositiveBigIntId('abc', 'bookingId')).toThrow(
      expect.objectContaining({ httpStatus: 400, code: 'VALIDATION_ERROR' })
    );
    expect(validateIdempotencyKey('11111111-1111-4111-8111-111111111111')).toBe(
      '11111111-1111-4111-8111-111111111111'
    );
    expect(() => validateIdempotencyKey('')).toThrow(
      expect.objectContaining({ httpStatus: 400, code: 'VALIDATION_ERROR' })
    );
    expect(() => validateIdempotencyKey('11111111-1111-1111-8111-111111111111')).toThrow(
      expect.objectContaining({ httpStatus: 400, code: 'VALIDATION_ERROR' })
    );
  });

  test('TC-149/153: listMyBookings and getBookingDetail return derived status and enforce ownership', async () => {
    const bookingRow = {
      id: '1',
      hold_id: '1',
      user_id: '3',
      facility_id: '1',
      facility_name: 'CourtConnect Center',
      source: 'APP',
      status: 'CONFIRMED',
      created_at: '2026-12-10T01:00:00.000Z',
      cancelled_at: null,
      cancel_reason: null,
      cancel_note: null,
    };
    const svc = new BookingService({
      repository: {
        withTransaction: async (fn) => fn({}),
        listBookingsByUser: async () => [bookingRow],
        getBookingById: async (_, id) => (id === '1' ? bookingRow : null),
        getBookingEntries: async () => baseEntries,
      },
      clock: () => new Date('2026-12-20T12:00:00.000Z'),
    });

    const list = await svc.listMyBookings('3');
    expect(list.items).toHaveLength(1);
    expect(list.items[0].displayStatus).toBe('COMPLETED');

    await expect(svc.getBookingDetail('4', '1')).rejects.toMatchObject({ httpStatus: 403, code: 'NOT_OWNER' });
    await expect(svc.getBookingDetail('3', '999')).rejects.toMatchObject({
      httpStatus: 404,
      code: 'BOOKING_NOT_FOUND',
    });
  });

  test('TC-144/145 & ReleaseJob: heartbeat 29s kept vs 31s released, and ReleaseJob tick/start/stop', async () => {
    const releasedIds = [];
    const repo = {
      withTransaction: async (fn) => fn({}),
      getHoldById: async () => baseHold,
      findExpiredOrStaleHolds: async (_, { staleHoldIds }) => (staleHoldIds.includes('10') ? [baseHold] : []),
      releaseHold: async (_, { holdId }) => {
        releasedIds.push(String(holdId));
        return { ...baseHold, status: 'RELEASED' };
      },
    };

    const presenceMap = new Map([['10', new Date('2026-12-20T08:01:00.000Z').getTime()]]);
    const svcHb = new BookingService({
      repository: repo,
      clock: () => new Date('2026-12-20T08:01:29.000Z'),
      presenceMap,
    });
    expect((await svcHb.releaseExpiredHolds()).released).toEqual([]);

    svcHb.setClock(() => new Date('2026-12-20T08:01:31.000Z'));
    const job = new ReleaseJob({ bookingService: svcHb, intervalMs: 500, logger: { error: () => {} } });
    job.start();
    job.stop();
    const tickRes = await job.tick();
    expect(tickRes.released).toEqual(['10']);
    expect(releasedIds).toEqual(['10']);
  });

  test('NotificationsService: lists, marks read with ownership, and creates cancellation notifications', async () => {
    const repo = {
      listByUser: async () => ({
        rows: [
          {
            id: '1',
            booking_id: '4',
            reason: 'BLOCKED_PERIOD',
            message: 'Blocked',
            is_read: false,
            affected_items: [
              { courtId: '2', courtName: 'Court 2', startTime: '2026-12-20T07:00:00.000Z', endTime: '2026-12-20T08:00:00.000Z' },
            ],
            created_at: '2026-12-16T02:00:00.000Z',
            facility_name: 'CourtConnect Center',
          },
        ],
        unreadCount: 1,
      }),
      findById: async (_, id) => (id === '999' ? null : { id: '1', user_id: '3', is_read: false }),
      markAsRead: async () => ({ id: '1', user_id: '3', is_read: true }),
      insertManyInTransaction: async (_, recs) => recs,
    };
    const svc = new NotificationsService({ repository: repo });

    const listed = await svc.listNotifications('3', { unreadOnly: 'true', page: 1, limit: 10 });
    expect(listed.unreadCount).toBe(1);
    expect(listed.items[0].affectedSummary.facilityName).toBe('CourtConnect Center');

    await expect(svc.markRead('4', '1')).rejects.toMatchObject({ httpStatus: 403, code: 'NOT_OWNER' });
    await expect(svc.markRead('3', '1')).resolves.toEqual({ id: '1', isRead: true });
    await expect(svc.createCancellationNotifications({}, [], 'INVALID')).rejects.toMatchObject({
      httpStatus: 400,
      code: 'VALIDATION_ERROR',
    });

    const created = await svc.createCancellationNotifications(
      {},
      [
        {
          playerId: '3',
          bookingId: '4',
          affectedSlots: [
            { courtId: 2, courtName: 'Court 2', startTime: '2026-12-20T07:00:00.000Z', endTime: '2026-12-20T08:00:00.000Z' },
          ],
        },
      ],
      'BLOCKED_PERIOD'
    );
    expect(created).toHaveLength(1);
    expect(created[0].affectedItems[0].courtId).toBe('2');
  });
});
