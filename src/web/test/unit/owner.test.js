import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import {
  addOwnerCourt,
  createOwnerFacility,
  describeOwnerError,
  getEffectiveCurrentPrice,
  listSampleFacilities,
  normalizePriceInput,
  renameOwnerCourt,
  resetSampleOwnerStore,
  updateCourtPrice,
  updateOwnerFacility,
  validateCreateFacilityInput,
} from '../../src/features/owner/owner-api.js';

describe('PA5-08 Owner Facility & Pricing UI client (PR #76 contract, TC-201..TC-217, TC-239)', () => {
  beforeEach(() => {
    resetSampleOwnerStore();
    globalThis.localStorage = {
      getItem: () => 'sample-jwt.1.FACILITY_OWNER',
      setItem: () => {},
      removeItem: () => {},
    };
  });

  test('TC-202, TC-203, TC-210..TC-213, TC-216, TC-217: validates facility, operating hours, and price boundaries', () => {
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
          address: '',
          district: 'District 5',
          sportId: '1',
          operatingHours: [],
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

    // TC-205: update profile and clear amenities & description
    const updated = await updateOwnerFacility(
      created.id,
      { name: 'Match Point Central', amenityIds: [], description: null },
      { sample: true },
    );
    assert.equal(updated.name, 'Match Point Central');
    assert.deepEqual(updated.amenityIds, []);

    // TC-206 & TC-207: add unique court and reject duplicate court name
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

    // TC-239: rename active court
    const renamed = await renameOwnerCourt(created.id, courtB.id, 'Court C', { sample: true });
    assert.equal(renamed.name, 'Court C');

    // TC-214: add future price while preserving earlier price row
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

  test('sends exact #76 PR endpoints, decimal string IDs, and maps 401/403 owner errors', async () => {
    const calls = [];
    globalThis.fetch = async (url, init) => {
      calls.push({ url, method: init.method, body: JSON.parse(init.body) });
      return new Response(JSON.stringify({ id: '99', name: 'Court X' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    await renameOwnerCourt('1', '2', 'Court X', { sample: false });
    assert.equal(calls[0].url, '/api/v1/owner/facilities/1/courts/2');
    assert.equal(calls[0].method, 'PATCH');
    assert.deepEqual(calls[0].body, { name: 'Court X' });

    assert.match(describeOwnerError({ code: 'NOT_FACILITY_OWNER' }), /chủ sở hữu/);
    assert.match(describeOwnerError({ code: 'UNAUTHORIZED' }), /Chủ sân/);
  });
});
