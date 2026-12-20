import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, jest, test } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { createOwnerRouter } from '../../src/modules/owner/owner.routes.js';
import { fixtureAuthentication, openOwnerFixture } from './owner-fixture.js';

const clock = () => new Date('2026-12-09T03:00:00Z');
const initialPrice = { amountPerSlot: 80000, effectiveFrom: '2026-12-01T00:00:00Z' };
const root = '/api/v1/owner/facilities';

describe('owner schedule against PostgreSQL', () => {
  let app;
  let fixture;
  let booking;

  beforeAll(async () => {
    fixture = await openOwnerFixture();
    const { database, identities } = fixture;
    booking = { createHold: jest.fn(), confirmBooking: jest.fn(), getHoldById: jest.fn() };
    app = createApp({ database, routers: [createOwnerRouter({
      database, authenticate: fixtureAuthentication(identities), booking, clock,
    })] });
  });

  afterAll(async () => { await fixture?.close(); });

  async function facility() {
    const response = await request(app).post(root).set('Authorization', 'Bearer first').send({
      name: 'Schedule Fixture',
      address: '123 Example Street',
      district: 'District 5',
      sportId: '1',
      operatingHours: [{ dayOfWeek: 4, openTime: '08:00', closeTime: '20:00' }],
      courts: [{ name: 'Court A', initialPrice }, { name: 'Court B', initialPrice }],
    });
    expect(response.status).toBe(201);
    return response.body;
  }

  async function confirmed(facilityId, ranges) {
    const db = fixture.database;
    const player = fixture.identities.player.id;
    const { rows: [hold] } = await db.query(
      "INSERT INTO hold (user_id, facility_id, status) VALUES ($1, $2, 'CONFIRMED') RETURNING id", [player, facilityId],
    );
    const { rows: [reservation] } = await db.query(
      "INSERT INTO booking (hold_id, user_id, facility_id, source) VALUES ($1, $2, $3, 'APP') RETURNING id",
      [hold.id, player, facilityId],
    );
    for (const [courtId, start, end] of ranges) {
      await db.query(
        `INSERT INTO schedule_entry
         (court_id, facility_id, start_time, end_time, entry_type, hold_id, booking_id, unit_price)
         VALUES ($1, $2, $3, $4, 'BOOKING', $5, $6, 80000)`,
        [courtId, facilityId, start, end, hold.id, reservation.id],
      );
    }
    return reservation.id;
  }

  function preview(facilityId, change) {
    return request(app).post(`${root}/${facilityId}/schedule-changes/preview`)
      .set('Authorization', 'Bearer first').send({ change });
  }

  function apply(facilityId, change, expectedBookingIds, key = randomUUID()) {
    return request(app).post(`${root}/${facilityId}/schedule-changes/apply`)
      .set('Authorization', 'Bearer first').set('Idempotency-Key', key).send({ change, expectedBookingIds });
  }

  function block(courtId) {
    return { type: 'BLOCK', courtId, startTime: '2026-12-10T03:00:00Z', endTime: '2026-12-10T04:00:00Z' };
  }

  test('accepts a block exactly 24 hours ahead and replays without duplicating it', async () => {
    const data = await facility();
    const change = block(data.courts[0].id);
    const before = await preview(data.id, change);
    expect(before.body.expectedBookingIds).toEqual([]);
    const key = randomUUID();

    expect((await apply(data.id, change, [], key)).status).toBe(200);
    expect((await apply(data.id, change, [], key)).status).toBe(200);
    expect((await apply(data.id, { ...change, endTime: '2026-12-10T04:30:00Z' }, [], key)).status).toBe(422);

    const blocks = await fixture.database.query("SELECT id FROM schedule_entry WHERE facility_id = $1 AND entry_type = 'BLOCK'", [data.id]);
    expect(blocks.rowCount).toBe(1);
  });

  test('requests reconfirmation when the affected set changes, then cancels a whole booking once', async () => {
    const data = await facility();
    const [first, other] = data.courts;
    const change = block(first.id);
    expect((await preview(data.id, change)).body.expectedBookingIds).toEqual([]);
    const bookingId = await confirmed(data.id, [
      [first.id, '2026-12-10T03:30:00Z', '2026-12-10T04:30:00Z'],
      [other.id, '2026-12-10T03:00:00Z', '2026-12-10T03:30:00Z'],
    ]);

    const stale = await apply(data.id, change, []);
    expect(stale.status).toBe(409);
    expect(stale.body.error).toMatchObject({ code: 'AFFECTED_BOOKINGS_CHANGED', details: { expectedBookingIds: [bookingId] } });
    expect((await fixture.database.query('SELECT status FROM booking WHERE id = $1', [bookingId])).rows[0].status).toBe('CONFIRMED');

    expect((await apply(data.id, change, [bookingId])).status).toBe(200);
    expect((await fixture.database.query('SELECT 1 FROM schedule_entry WHERE booking_id = $1 AND is_active', [bookingId])).rowCount).toBe(0);
    const notices = await fixture.database.query('SELECT affected_items FROM notification WHERE booking_id = $1', [bookingId]);
    expect(notices.rows).toEqual([{ affected_items: [{
      courtId: first.id, courtName: first.name, startTime: '2026-12-10T03:30:00.000Z', endTime: '2026-12-10T04:00:00.000Z',
    }] }]);
  });

  test('checks the earliest slot across all courts of the affected booking', async () => {
    const data = await facility();
    const [first, other] = data.courts;
    await confirmed(data.id, [
      [first.id, '2026-12-10T03:00:00Z', '2026-12-10T03:30:00Z'],
      [other.id, '2026-12-10T02:30:00Z', '2026-12-10T03:00:00Z'],
    ]);

    const response = await preview(data.id, block(first.id));
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('BOOKING_TOO_SOON');
  });

  test('keeps schedule unchanged while an affected hold is still active', async () => {
    const data = await facility();
    const courtId = data.courts[0].id;
    const { rows: [hold] } = await fixture.database.query(
      'INSERT INTO hold (user_id, facility_id) VALUES ($1, $2) RETURNING id', [fixture.identities.player.id, data.id],
    );
    await fixture.database.query(
      `INSERT INTO schedule_entry (court_id, facility_id, start_time, end_time, entry_type, hold_id, unit_price)
       VALUES ($1, $2, '2026-12-10T03:00:00Z', '2026-12-10T03:30:00Z', 'HOLD', $3, 80000)`, [courtId, data.id, hold.id],
    );

    try {
      const response = await apply(data.id, block(courtId), []);
      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('AFFECTED_HOLDS_ACTIVE');
      expect((await fixture.database.query("SELECT 1 FROM schedule_entry WHERE facility_id = $1 AND entry_type = 'BLOCK'", [data.id])).rowCount).toBe(0);
    } finally {
      await fixture.database.query('UPDATE schedule_entry SET is_active = false WHERE hold_id = $1', [hold.id]);
      await fixture.database.query("UPDATE hold SET status = 'RELEASED', released_at = now() WHERE id = $1", [hold.id]);
    }
  });

  test('changes hours and soft-deletes a court with an empty affected set', async () => {
    const data = await facility();
    expect((await apply(data.id, { type: 'OPERATING_HOURS', operatingHours: [] }, [])).status).toBe(200);
    expect((await fixture.database.query('SELECT 1 FROM operating_hours WHERE facility_id = $1', [data.id])).rowCount).toBe(0);

    const courtId = data.courts[0].id;
    expect((await apply(data.id, { type: 'DELETE_COURT', courtId }, [])).status).toBe(200);
    expect((await fixture.database.query('SELECT status FROM court WHERE id = $1', [courtId])).rows[0].status).toBe('DELETED');
  });

  test('delegates direct booking and replay to the shared booking service', async () => {
    const data = await facility();
    const ownerId = fixture.identities.first.id;
    const { rows: [hold] } = await fixture.database.query(
      "INSERT INTO hold (user_id, facility_id, source) VALUES ($1, $2, 'IN_PERSON') RETURNING id, expires_at",
      [ownerId, data.id],
    );
    const body = { holdId: hold.id, source: 'IN_PERSON', status: 'ACTIVE', expiresAt: hold.expires_at, isDirect: true };
    booking.createHold.mockResolvedValueOnce({ httpStatus: 201, body })
      .mockResolvedValueOnce({ httpStatus: 201, body, replayed: true });
    booking.getHoldById.mockResolvedValueOnce({ ...body, status: 'CONFIRMED' });

    const path = `${root}/${data.id}/direct-holds`;
    const key = randomUUID();
    const selections = [{ courtId: data.courts[0].id, slotStartTimes: ['2026-12-09T03:30:00Z'] }];
    const send = (user) => request(app).post(path).set('Authorization', 'Bearer ' + user)
      .set('Idempotency-Key', key).send({ selections });
    await send('second').expect(403);
    expect(booking.createHold).not.toHaveBeenCalled();
    await send('first').expect(201);
    expect(booking.createHold).toHaveBeenCalledWith(ownerId, 'FACILITY_OWNER', data.id, selections, true,
      { idempotencyKey: key, path });

    const confirmPath = path + '/' + hold.id + '/confirm';
    const confirmKey = randomUUID();
    booking.confirmBooking.mockResolvedValueOnce({ httpStatus: 201, body: { bookingId: '42' } });
    await request(app).post(confirmPath).set('Authorization', 'Bearer first')
      .set('Idempotency-Key', confirmKey).expect(201, { bookingId: '42' });
    expect(booking.confirmBooking).toHaveBeenCalledWith(ownerId, hold.id, true,
      { idempotencyKey: confirmKey, path: confirmPath });

    const replay = await send('first').expect(201);
    expect(booking.getHoldById).toHaveBeenCalledWith(ownerId, hold.id);
    expect(replay.body.status).toBe('CONFIRMED');
    const other = await facility();
    await request(app).post(`${root}/${other.id}/direct-holds/${hold.id}/confirm`)
      .set('Authorization', 'Bearer first').set('Idempotency-Key', randomUUID()).expect(404);
    expect(booking.confirmBooking).toHaveBeenCalledTimes(1);
  });

  test('preserves booking errors and conflict details', async () => {
    const data = await facility();
    const details = { conflictedSlots: [{ courtId: data.courts[0].id, startTime: '2026-12-09T03:30:00Z' }] };
    booking.createHold.mockRejectedValueOnce(Object.assign(new Error('Conflict'), {
      name: 'AppError', httpStatus: 409, code: 'SLOT_CONFLICT', details,
    }));
    const response = await request(app).post(`${root}/${data.id}/direct-holds`)
      .set('Authorization', 'Bearer first').set('Idempotency-Key', randomUUID())
      .send({ selections: [{ courtId: data.courts[0].id, slotStartTimes: ['2026-12-09T03:30:00Z'] }] }).expect(409);
    expect(response.body.error).toMatchObject({ code: 'SLOT_CONFLICT', details });
  });
});
