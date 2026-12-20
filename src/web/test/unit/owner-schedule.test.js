import assert from 'node:assert/strict';
import test from 'node:test';
import { ownerAction, selections, toggleSlot } from '../../src/features/owner/schedule-api.js';

const first = { startTime: '2026-12-20T03:00:00Z', endTime: '2026-12-20T03:30:00Z' };
const second = { startTime: first.endTime, endTime: '2026-12-20T04:00:00Z' };

test('TC-255 prevents a gap in the same court selection', () => {
  const selected = toggleSlot([], '1', first);
  assert.throws(() => toggleSlot(selected, '1', { ...second, startTime: '2026-12-20T03:45:00Z' }), /liên tiếp/);
});

test('TC-260 preserves sorted consecutive slots for each court', () => {
  const selected = toggleSlot(toggleSlot([], '1', second), '1', first);
  const both = toggleSlot(selected, '2', first);
  assert.deepEqual(selections(both), [
    { courtId: '1', slotStartTimes: [first.startTime, second.startTime] },
    { courtId: '2', slotStartTimes: [first.startTime] },
  ]);
  assert.deepEqual(selections(toggleSlot(both, '1', first)), [
    { courtId: '2', slotStartTimes: [first.startTime] },
  ]);
});

test('applies the reviewed IDs and reuses the supplied key on retry', async t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => 'test' } });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  const body = { change: { type: 'DELETE_COURT', courtId: '2' }, expectedBookingIds: ['41'] };
  const key = crypto.randomUUID();
  const fetch = t.mock.method(globalThis, 'fetch', async (path, options) => {
    assert.equal(path, '/api/v1/owner/facilities/1/schedule-changes/apply');
    assert.equal(options.headers.get('Idempotency-Key'), key);
    assert.equal(options.headers.get('Authorization'), 'Bearer test');
    assert.deepEqual(JSON.parse(options.body), body);
    return Response.json({ applied: true });
  });
  await ownerAction('1', 'schedule-changes/apply', body, key);
  await ownerAction('1', 'schedule-changes/apply', body, key);
  assert.equal(fetch.mock.callCount(), 2);
});
