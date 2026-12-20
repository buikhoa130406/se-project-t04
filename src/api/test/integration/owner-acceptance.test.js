import { afterAll, beforeEach, expect, jest, test } from '@jest/globals';
import { randomUUID } from 'node:crypto';
import { createApi } from '../../src/api-server.js';
import { createPool } from '../../src/db/pool.js';
import { resetDatabase } from '../../scripts/db-reset.js';
import request from 'supertest';

let database;
let api;
let player;
let owner;

const playerPath = '/api/v1/holds';
const facilityPath = '/api/v1/owner/facilities/1';
const counterPath = facilityPath + '/direct-holds';
const changePath = facilityPath + '/schedule-changes';

function at(day, time) {
  return new Date(`2026-12-${day}T${time}:00+07:00`).toISOString();
}

function selection(courtId, startTime) {
  return { selections: [{ courtId, slotStartTimes: [startTime] }] };
}

function block(courtId, startTime, endTime) {
  return { type: 'BLOCK', courtId, startTime, endTime };
}

async function signIn(role) {
  const login = await api.post('/api/v1/auth/login').send({
    email: `${role}1@test.courtconnect.local`, password: 'TestPass123!',
  });
  expect(login.status).toBe(200);
  return login.body.accessToken;
}

async function useClock(day, time) {
  const clock = () => new Date(at(day, time));
  const { app } = createApi({ database, clock });
  api = request(app);
  player = await signIn('player');
  owner = await signIn('owner');
}

function post(path, token, body = {}, key = randomUUID()) {
  return api.post(path).set('Authorization', `Bearer ${token}`).set('Idempotency-Key', key).send(body);
}

async function viewSlot(courtId, startTime) {
  const date = new Date(Date.parse(startTime) + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const response = await api.get(`/api/v1/facilities/1/schedule?date=${date}`).set('Authorization', `Bearer ${player}`);
  expect(response.status).toBe(200);
  const court = response.body.courts.find(row => row.courtId === courtId);
  return { slot: court.slots.find(row => row.startTime === startTime), serverNow: response.body.serverNow };
}

async function playerHold(courtId, startTime) {
  const hold = await post(playerPath, player, { facilityId: '1', ...selection(courtId, startTime) });
  expect(hold.status).toBe(201);
  return hold.body.holdId;
}

jest.setTimeout(20_000);
beforeEach(async () => {
  await resetDatabase({ useTest: true, seedName: 'test', logger: { log() {} } });
  database ??= createPool(process.env.TEST_DATABASE_URL);
});
afterAll(async () => { await database?.end(); });

test('TC-319: owner holds a slot at exactly 30 minutes and confirms it on the shared schedule', async () => {
  await useClock('20', '17:30');
  const time = at('20', '18:00');
  const before = await viewSlot('1', time);
  expect(before.serverNow).toBe(at('20', '17:30'));
  expect(Date.parse(time) - Date.parse(before.serverNow)).toBe(30 * 60 * 1000);
  expect(before.slot.status).toBe('AVAILABLE');

  const appHold = await post(playerPath, player, { facilityId: '1', ...selection('1', time) });
  expect(appHold.status).toBeGreaterThanOrEqual(400);
  expect((await viewSlot('1', time)).slot.status).toBe('AVAILABLE');
  const direct = await post(counterPath, owner, selection('1', time));
  expect(direct.status).toBe(201);
  expect(direct.body).toMatchObject({ source: 'IN_PERSON', facilityId: '1' });
  expect((await viewSlot('1', time)).slot.status).toBe('HELD');

  const booking = await post(`${counterPath}/${direct.body.holdId}/confirm`, owner);
  expect(booking.status).toBe(201);
  expect(booking.body.source).toBe('IN_PERSON');
  expect((await viewSlot('1', time)).slot.status).toBe('BOOKED');
});

test.each([
  ['held', '1', '17:30', 'HELD'],
  ['booked', '1', '18:00', 'BOOKED'],
  ['blocked', '2', '21:00', 'BLOCKED'],
])('TC-319: counter hold cannot overwrite a %s slot', async (_state, courtId, hour, status) => {
  await useClock('20', '17:30');
  const start = at('21', hour);
  if (status === 'HELD') await playerHold(courtId, start);
  if (status === 'BLOCKED') {
    const result = await post(changePath + '/apply', owner, {
      change: block(courtId, start, at('21', '21:30')), expectedBookingIds: [],
    });
    expect(result.status).toBe(200);
  }

  expect((await viewSlot(courtId, start)).slot.status).toBe(status);
  const attempt = await post(counterPath, owner, selection(courtId, start));
  expect(attempt.status).toBe(409);
  expect((await viewSlot(courtId, start)).slot.status).toBe(status);
});

test('TC-322 AC-31: a free aligned slot 23 h 59 min ahead cannot be blocked', async () => {
  await useClock('20', '17:31');
  const start = at('21', '17:30');
  const before = await viewSlot('1', start);
  expect(before.slot.status).toBe('AVAILABLE');
  expect(Date.parse(start) - Date.parse(before.serverNow)).toBe((24 * 60 - 1) * 60 * 1000);
  const blocked = await post(changePath + '/apply', owner, {
    change: block('1', start, at('21', '18:00')), expectedBookingIds: [],
  });
  expect(blocked.status).toBe(422);
  expect(blocked.body.error.code).toBe('BLOCK_DEADLINE_PASSED');
  expect((await viewSlot('1', start)).slot.status).toBe('AVAILABLE');
});

test.each([
  ['block', block('2', at('21', '19:00'), at('21', '19:30'))],
  ['court deletion', { type: 'DELETE_COURT', courtId: '2' }],
  ['hours change', {
    type: 'OPERATING_HOURS',
    operatingHours: Array.from({ length: 7 }, (_, i) => ({
      dayOfWeek: i + 1, openTime: '06:00', closeTime: i === 0 ? '18:00' : '22:00',
    })),
  }],
])('TC-322 AC-29: %s cannot cancel a booking with an earlier slot under 24 h', async (_name, change) => {
  await useClock('20', '18:01');
  expect((await viewSlot('1', at('21', '18:00'))).slot.status).toBe('BOOKED');
  expect((await viewSlot('2', at('21', '19:00'))).slot.status).toBe('BOOKED');

  const result = await post(changePath + '/apply', owner, { change, expectedBookingIds: ['2'] });
  expect(result.status).toBe(422);
  expect(result.body.error.code).toBe('BOOKING_TOO_SOON');
  const booking = await api.get('/api/v1/bookings/2').set('Authorization', `Bearer ${player}`);
  expect(booking.body.status).toBe('CONFIRMED');
  expect((await viewSlot('2', at('21', '19:00'))).slot.status).toBe('BOOKED');
});

test.each(['release', 'confirm'])('TC-323: retry revalidates affected rows after hold %s', async (resolution) => {
  await useClock('20', '16:00');
  const start = at('21', '20:00');
  const change = block('1', start, at('21', '20:30'));
  const holdId = await playerHold('1', start);
  const blocked = await post(changePath + '/apply', owner, { change, expectedBookingIds: [] });
  expect(blocked.status).toBe(409);
  expect(blocked.body.error.code).toBe('AFFECTED_HOLDS_ACTIVE');
  expect((await viewSlot('1', start)).slot.status).toBe('HELD');

  const action = await post(`${playerPath}/${holdId}/${resolution}`, player);
  expect(action.status).toBe(resolution === 'release' ? 200 : 201);
  const expectedBookingIds = resolution === 'release' ? [] : [action.body.bookingId];
  if (resolution === 'confirm') {
    const stale = await post(changePath + '/apply', owner, { change, expectedBookingIds: [] });
    expect(stale.status).toBe(409);
    expect(stale.body.error.code).toBe('AFFECTED_BOOKINGS_CHANGED');
    expect((await viewSlot('1', start)).slot.status).toBe('BOOKED');
  }

  const preview = await post(changePath + '/preview', owner, { change });
  expect(preview.status).toBe(200);
  expect(preview.body.expectedBookingIds).toEqual(expectedBookingIds);
  const applied = await post(changePath + '/apply', owner, { change, expectedBookingIds });
  expect(applied.status).toBe(200);
  expect((await viewSlot('1', start)).slot.status).toBe('BLOCKED');
});

test('shared clock drives hold expiry and the release worker', async () => {
  let instant = at('20', '09:00');
  const clock = () => new Date(instant);
  const created = createApi({ database, clock });
  api = request(created.app);
  player = await signIn('player');

  const start = at('20', '18:00');
  const holdId = await playerHold('1', start);
  const current = await api.get(`${playerPath}/${holdId}`).set('Authorization', `Bearer ${player}`);
  expect(current.body.expiresAt).toBe(at('20', '09:05'));
  instant = at('20', '09:05');
  const late = await post(`${playerPath}/${holdId}/confirm`, player);
  expect(late.status).toBe(409);
  expect(late.body.error.code).toBe('HOLD_EXPIRED');
  const result = await created.releaseJob.tick();
  expect(result.released).toContain(holdId);
  const after = await viewSlot('1', start);
  expect(after.serverNow).toBe(instant);
  expect(after.slot.status).toBe('AVAILABLE');
});
