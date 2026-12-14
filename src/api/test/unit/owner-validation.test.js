import { expect, jest, test } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { createOwnerRouter } from '../../src/modules/owner/owner.routes.js';
import { price } from '../../src/modules/owner/owner-validation.js';

test.each(['2026-02-30T08:00:00Z', '2025-02-29T09:00:00+07:00'])(
  'rejects a nonexistent effective date (%s)',
  (effectiveFrom) => {
    expect(() => price({ amountPerSlot: 95000, effectiveFrom })).toThrow('Invalid effectiveFrom.');
  },
);

test('accepts a leap day and normalizes an offset crossing midnight UTC', () => {
  expect(price({ amountPerSlot: 95000, effectiveFrom: '2028-02-29T00:15:00+07:00' }))
    .toEqual({ amountPerSlot: '95000', effectiveFrom: '2028-02-28T17:15:00.000Z' });
});

test('returns HTTP 400 before writing a price with an invalid effective date', async () => {
  const database = { connect: jest.fn() };
  const authenticate = (req, _res, next) => {
    req.user = { id: '1', role: 'FACILITY_OWNER' };
    next();
  };
  const app = createApp({ database, routers: [createOwnerRouter({ database, authenticate })] });

  const response = await request(app)
    .put('/api/v1/owner/facilities/1/courts/1/price')
    .send({ amountPerSlot: 95000, effectiveFrom: '2026-02-30T08:00:00Z' });

  expect(response.status).toBe(400);
  expect(response.body.error).toMatchObject({
    code: 'VALIDATION_ERROR',
    details: { field: 'effectiveFrom' },
  });
  expect(database.connect).not.toHaveBeenCalled();
});
