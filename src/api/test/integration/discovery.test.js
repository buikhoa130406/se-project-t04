import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import pg from 'pg';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { createDiscoveryRouter } from '../../src/modules/discovery/discovery.routes.js';

const connectionString = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
const describeDb = connectionString ? describe : describe.skip;

async function openDiscoveryFixture() {
  const schema = `pa5_discovery_${randomUUID().replaceAll('-', '')}`;
  const admin = new pg.Pool({ connectionString });
  const database = new pg.Pool({ connectionString, options: `-c search_path=${schema},public` });
  let schemaCreated = false;

  try {
    await admin.query(`CREATE SCHEMA ${schema}`);
    schemaCreated = true;
    const schemaSql = await readFile(
      new URL('../../../../docs/design/data/schema.sql', import.meta.url),
      'utf8',
    );
    await database.query(schemaSql);

    await database.query(`
      INSERT INTO app_user (id, name, email, phone, password_hash, role) OVERRIDING SYSTEM VALUE VALUES
        (1, 'Owner One', 'owner1@test.courtconnect.local', '0900000002', '$2b$10$fixturehash1', 'FACILITY_OWNER'),
        (2, 'Owner Two', 'owner2@test.courtconnect.local', '0900000003', '$2b$10$fixturehash2', 'FACILITY_OWNER'),
        (3, 'Player One', 'player1@test.courtconnect.local', '0900000001', '$2b$10$fixturehash3', 'PLAYER');

      INSERT INTO sport (id, name) OVERRIDING SYSTEM VALUE VALUES
        (1, 'Badminton'),
        (2, 'Football');

      INSERT INTO amenity (id, name) OVERRIDING SYSTEM VALUE VALUES
        (1, 'Parking'),
        (2, 'Showers'),
        (3, 'Water');

      INSERT INTO facility (id, owner_id, sport_id, name, address, district, description) OVERRIDING SYSTEM VALUE VALUES
        (1, 1, 1, 'CourtConnect Center', '100 Test St', 'Thủ Đức', 'Primary test badminton facility'),
        (2, 2, 2, 'Eastside Arena', '200 Test St', 'Quận 7', 'Football test facility'),
        (3, 1, 1, 'North Badminton Club', '300 Test St', 'Thủ Đức', 'Second branch of Owner 1; closed on Sunday'),
        (4, 2, 1, 'South Badminton Hub', '400 Test St', 'Thủ Đức', 'Partial amenity match facility for TC-044');

      INSERT INTO facility_amenity (facility_id, amenity_id) VALUES
        (1, 1), (1, 2),
        (2, 1),
        (3, 3),
        (4, 1);

      INSERT INTO operating_hours (facility_id, day_of_week, open_time, close_time)
      SELECT f.id, d.dow, '06:00'::time, '22:00'::time
      FROM (VALUES (1), (2), (4)) AS f(id)
      CROSS JOIN generate_series(1, 7) AS d(dow);

      INSERT INTO operating_hours (facility_id, day_of_week, open_time, close_time)
      SELECT 3, d.dow, '06:00'::time, '22:00'::time
      FROM generate_series(1, 6) AS d(dow);

      INSERT INTO court (id, facility_id, name, status, deleted_at) OVERRIDING SYSTEM VALUE VALUES
        (1, 1, 'Court 1', 'ACTIVE', NULL),
        (2, 1, 'Court 2', 'ACTIVE', NULL),
        (3, 1, 'Court 3 Deleted', 'DELETED', '2026-12-01 00:00:00+07'),
        (4, 2, 'Court A', 'ACTIVE', NULL),
        (5, 3, 'North Court 1', 'ACTIVE', NULL),
        (6, 4, 'South Court 1', 'ACTIVE', NULL);

      INSERT INTO court_price (court_id, effective_from, amount_per_slot) VALUES
        (1, '2026-01-01 00:00:00+07', 80000.00),
        (1, '2026-12-01 00:00:00+07', 100000.00),
        (1, '2026-12-20 18:30:00+07', 120000.00),
        (2, '2026-01-01 00:00:00+07', 100000.00),
        (3, '2026-01-01 00:00:00+07', 100000.00),
        (4, '2026-01-01 00:00:00+07', 150000.00),
        (5, '2026-01-01 00:00:00+07', 90000.00),
        (6, '2026-01-01 00:00:00+07', 95000.00);

      INSERT INTO hold (id, user_id, facility_id, source, status, created_at, expires_at) OVERRIDING SYSTEM VALUE VALUES
        (1, 3, 1, 'APP', 'ACTIVE', '2026-12-20 08:58:00+07', '2026-12-20 09:03:00+07'),
        (2, 3, 1, 'APP', 'CONFIRMED', '2026-12-15 10:00:00+07', '2026-12-15 10:05:00+07');

      INSERT INTO booking (id, hold_id, user_id, facility_id, source, status, created_at) OVERRIDING SYSTEM VALUE VALUES
        (1, 2, 3, 1, 'APP', 'CONFIRMED', '2026-12-15 10:02:00+07');

      INSERT INTO schedule_entry (court_id, facility_id, start_time, end_time, entry_type, hold_id, booking_id, blocked_by, unit_price, is_active) VALUES
        (1, 1, '2026-12-20 09:00:00+07', '2026-12-20 09:30:00+07', 'HOLD', 1, NULL, NULL, 100000.00, true),
        (1, 1, '2026-12-20 10:00:00+07', '2026-12-20 10:30:00+07', 'BOOKING', 2, 1, NULL, 100000.00, true),
        (1, 1, '2026-12-20 11:00:00+07', '2026-12-20 11:30:00+07', 'BLOCK', NULL, NULL, 1, NULL, true);
    `);

    return {
      database,
      async close() {
        await database.end();
        try {
          await admin.query(`DROP SCHEMA ${schema} CASCADE`);
        } finally {
          await admin.end();
        }
      },
    };
  } catch (error) {
    await database.end();
    try {
      if (schemaCreated) await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    } finally {
      await admin.end();
    }
    throw error;
  }
}

describeDb('PA5-04 Facility Discovery API on PostgreSQL (TC-040..TC-059)', () => {
  let fixture;
  let app;

  beforeAll(async () => {
    fixture = await openDiscoveryFixture();
    app = createApp({
      database: fixture.database,
      routers: [
        createDiscoveryRouter({
          database: fixture.database,
          now: () => new Date('2026-12-15T03:00:00.000Z'),
        }),
      ],
    });
  });

  afterAll(async () => {
    await fixture?.close();
  });

  test('TC-040, TC-043, TC-044, TC-045, TC-048, TC-049: executes PostgreSQL facility search, AND amenity filters, and pagination', async () => {
    const baseSearch = await request(app)
      .get('/api/v1/facilities')
      .query({ sportId: '1', district: 'Thủ Đức' });
    expect(baseSearch.status).toBe(200);
    expect(baseSearch.body.items.map((item) => item.id)).toEqual(['1', '3', '4']);

    const andFilter = await request(app)
      .get('/api/v1/facilities')
      .query({ sportId: '1', district: 'Thủ Đức', amenityIds: '1,2' });
    expect(andFilter.status).toBe(200);
    expect(andFilter.body.items.map((item) => item.id)).toEqual(['1']);

    const unknownAmenity = await request(app)
      .get('/api/v1/facilities')
      .query({ amenityIds: '9999' });
    expect(unknownAmenity.status).toBe(200);
    expect(unknownAmenity.body.items).toEqual([]);

    const keywordLimit = await request(app)
      .get('/api/v1/facilities')
      .query({ keyword: 'CourtConnect', limit: '1' });
    expect(keywordLimit.status).toBe(200);
    expect(keywordLimit.body.items).toHaveLength(1);
    expect(keywordLimit.body.items[0].id).toBe('1');
  });

  test('TC-050, TC-051, TC-053, TC-054, TC-055, TC-056, TC-057, TC-059: queries PostgreSQL details, active courts, 18:30 price boundary, and closed Sunday', async () => {
    const detail = await request(app).get('/api/v1/facilities/1');
    expect(detail.status).toBe(200);
    expect(detail.body.courts.map((court) => court.id)).toEqual(['1', '2']);

    const schedule = await request(app)
      .get('/api/v1/facilities/1/schedule')
      .query({ date: '2026-12-20' });
    expect(schedule.status).toBe(200);
    const slots = new Map(schedule.body.courts[0].slots.map((slot) => [slot.startTime, slot]));
    expect(slots.get('2026-12-20T01:00:00.000Z')?.status).toBe('AVAILABLE');
    expect(slots.get('2026-12-20T02:00:00.000Z')?.status).toBe('HELD');
    expect(slots.get('2026-12-20T03:00:00.000Z')?.status).toBe('BOOKED');
    expect(slots.get('2026-12-20T04:00:00.000Z')?.status).toBe('BLOCKED');
    expect(slots.get('2026-12-20T11:00:00.000Z')?.price).toBe(100000);
    expect(slots.get('2026-12-20T11:30:00.000Z')?.price).toBe(120000);

    const closedSunday = await request(app)
      .get('/api/v1/facilities/3/schedule')
      .query({ date: '2026-12-20' });
    expect(closedSunday.status).toBe(200);
    expect(closedSunday.body.isClosed).toBe(true);
    expect(closedSunday.body.courts[0].slots).toEqual([]);

    expect((await request(app).get('/api/v1/facilities/99999')).status).toBe(404);
    expect((await request(app).get('/api/v1/facilities/9223372036854775807')).status).toBe(404);
    expect((await request(app).get('/api/v1/facilities/9223372036854775808')).status).toBe(400);
    expect(
      (
        await request(app)
          .get('/api/v1/facilities/9223372036854775808/schedule')
          .query({ date: '2026-12-20' })
      ).status,
    ).toBe(400);
    expect(
      (await request(app).get('/api/v1/facilities').query({ sportId: '9223372036854775808' }))
        .status,
    ).toBe(400);
    expect(
      (await request(app).get('/api/v1/facilities/1/schedule').query({ date: 'invalid' })).status,
    ).toBe(400);
  });
});
