import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  buildHoldPayload,
  canPlayerCancel,
  createHold,
  deriveBookingStatus,
  describeApiError,
  directBookingUrlForHold,
  executePlayerProceed,
  isDirectHold,
  resolveActiveHoldTarget,
  resolveHoldScreenMode,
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

  test('TC-262 & TC-263: preserves IN_PERSON direct holds across other tabs and F5 reload, redirects to /owner/direct-booking?facilityId=..., and keeps normal APP hold release/create flow', async () => {
    const directHold = {
      holdId: '88',
      facilityId: '12',
      source: 'IN_PERSON',
      isDirect: true,
      status: 'ACTIVE',
      releaseState: 'None',
      items: [{ courtId: '1', startTime: '2026-12-20T11:00:00.000Z', endTime: '2026-12-20T11:30:00.000Z', price: 100000 }],
    };
    const appHold = {
      holdId: '55',
      facilityId: '12',
      source: 'APP',
      isDirect: false,
      status: 'ACTIVE',
      releaseState: 'None',
      items: [{ courtId: '1', startTime: '2026-12-20T12:00:00.000Z', endTime: '2026-12-20T12:30:00.000Z', price: 100000 }],
    };
    const selection = [{ courtId: '2', startTime: '2026-12-20T13:00:00.000Z' }];

    assert.equal(isDirectHold(directHold), true);
    assert.equal(isDirectHold({ source: 'IN_PERSON', isDirect: false }), true);
    assert.equal(isDirectHold(appHold), false);
    assert.equal(
      directBookingUrlForHold(directHold),
      '/owner/direct-booking?facilityId=12&date=2026-12-20',
    );

    // Banner target separates DIRECT (#89 UI-15) vs APP (UI-07)
    assert.deepEqual(resolveActiveHoldTarget(directHold), {
      kind: 'DIRECT',
      url: '/owner/direct-booking?facilityId=12&date=2026-12-20',
    });
    assert.deepEqual(resolveActiveHoldTarget(appHold), {
      kind: 'APP',
      url: '/holds/55',
    });

    // F5 reload on /holds/:id redirects IN_PERSON holds to UI-15 (#89) while keeping APP holds on UI-07
    assert.deepEqual(resolveHoldScreenMode(directHold), {
      mode: 'REDIRECT_DIRECT_BOOKING',
      redirectUrl: '/owner/direct-booking?facilityId=12&date=2026-12-20',
    });
    assert.deepEqual(resolveHoldScreenMode(appHold), {
      mode: 'APP_HOLD',
      redirectUrl: null,
    });

    // 1. Same-tab Proceed while owner has an IN_PERSON counter hold: NEVER calls releaseHold or createHold
    let releaseCalls = 0;
    let createCalls = 0;
    const preserved = await executePlayerProceed({
      facilityId: '12',
      selectedSlots: selection,
      activeHold: directHold,
      releaseFn: async () => {
        releaseCalls += 1;
        return { status: 'RELEASED', releaseState: 'Released' };
      },
      createFn: async () => {
        createCalls += 1;
        return { holdId: '99' };
      },
    });
    assert.equal(preserved.outcome, 'DIRECT_HOLD_PRESERVED');
    assert.equal(preserved.redirectUrl, '/owner/direct-booking?facilityId=12&date=2026-12-20');
    assert.equal(releaseCalls, 0);
    assert.equal(createCalls, 0);

    // 2. Multi-tab Proceed (activeHold was null in Tab 2, Tab 1 holds an IN_PERSON counter hold -> 409 ACTIVE_HOLD_EXISTS)
    const multiTabDirect = await executePlayerProceed({
      facilityId: '12',
      selectedSlots: selection,
      activeHold: null,
      releaseFn: async () => {
        releaseCalls += 1;
        return { status: 'RELEASED' };
      },
      createFn: async () => {
        const err = new Error('Active hold exists');
        err.code = 'ACTIVE_HOLD_EXISTS';
        err.status = 409;
        throw err;
      },
      fetchActiveFn: async () => ({ activeHold: directHold }),
    });
    assert.equal(multiTabDirect.outcome, 'DIRECT_HOLD_DISCOVERED');
    assert.equal(multiTabDirect.redirectUrl, '/owner/direct-booking?facilityId=12&date=2026-12-20');
    assert.equal(releaseCalls, 0);

    // 3. Multi-tab Proceed when Tab 1 holds an ordinary APP hold -> discovers /holds/55
    const multiTabApp = await executePlayerProceed({
      facilityId: '12',
      selectedSlots: selection,
      activeHold: null,
      createFn: async () => {
        const err = new Error('Active hold exists');
        err.code = 'ACTIVE_HOLD_EXISTS';
        err.status = 409;
        throw err;
      },
      fetchActiveFn: async () => ({ activeHold: appHold }),
    });
    assert.equal(multiTabApp.outcome, 'APP_HOLD_DISCOVERED');
    assert.equal(multiTabApp.redirectUrl, '/holds/55');

    // 4. Ordinary APP hold reselection (TC-143): releases previous APP hold first, then creates new APP hold
    const releasedIds = [];
    const createdPayloads = [];
    const normalProceed = await executePlayerProceed({
      facilityId: '12',
      selectedSlots: selection,
      activeHold: appHold,
      releaseFn: async (id) => {
        releasedIds.push(id);
        return { status: 'RELEASED', releaseState: 'Released' };
      },
      createFn: async (body) => {
        createdPayloads.push(body);
        return { holdId: '101', status: 'ACTIVE', source: 'APP', isDirect: false };
      },
    });
    assert.equal(normalProceed.outcome, 'APP_HOLD_CREATED');
    assert.deepEqual(releasedIds, ['55']);
    assert.equal(createdPayloads.length, 1);
    assert.equal(normalProceed.hold.holdId, '101');
  });
});
