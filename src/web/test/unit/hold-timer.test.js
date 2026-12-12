import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  buildHoldPayload,
  canPlayerCancel,
  createHold,
  deriveBookingStatus,
  describeApiError,
} from '../../src/features/booking/booking-api.js';
import {
  computeClockOffset,
  deriveHoldPhase,
  formatCountdown,
  overdueMs,
  RELEASE_OVERDUE_MS,
  remainingMs,
} from '../../src/features/booking/hold-timer.js';

describe('PA5-06 hold-timer regression suite (API-HOLD, TC-124, TC-138, TC-139, TC-140, TC-141)', () => {
  test('TC-124: anchors remaining and overdue time to serverNow despite client clock skew and RTT', () => {
    // Client clock is 10 minutes ahead of server; 200 ms round-trip (midpoint = start + 100 ms)
    const reqStart = Date.parse('2026-12-20T10:00:00.000Z');
    const resEnd = reqStart + 200;
    const serverNow = '2026-12-20T09:50:00.100Z';
    const expiresAt = '2026-12-20T09:55:00.100Z';

    const offset = computeClockOffset(serverNow, reqStart, resEnd);
    assert.equal(offset, -600000);
    assert.equal(remainingMs(expiresAt, offset, reqStart + 100), 300000);
    assert.equal(overdueMs(expiresAt, offset, reqStart + 100), 0);
    assert.equal(formatCountdown(300000), '05:00');
    assert.equal(formatCountdown(59001), '01:00');
    assert.equal(formatCountdown(0), '00:00');
  });

  test('TC-140 & TC-141: reload preserves fixed expiresAt without restarting countdown', () => {
    const expiresAt = '2026-12-20T09:55:00.000Z';
    const reloadClientNow = Date.parse('2026-12-20T09:53:30.000Z');
    const offset = computeClockOffset('2026-12-20T09:53:30.000Z', reloadClientNow, reloadClientNow);
    assert.equal(remainingMs(expiresAt, offset, reloadClientNow), 90000);

    const postExpiryClientNow = Date.parse('2026-12-20T09:55:02.000Z');
    const postOffset = computeClockOffset(
      '2026-12-20T09:55:02.000Z',
      postExpiryClientNow,
      postExpiryClientNow,
    );
    assert.equal(remainingMs(expiresAt, postOffset, postExpiryClientNow), 0);
    assert.equal(overdueMs(expiresAt, postOffset, postExpiryClientNow), 2000);
  });

  test('TC-138 & TC-139 & TC-314: escalates to releaseFailed strictly after 5.0s beyond expiry and keeps blocking reselection until Released', () => {
    assert.equal(RELEASE_OVERDUE_MS, 5000);

    const expiresAt = '2026-12-20T10:05:00.000Z';
    const baseMs = Date.parse(expiresAt);
    // Skewed client (+5 min) calibrated against serverNow
    const skew = 5 * 60 * 1000;
    const offset = computeClockOffset(expiresAt, baseMs + skew, baseMs + skew);

    const activeHold = { status: 'ACTIVE', releaseState: 'None', expiresAt };
    const releasingHold = { status: 'EXPIRED', releaseState: 'Releasing', expiresAt };

    // Before expiry (-1 ms): active
    assert.equal(
      deriveHoldPhase(
        activeHold,
        remainingMs(expiresAt, offset, baseMs + skew - 1),
        overdueMs(expiresAt, offset, baseMs + skew - 1),
      ),
      'active',
    );

    // At 0 ms, 4.9 s (4900 ms), and exact 5.0 s (5000 ms) past expiry: not yet overdue
    for (const deltaMs of [0, 4900, 5000]) {
      const clientTick = baseMs + skew + deltaMs;
      const rem = remainingMs(expiresAt, offset, clientTick);
      const ovd = overdueMs(expiresAt, offset, clientTick);
      assert.equal(rem, 0);
      assert.equal(ovd, deltaMs);
      assert.equal(deriveHoldPhase(activeHold, rem, ovd), 'expired');
      assert.equal(deriveHoldPhase(releasingHold, rem, ovd), 'releasing');
    }

    // Over 5 seconds beyond expiry (5001 ms and 5100 ms): must surface releaseFailed even if poll stalled on ACTIVE or Releasing
    for (const deltaMs of [5001, 5100, 12000]) {
      const clientTick = baseMs + skew + deltaMs;
      const rem = remainingMs(expiresAt, offset, clientTick);
      const ovd = overdueMs(expiresAt, offset, clientTick);
      assert.equal(deriveHoldPhase(activeHold, rem, ovd), 'releaseFailed');
      assert.equal(deriveHoldPhase(releasingHold, rem, ovd), 'releaseFailed');
    }

    // Explicit server ReleaseFailed surfaces immediately even before 5s
    assert.equal(
      deriveHoldPhase({ status: 'EXPIRED', releaseState: 'ReleaseFailed', expiresAt }, 0, 1000),
      'releaseFailed',
    );

    // Reselection stays blocked until server confirms RELEASED / Released, even after overdue > 5s
    assert.equal(
      deriveHoldPhase({ status: 'RELEASED', releaseState: 'Released', expiresAt }, 0, 8500),
      'released',
    );

    // Confirmed holds never turn into releaseFailed after hold expiry time passes (TC-148)
    assert.equal(
      deriveHoldPhase({ status: 'CONFIRMED', releaseState: 'None', expiresAt }, 0, 60000),
      'confirmed',
    );
  });

  test('booking-api helpers enforce string IDs, 3-hour cancel boundary (TC-157), derived Completed (TC-150), and Idempotency-Key lifecycle', async () => {
    const payload = buildHoldPayload(1, [
      { courtId: 2, startTime: '2026-12-20T11:00:00.000Z' },
      { courtId: 1, startTime: '2026-12-20T11:30:00.000Z' },
      { courtId: 1, startTime: '2026-12-20T11:00:00.000Z' },
    ]);
    assert.deepEqual(payload, {
      facilityId: '1',
      selections: [
        {
          courtId: '1',
          slotStartTimes: ['2026-12-20T11:00:00.000Z', '2026-12-20T11:30:00.000Z'],
        },
        { courtId: '2', slotStartTimes: ['2026-12-20T11:00:00.000Z'] },
      ],
    });

    assert.match(describeApiError({ code: 'ACTIVE_HOLD_EXISTS' }), /lượt giữ chỗ khác/);
    assert.match(describeApiError({ code: 'HOLD_INVALID_STATE' }), /không còn ở trạng thái hoạt động/);
    assert.match(describeApiError({ code: 'HOLD_ALREADY_CONFIRMED' }), /đã được xác nhận/);

    const booking = {
      status: 'CONFIRMED',
      earliestStartTime: '2026-12-21T11:00:00.000Z',
      latestEndTime: '2026-12-21T13:00:00.000Z',
    };
    assert.equal(canPlayerCancel(booking, '2026-12-21T08:00:00.000Z'), true);
    assert.equal(canPlayerCancel(booking, '2026-12-21T08:00:00.001Z'), false);
    assert.equal(deriveBookingStatus(booking, '2026-12-21T12:59:59.000Z'), 'CONFIRMED');
    assert.equal(deriveBookingStatus(booking, '2026-12-21T13:00:00.000Z'), 'COMPLETED');

    const storage = new Map();
    globalThis.sessionStorage = {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, val) => storage.set(key, val),
      removeItem: (key) => storage.delete(key),
    };
    globalThis.localStorage = { getItem: () => 'synthetic-jwt' };

    const seenKeys = [];
    globalThis.fetch = async (_url, init) => {
      seenKeys.push(init.headers.get('Idempotency-Key'));
      throw new TypeError('network failure');
    };
    await assert.rejects(createHold(payload));
    await assert.rejects(createHold(payload));
    assert.equal(seenKeys[0], seenKeys[1]);

    globalThis.fetch = async (_url, init) => {
      seenKeys.push(init.headers.get('Idempotency-Key'));
      return new Response(JSON.stringify({ error: { code: 'SLOT_CONFLICT' } }), { status: 409 });
    };
    await assert.rejects(createHold(payload));
    await assert.rejects(createHold(payload));
    assert.equal(seenKeys[2], seenKeys[0]);
    assert.notEqual(seenKeys[3], seenKeys[2]);
  });
});
