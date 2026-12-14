import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { createOwnerRouter } from '../../src/modules/owner/owner.routes.js';
import { fixtureAuthentication, openOwnerFixture } from './owner-fixture.js';

const initialPrice = { amountPerSlot: 80000, effectiveFrom: '2026-12-01T00:00:00Z' };
const facilityData = {
  name: 'Match Point',
  address: '123 Example Street',
  district: 'District 5',
  sportId: '1',
  amenityIds: ['1'],
  operatingHours: [{ dayOfWeek: 1, openTime: '08:00', closeTime: '20:00' }],
  courts: [{ name: 'Court A', initialPrice }],
};

describe('facility owner API on PostgreSQL', () => {
  let app;
  let fixture;
  const facilities = '/api/v1/owner/facilities';

  beforeAll(async () => {
    fixture = await openOwnerFixture();
    const { database, identities } = fixture;
    app = createApp({ database, routers: [createOwnerRouter({ database, authenticate: fixtureAuthentication(identities) })] });
  });

  afterAll(async () => { await fixture?.close(); });

  const create = () => request(app).post(facilities).set('Authorization', 'Bearer first').send(facilityData);

  test('creates the facility, hours, court and first price together', async () => {
    const response = await create();

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      id: expect.any(String),
      name: facilityData.name,
      amenityIds: ['1'],
      operatingHours: [{ dayOfWeek: 1, openTime: '08:00:00', closeTime: '20:00:00' }],
      courts: [{ name: 'Court A', initialPrice: { amountPerSlot: 80000 } }],
    });
  });

  test('rejects unauthenticated, player and unrelated owner writes', async () => {
    const facility = (await create()).body;
    const path = `${facilities}/${facility.id}`;

    expect((await request(app).patch(path).send({ name: 'Other' })).status).toBe(401);
    for (const identity of ['player', 'second']) {
      const response = await request(app).patch(path).set('Authorization', `Bearer ${identity}`).send({ name: 'Other' });
      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('NOT_FACILITY_OWNER');
    }
  });

  test('updates facility profile and adds and renames a court', async () => {
    const facility = (await create()).body;
    const path = `${facilities}/${facility.id}`;
    const profile = await request(app).patch(path).set('Authorization', 'Bearer first')
      .send({ name: 'Match Point Central', amenityIds: [], description: null });
    expect(profile.status).toBe(200);
    expect(profile.body).toMatchObject({ name: 'Match Point Central', amenityIds: [], description: null });

    const court = await request(app).post(`${path}/courts`).set('Authorization', 'Bearer first')
      .send({ name: 'Court B', initialPrice });
    expect(court.status).toBe(201);

    const rename = await request(app).patch(`${path}/courts/${court.body.id}`).set('Authorization', 'Bearer first')
      .send({ name: 'Court C' });
    expect(rename.status).toBe(200);
    expect(rename.body.name).toBe('Court C');
  });

  test('adds a future price and preserves the earlier price row', async () => {
    const facility = (await create()).body;
    const courtId = facility.courts[0].id;
    const path = `${facilities}/${facility.id}/courts/${courtId}/price`;
    const response = await request(app).put(path).set('Authorization', 'Bearer first')
      .send({ amountPerSlot: 95000, effectiveFrom: '2026-12-20T03:00:00Z' });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ courtId, amountPerSlot: 95000 });
    const { rows } = await fixture.database.query(
      'SELECT amount_per_slot FROM court_price WHERE court_id = $1 ORDER BY effective_from', [courtId],
    );
    expect(rows.map((price) => Number(price.amount_per_slot))).toEqual([80000, 95000]);
  });

  test('rolls back the facility when a child insert fails', async () => {
    const response = await request(app).post(facilities).set('Authorization', 'Bearer first')
      .send({ ...facilityData, name: 'Should Roll Back', courts: [facilityData.courts[0], facilityData.courts[0]] });

    expect(response.status).toBe(400);
    const { rowCount } = await fixture.database.query("SELECT 1 FROM facility WHERE name = 'Should Roll Back'");
    expect(rowCount).toBe(0);
  });
});
