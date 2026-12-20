import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import {
  ACCESS_TOKEN_STORAGE_KEY,
  addOwnerCourt,
  buildOwnerToolPath,
  createOwnerFacility,
  describeOwnerError,
  getEffectiveCurrentPrice,
  listOwnerFacilitiesForMode,
  listSampleFacilities,
  loadRealOwnerFacility,
  normalizePriceInput,
  OWNER_MODE_STORAGE_KEY,
  renameOwnerCourt,
  resetSampleOwnerStore,
  setSampleOwnerMode,
  updateCourtPrice,
  updateOwnerFacility,
  USER_STORAGE_KEY,
  validateCreateFacilityInput,
} from '../../src/features/owner/owner-api.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

describe('PA5-08 Owner Facility & Pricing UI client (PR #76 & #89 contract, TC-201..TC-217, TC-239)', () => {
  beforeEach(() => {
    globalThis.localStorage = createMemoryStorage({
      [ACCESS_TOKEN_STORAGE_KEY]: 'sample-jwt.1.FACILITY_OWNER',
      [USER_STORAGE_KEY]: JSON.stringify({ id: '1', role: 'FACILITY_OWNER' }),
      [OWNER_MODE_STORAGE_KEY]: 'sample',
    });
    resetSampleOwnerStore();
  });

  test('TC-202, TC-203, TC-210..TC-213, TC-216, TC-217: validates facility, operating hours, bigint IDs, and price boundaries', () => {
    assert.throws(
      () =>
        validateCreateFacilityInput({
          name: '   ',
          address: '123 St',
          district: 'District 5',
          sportId: '1',
          operatingHours: [{ dayOfWeek: 1, openTime: '08:00', closeTime: '20:00' }],
          courts: [{ name: 'Court A', initialPrice: { amountPerSlot: 80000, effectiveFrom: '2026-12-01T00:00:00Z' } }],
        }),
      (err) => err.code === 'VALIDATION_ERROR',
    );

    assert.throws(
      () =>
        validateCreateFacilityInput({
          name: 'Valid',
          address: '123 St',
          district: 'District 5',
          sportId: '9223372036854775808',
          operatingHours: [{ dayOfWeek: 1, openTime: '08:00', closeTime: '20:00' }],
          courts: [{ name: 'Court A', initialPrice: { amountPerSlot: 80000, effectiveFrom: '2026-12-01T00:00:00Z' } }],
        }),
      (err) => err.code === 'VALIDATION_ERROR',
    );

    // TC-216: closeTime <= openTime rejected
    assert.throws(
      () =>
        validateCreateFacilityInput({
          name: 'Valid',
          address: '123 St',
          district: 'District 5',
          sportId: '1',
          operatingHours: [{ dayOfWeek: 1, openTime: '20:00', closeTime: '08:00' }],
          courts: [{ name: 'Court A', initialPrice: { amountPerSlot: 80000, effectiveFrom: '2026-12-01T00:00:00Z' } }],
        }),
      (err) => err.code === 'VALIDATION_ERROR',
    );

    // TC-210: 0 is valid; TC-211/212/213: negative, non-numeric, invalid date rejected
    assert.equal(
      normalizePriceInput({ amountPerSlot: 0, effectiveFrom: '2026-12-20T18:30:00Z' }).amountPerSlot,
      0,
    );
    assert.throws(() => normalizePriceInput({ amountPerSlot: -1, effectiveFrom: '2026-12-20T18:30:00Z' }));
    assert.throws(() => normalizePriceInput({ amountPerSlot: 'abc', effectiveFrom: '2026-12-20T18:30:00Z' }));
    assert.throws(() => normalizePriceInput({ amountPerSlot: 100000, effectiveFrom: 'not-a-date' }));
  });

  test('TC-201, TC-205..TC-208, TC-214, TC-239: creates, updates, manages 2+ branches, courts, and preserves price history in sample mode', async () => {
    const created = await createOwnerFacility(
      {
        name: 'Match Point',
        address: '123 Example Street',
        district: 'District 5',
        sportId: '1',
        amenityIds: ['1'],
        operatingHours: [{ dayOfWeek: 1, openTime: '08:00', closeTime: '20:00' }],
        courts: [
          {
            name: 'Court A',
            initialPrice: { amountPerSlot: 80000, effectiveFrom: '2026-12-01T00:00:00Z' },
          },
        ],
      },
      { sample: true },
    );
    assert.equal(created.name, 'Match Point');
    assert.equal(listSampleFacilities().length, 3);

    const updated = await updateOwnerFacility(
      created.id,
      { name: 'Match Point Central', amenityIds: [], description: null },
      { sample: true },
    );
    assert.equal(updated.name, 'Match Point Central');
    assert.deepEqual(updated.amenityIds, []);

    const courtB = await addOwnerCourt(
      created.id,
      { name: 'Court B', initialPrice: { amountPerSlot: 90000, effectiveFrom: '2026-12-01T00:00:00Z' } },
      { sample: true },
    );
    await assert.rejects(
      addOwnerCourt(
        created.id,
        { name: 'Court B', initialPrice: { amountPerSlot: 90000, effectiveFrom: '2026-12-01T00:00:00Z' } },
        { sample: true },
      ),
      (err) => err.code === 'VALIDATION_ERROR',
    );

    const renamed = await renameOwnerCourt(created.id, courtB.id, 'Court C', { sample: true });
    assert.equal(renamed.name, 'Court C');

    await updateCourtPrice(
      created.id,
      courtB.id,
      { amountPerSlot: 120000, effectiveFrom: '2026-12-20T11:30:00Z' },
      { sample: true },
    );
    const reloadedCourt = listSampleFacilities()
      .find((f) => f.id === created.id)
      .courts.find((c) => c.id === courtB.id);
    assert.equal(reloadedCourt.prices.length, 2);
    assert.equal(getEffectiveCurrentPrice(reloadedCourt.prices, Date.parse('2026-12-20T11:29:59Z')), 90000);
    assert.equal(getEffectiveCurrentPrice(reloadedCourt.prices, Date.parse('2026-12-20T11:30:00Z')), 120000);
  });

  test('strictly isolates sample vs real API mode, clears on mode/account switch, supports 2 real branches (TC-208), and propagates facilityId to UI-14/UI-15', async () => {
    // Switching off sample mode clears all sample facilities from the active list
    setSampleOwnerMode(false);
    globalThis.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, 'real-jwt-owner-1');
    globalThis.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify({ id: '1', role: 'FACILITY_OWNER' }));
    assert.deepEqual(listOwnerFacilitiesForMode({ sample: false }), []);

    // Links omit facilityId when no real facility is selected (never default to sample #1)
    assert.equal(buildOwnerToolPath('/owner/schedule', ''), '/owner/schedule');
    assert.equal(buildOwnerToolPath('/owner/direct-booking', ''), '/owner/direct-booking');

    const calls = [];
    globalThis.fetch = async (url, init) => {
      calls.push({ url, method: init.method ?? 'GET', body: init.body ? JSON.parse(init.body) : null });
      if (url === '/api/v1/facilities/12') {
        return new Response(
          JSON.stringify({
            id: '12',
            name: 'Real Branch One',
            address: '10 Real St',
            district: 'Thủ Đức',
            description: 'Branch 1',
            sportId: '1',
            sportName: 'Badminton',
            amenities: [{ id: '1', name: 'Parking' }],
            operatingHours: [{ dayOfWeek: 1, openTime: '06:00', closeTime: '22:00' }],
            courts: [{ id: '21', name: 'Real Court 1', status: 'ACTIVE', currentPricePerSlot: 110000 }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url === '/api/v1/owner/facilities' && init.method === 'POST') {
        return new Response(
          JSON.stringify({
            id: '15',
            name: 'Real Branch Two',
            address: '20 Real St',
            district: 'Quận 7',
            sportId: '1',
            amenityIds: ['2'],
            operatingHours: [{ dayOfWeek: 2, openTime: '07:00:00', closeTime: '21:00:00' }],
            courts: [{ id: '25', name: 'Court B1', initialPrice: { amountPerSlot: 95000 } }],
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ id: '21', name: 'Real Court X' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    // Attempting a real write with a sample ID ('1') BEFORE loading/creating a real facility is blocked client-side
    await assert.rejects(
      renameOwnerCourt('1', '1', 'Should Not Call API', { sample: false }),
      (err) => err.code === 'VALIDATION_ERROR',
    );
    await assert.rejects(
      updateOwnerFacility('12', { name: 'Blocked Sample Source' }, { sample: false, facilitySource: 'sample' }),
      (err) => err.code === 'VALIDATION_ERROR',
    );
    assert.equal(calls.length, 0);

    // Load real branch #12 and create real branch #15 (TC-208 two branches in real API mode)
    const branch1 = await loadRealOwnerFacility('12', { sample: false });
    assert.equal(branch1.source, 'real');
    const branch2 = await createOwnerFacility(
      {
        name: 'Real Branch Two',
        address: '20 Real St',
        district: 'Quận 7',
        sportId: '1',
        amenityIds: ['2'],
        operatingHours: [{ dayOfWeek: 2, openTime: '07:00', closeTime: '21:00' }],
        courts: [{ name: 'Court B1', initialPrice: { amountPerSlot: 95000, effectiveFrom: '2026-12-01T00:00:00Z' } }],
      },
      { sample: false },
    );
    assert.equal(branch2.id, '15');

    const realBranches = listOwnerFacilitiesForMode({ sample: false });
    assert.deepEqual(
      realBranches.map((item) => item.id),
      ['12', '15'],
    );
    assert.equal(buildOwnerToolPath('/owner/schedule', '15'), '/owner/schedule?facilityId=15');
    assert.equal(buildOwnerToolPath('/owner/direct-booking', '15'), '/owner/direct-booking?facilityId=15');

    // Now renaming court on loaded real branch #12 succeeds and calls exact PR #76 endpoint
    await renameOwnerCourt('12', '21', 'Real Court X', { sample: false });
    assert.equal(calls.at(-1).url, '/api/v1/owner/facilities/12/courts/21');
    assert.equal(calls.at(-1).method, 'PATCH');
    assert.deepEqual(calls.at(-1).body, { name: 'Real Court X' });

    // Switching to another owner account wipes cached real facilities immediately
    globalThis.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, 'real-jwt-owner-2');
    globalThis.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify({ id: '2', role: 'FACILITY_OWNER' }));
    assert.deepEqual(listOwnerFacilitiesForMode({ sample: false }), []);

    assert.match(describeOwnerError({ code: 'NOT_FACILITY_OWNER' }), /chủ sở hữu/);
    assert.match(describeOwnerError({ code: 'UNAUTHORIZED' }), /Chủ sân/);
  });
});
