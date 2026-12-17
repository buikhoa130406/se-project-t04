import { describe, expect, jest, test } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { createDiscoveryRepository } from '../../src/modules/discovery/discovery.repository.js';
import { createDiscoveryRouter } from '../../src/modules/discovery/discovery.routes.js';
import { generateCourtSlots } from '../../src/modules/discovery/discovery.service.js';

const FIXED_NOW = new Date('2026-12-15T03:00:00.000Z');

export function createFixtureRepository() {
  const sports = [
    { id: 1, name: 'Badminton' },
    { id: 2, name: 'Football' },
  ];
  const amenities = [
    { id: 1, name: 'Parking' },
    { id: 2, name: 'Showers' },
    { id: 3, name: 'Water' },
  ];
  const facilities = [
    {
      id: 1,
      owner_id: 1,
      sport_id: 1,
      sport_name: 'Badminton',
      name: 'CourtConnect Center',
      address: '100 Test St',
      district: 'Thủ Đức',
      description: 'Primary test badminton facility',
      amenityIds: ['1', '2'],
      amenities: ['Parking', 'Showers'],
      min_price: 100000,
      open_time: '06:00:00',
      close_time: '22:00:00',
    },
    {
      id: 2,
      owner_id: 2,
      sport_id: 2,
      sport_name: 'Football',
      name: 'Eastside Arena',
      address: '200 Test St',
      district: 'Quận 7',
      description: 'Football test facility',
      amenityIds: ['1'],
      amenities: ['Parking'],
      min_price: 150000,
      open_time: '06:00:00',
      close_time: '22:00:00',
    },
    {
      id: 3,
      owner_id: 1,
      sport_id: 1,
      sport_name: 'Badminton',
      name: 'North Badminton Club',
      address: '300 Test St',
      district: 'Thủ Đức',
      description: 'Second branch of Owner 1; closed on Sunday',
      amenityIds: ['3'],
      amenities: ['Water'],
      min_price: 90000,
      open_time: '06:00:00',
      close_time: '22:00:00',
    },
    {
      id: 4,
      owner_id: 2,
      sport_id: 1,
      sport_name: 'Badminton',
      name: 'South Badminton Hub',
      address: '400 Test St',
      district: 'Thủ Đức',
      description: 'Partial amenity match facility for TC-044',
      amenityIds: ['1'],
      amenities: ['Parking'],
      min_price: 95000,
      open_time: '06:00:00',
      close_time: '22:00:00',
    },
  ];

  const courts = [
    { id: 1, facility_id: 1, name: 'Court 1', status: 'ACTIVE', current_price_per_slot: 100000 },
    { id: 2, facility_id: 1, name: 'Court 2', status: 'ACTIVE', current_price_per_slot: 100000 },
    { id: 3, facility_id: 1, name: 'Court 3 Deleted', status: 'DELETED', current_price_per_slot: 100000 },
    { id: 4, facility_id: 2, name: 'Court A', status: 'ACTIVE', current_price_per_slot: 150000 },
    { id: 5, facility_id: 3, name: 'North Court 1', status: 'ACTIVE', current_price_per_slot: 90000 },
    { id: 6, facility_id: 4, name: 'South Court 1', status: 'ACTIVE', current_price_per_slot: 95000 },
  ];

  const prices = [
    { court_id: 1, effective_from: '2026-01-01T00:00:00+07:00', amount_per_slot: 80000 },
    { court_id: 1, effective_from: '2026-12-01T00:00:00+07:00', amount_per_slot: 100000 },
    { court_id: 1, effective_from: '2026-12-20T18:30:00+07:00', amount_per_slot: 120000 },
    { court_id: 2, effective_from: '2026-01-01T00:00:00+07:00', amount_per_slot: 100000 },
    { court_id: 4, effective_from: '2026-01-01T00:00:00+07:00', amount_per_slot: 150000 },
    { court_id: 5, effective_from: '2026-01-01T00:00:00+07:00', amount_per_slot: 90000 },
    { court_id: 6, effective_from: '2026-01-01T00:00:00+07:00', amount_per_slot: 95000 },
  ];

  const entries = [
    {
      facility_id: 1,
      court_id: 1,
      start_time: '2026-12-20T09:00:00+07:00',
      end_time: '2026-12-20T09:30:00+07:00',
      entry_type: 'HOLD',
      is_active: true,
    },
    {
      facility_id: 1,
      court_id: 1,
      start_time: '2026-12-20T10:00:00+07:00',
      end_time: '2026-12-20T11:00:00+07:00',
      entry_type: 'BOOKING',
      is_active: true,
    },
    {
      facility_id: 1,
      court_id: 1,
      start_time: '2026-12-20T11:00:00+07:00',
      end_time: '2026-12-20T11:30:00+07:00',
      entry_type: 'BLOCK',
      is_active: true,
    },
  ];

  function getOperatingHoursForFacility(facilityId) {
    const maxDay = Number(facilityId) === 3 ? 6 : 7;
    const rows = [];
    for (let day = 1; day <= maxDay; day += 1) {
      rows.push({ day_of_week: day, open_time: '06:00:00', close_time: '22:00:00' });
    }
    return rows;
  }

  return {
    async listFilterMetadata() {
      return {
        sports,
        amenities,
        districts: [{ district: 'Quận 7' }, { district: 'Thủ Đức' }],
      };
    },

    async searchFacilities({ sportId, district, keyword, amenityIds, limit, offset }) {
      const matched = facilities.filter((fac) => {
        if (sportId !== null && String(fac.sport_id) !== sportId) return false;
        if (district !== null && fac.district !== district) return false;
        if (keyword !== null) {
          const needle = keyword.toLowerCase();
          if (
            !fac.name.toLowerCase().includes(needle) &&
            !fac.address.toLowerCase().includes(needle)
          ) {
            return false;
          }
        }
        if (amenityIds.length > 0 && !amenityIds.every((id) => fac.amenityIds.includes(id))) {
          return false;
        }
        return true;
      });

      return {
        total: matched.length,
        rows: matched.slice(offset, offset + limit),
      };
    },

    async findFacilityById(facilityId) {
      return facilities.find((fac) => String(fac.id) === facilityId) ?? null;
    },

    async findFacilityRelations(facilityId) {
      const fac = facilities.find((item) => String(item.id) === facilityId);
      return {
        amenities: amenities.filter((item) => fac.amenityIds.includes(String(item.id))),
        operatingHours: getOperatingHoursForFacility(facilityId),
        courts: courts.filter(
          (court) => String(court.facility_id) === facilityId && court.status === 'ACTIVE',
        ),
      };
    },

    async facilityExists(facilityId) {
      return facilities.some((fac) => String(fac.id) === facilityId);
    },

    async findScheduleDayContext(facilityId, dayOfWeek) {
      const hours =
        getOperatingHoursForFacility(facilityId).find((item) => item.day_of_week === dayOfWeek) ??
        null;
      const activeCourts = courts
        .filter((court) => String(court.facility_id) === facilityId && court.status === 'ACTIVE')
        .map(({ id, name }) => ({ id, name }));
      return { hours, courts: activeCourts };
    },

    async findActiveEntriesAndPrices(facilityId, courtIds, dayStartIso, dayEndIso) {
      const startMs = new Date(dayStartIso).getTime();
      const endMs = new Date(dayEndIso).getTime();
      return {
        entries: entries.filter(
          (entry) =>
            String(entry.facility_id) === facilityId &&
            courtIds.includes(String(entry.court_id)) &&
            entry.is_active &&
            new Date(entry.start_time).getTime() < endMs &&
            new Date(entry.end_time).getTime() > startMs,
        ),
        prices: prices.filter(
          (price) =>
            courtIds.includes(String(price.court_id)) &&
            new Date(price.effective_from).getTime() <= endMs,
        ),
      };
    },
  };
}

describe('PA5-04 Facility Discovery & Availability API (TC-040..TC-059)', () => {
  const repository = createFixtureRepository();
  const app = createApp({
    database: { query: async () => ({ rows: [] }) },
    routers: [createDiscoveryRouter({ repository, now: () => FIXED_NOW })],
  });

  test('GET /api/v1/facilities/filters returns public sports, amenities, and districts', async () => {
    const res = await request(app).get('/api/v1/facilities/filters');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      sports: [
        { id: '1', name: 'Badminton' },
        { id: '2', name: 'Football' },
      ],
      amenities: [
        { id: '1', name: 'Parking' },
        { id: '2', name: 'Showers' },
        { id: '3', name: 'Water' },
      ],
      districts: ['Quận 7', 'Thủ Đức'],
    });
  });

  test('TC-040, TC-041, TC-042: searches facilities by sport and district for both guest and signed-in player', async () => {
    const query = { sportId: '1', district: 'Thủ Đức' };
    const guestRes = await request(app).get('/api/v1/facilities').query(query);
    const playerRes = await request(app)
      .get('/api/v1/facilities')
      .set('Authorization', 'Bearer synthetic-player-token')
      .query(query);

    expect(guestRes.status).toBe(200);
    expect(guestRes.body.total).toBe(3);
    expect(guestRes.body.items.map((item) => item.id)).toEqual(['1', '3', '4']);
    expect(guestRes.body.items[0]).toMatchObject({
      id: '1',
      name: 'CourtConnect Center',
      address: '100 Test St',
      district: 'Thủ Đức',
      sportId: '1',
      minPrice: 100000,
      openTime: '06:00',
      closeTime: '22:00',
    });
    expect(playerRes.status).toBe(200);
    expect(playerRes.body).toEqual(guestRes.body);
  });

  test('TC-043 & TC-044: filters facilities by single and multiple amenities with AND semantics', async () => {
    const singleRes = await request(app)
      .get('/api/v1/facilities')
      .query({ sportId: '1', district: 'Thủ Đức', amenityIds: '1' });

    expect(singleRes.status).toBe(200);
    expect(singleRes.body.items.map((item) => item.id)).toEqual(['1', '4']);

    const andRes = await request(app)
      .get('/api/v1/facilities')
      .query({ sportId: '1', district: 'Thủ Đức', amenityIds: '1,2' });

    expect(andRes.status).toBe(200);
    expect(andRes.body.total).toBe(1);
    expect(andRes.body.items.map((item) => item.id)).toEqual(['1']);
  });

  test('TC-045 & TC-046: returns empty list for non-matching district and refreshes when criteria change', async () => {
    const emptyRes = await request(app).get('/api/v1/facilities').query({ district: 'Quận 12' });
    expect(emptyRes.status).toBe(200);
    expect(emptyRes.body).toMatchObject({ items: [], total: 0 });

    const updatedRes = await request(app).get('/api/v1/facilities').query({ district: 'Quận 7' });
    expect(updatedRes.status).toBe(200);
    expect(updatedRes.body.items.map((item) => item.id)).toEqual(['2']);
  });

  test('TC-047: rejects invalid pagination, non-numeric IDs, and out-of-range PostgreSQL bigint IDs with 400 VALIDATION_ERROR', async () => {
    for (const invalidQuery of [
      { sportId: 'abc' },
      { sportId: '9223372036854775808' },
      { sportId: '99999999999999999999' },
      { page: '0' },
      { page: '9223372036854775808' },
      { limit: '0' },
      { limit: '-2' },
      { limit: '9223372036854775808' },
      { page: '10000000000', limit: '10000000000' },
      { amenityIds: '1,abc' },
      { amenityIds: '1,9223372036854775808' },
    ]) {
      const res = await request(app).get('/api/v1/facilities').query(invalidQuery);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }

    for (const overflowId of ['9223372036854775808', '99999999999999999999']) {
      const detailOverflow = await request(app).get(`/api/v1/facilities/${overflowId}`);
      expect(detailOverflow.status).toBe(400);
      expect(detailOverflow.body.error.code).toBe('VALIDATION_ERROR');

      const scheduleOverflow = await request(app)
        .get(`/api/v1/facilities/${overflowId}/schedule`)
        .query({ date: '2026-12-20' });
      expect(scheduleOverflow.status).toBe(400);
      expect(scheduleOverflow.body.error.code).toBe('VALIDATION_ERROR');
    }

    // Exact PostgreSQL signed 64-bit max (2^63 - 1) is valid domain input -> 404 / empty 200, never 400 or 500
    const maxBigInt = '9223372036854775807';
    expect((await request(app).get(`/api/v1/facilities/${maxBigInt}`)).status).toBe(404);
    expect(
      (await request(app).get('/api/v1/facilities').query({ amenityIds: maxBigInt })).status,
    ).toBe(200);
  });

  test('TC-048 & TC-049: handles unknown numeric amenityId cleanly and supports keyword search with limit=1', async () => {
    const unknownAmenity = await request(app)
      .get('/api/v1/facilities')
      .query({ amenityIds: '9999' });
    expect(unknownAmenity.status).toBe(200);
    expect(unknownAmenity.body).toMatchObject({ items: [], total: 0 });

    const keywordPaged = await request(app)
      .get('/api/v1/facilities')
      .query({ keyword: 'Badminton', page: '1', limit: '1' });
    expect(keywordPaged.status).toBe(200);
    expect(keywordPaged.body.total).toBe(2);
    expect(keywordPaged.body.items).toHaveLength(1);
    expect(keywordPaged.body.items[0].id).toBe('3');
  });

  test('TC-050, TC-051, TC-053, TC-055, TC-058: returns facility details, excludes deleted courts, and derives 32 slots with 4 statuses and 18:30 price split', async () => {
    const detailRes = await request(app).get('/api/v1/facilities/1');
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.courts.map((court) => court.id)).toEqual(['1', '2']);
    expect(detailRes.body.amenities.map((amenity) => amenity.name)).toEqual([
      'Parking',
      'Showers',
    ]);

    const scheduleRes = await request(app)
      .get('/api/v1/facilities/1/schedule')
      .query({ date: '2026-12-20' });

    expect(scheduleRes.status).toBe(200);
    expect(scheduleRes.body.date).toBe('2026-12-20');
    expect(scheduleRes.body.serverNow).toBe(FIXED_NOW.toISOString());
    expect(scheduleRes.body.isClosed).toBe(false);
    expect(scheduleRes.body.courts.map((court) => court.courtId)).toEqual(['1', '2']);

    const court1Slots = scheduleRes.body.courts[0].slots;
    expect(court1Slots).toHaveLength(32);

    const byUtcTime = new Map(court1Slots.map((slot) => [slot.startTime, slot]));
    // 08:00+07 = 01:00Z, 09:00+07 = 02:00Z, 10:00+07 = 03:00Z, 11:00+07 = 04:00Z
    expect(byUtcTime.get('2026-12-20T01:00:00.000Z')).toMatchObject({
      status: 'AVAILABLE',
      price: 100000,
    });
    expect(byUtcTime.get('2026-12-20T02:00:00.000Z')?.status).toBe('HELD');
    expect(byUtcTime.get('2026-12-20T03:00:00.000Z')?.status).toBe('BOOKED');
    expect(byUtcTime.get('2026-12-20T04:00:00.000Z')?.status).toBe('BLOCKED');

    // TC-053: 18:00+07 (11:00Z) = 100,000 vs 18:30+07 (11:30Z) = 120,000
    expect(byUtcTime.get('2026-12-20T11:00:00.000Z')?.price).toBe(100000);
    expect(byUtcTime.get('2026-12-20T11:30:00.000Z')?.price).toBe(120000);
  });

  test('TC-052 & TC-054 & TC-059: handles date switching, closed Sunday on second branch F3, and branch isolation', async () => {
    const sundayF3 = await request(app)
      .get('/api/v1/facilities/3/schedule')
      .query({ date: '2026-12-20' });
    expect(sundayF3.status).toBe(200);
    expect(sundayF3.body.isClosed).toBe(true);
    expect(sundayF3.body.courts[0].slots).toEqual([]);

    const mondayF3 = await request(app)
      .get('/api/v1/facilities/3/schedule')
      .query({ date: '2026-12-21' });
    expect(mondayF3.status).toBe(200);
    expect(mondayF3.body.isClosed).toBe(false);
    expect(mondayF3.body.courts[0].courtId).toBe('5');
    expect(mondayF3.body.courts[0].slots).toHaveLength(32);
    expect(mondayF3.body.courts[0].slots[0].price).toBe(90000);
  });

  test('TC-056 & TC-057: returns 404 FACILITY_NOT_FOUND and 400 INVALID_DATE appropriately', async () => {
    const missingDetail = await request(app).get('/api/v1/facilities/99999');
    expect(missingDetail.status).toBe(404);
    expect(missingDetail.body.error.code).toBe('FACILITY_NOT_FOUND');

    const missingSchedule = await request(app)
      .get('/api/v1/facilities/99999/schedule')
      .query({ date: '2026-12-20' });
    expect(missingSchedule.status).toBe(404);
    expect(missingSchedule.body.error.code).toBe('FACILITY_NOT_FOUND');

    for (const badDate of ['', 'abc', '2026-13-40', '2026-02-30']) {
      const badRes = await request(app)
        .get('/api/v1/facilities/1/schedule')
        .query({ date: badDate });
      expect(badRes.status).toBe(400);
      expect(badRes.body.error.code).toBe('INVALID_DATE');
    }
  });

  test('supports 24:00 closing boundary and SQL parameter generation in createDiscoveryRepository', async () => {
    const midnightSlots = generateCourtSlots(
      '2026-12-20',
      '23:00:00',
      '24:00:00',
      [],
      [{ effective_from: '2026-01-01T00:00:00Z', amount_per_slot: 110000 }],
    );
    expect(midnightSlots).toHaveLength(2);
    expect(midnightSlots[1].endTime).toBe('2026-12-20T17:00:00.000Z');

    const queryMock = jest
      .fn()
      .mockResolvedValueOnce({ rows: [{ total: 1 }] })
      .mockResolvedValueOnce({ rows: [] });
    const sqlRepo = createDiscoveryRepository({ query: queryMock });
    await sqlRepo.searchFacilities({
      sportId: '1',
      district: 'Thủ Đức',
      keyword: 'Court',
      amenityIds: ['1', '2'],
      limit: 10,
      offset: 0,
      nowIso: FIXED_NOW.toISOString(),
    });

    expect(queryMock).toHaveBeenCalledTimes(2);
    expect(queryMock.mock.calls[0][0]).toContain('HAVING COUNT(DISTINCT fa.amenity_id)');
    expect(queryMock.mock.calls[0][1]).toEqual(['1', 'Thủ Đức', '%Court%', ['1', '2'], 2]);
  });
});
