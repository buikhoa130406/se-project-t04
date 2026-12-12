import { describe, expect, jest, test } from '@jest/globals';
import express from 'express';
import request from 'supertest';
import { createApp } from '../../src/app.js';

describe('API foundation', () => {
  test('reports readiness after querying PostgreSQL', async () => {
    const database = { query: jest.fn().mockResolvedValue({ rows: [{ result: 1 }] }) };
    const response = await request(createApp({ database })).get('/api/v1/health');

    expect(database.query).toHaveBeenCalledWith('SELECT 1');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', database: 'ready' });
  });

  test('returns the PA3 error envelope if PostgreSQL is unavailable', async () => {
    const database = { query: jest.fn().mockRejectedValue(new Error('connection unavailable')) };
    const response = await request(createApp({ database })).get('/api/v1/health');

    expect(response.status).toBe(503);
    expect(response.body.error).toEqual({
      code: 'DATABASE_UNAVAILABLE',
      message: 'PostgreSQL is currently unavailable.',
      details: {},
      serverNow: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
    });
  });

  test('mounts feature routers under the common API prefix', async () => {
    const router = express.Router();
    router.get('/example', (_request, response) => response.json({ value: 'mounted' }));
    const app = createApp({ database: {}, routers: [router] });

    expect((await request(app).get('/api/v1/example')).body).toEqual({ value: 'mounted' });
    expect((await request(app).get('/example')).status).toBe(404);
  });

  test('rejects invalid JSON with a validation error', async () => {
    const response = await request(createApp({ database: {} }))
      .post('/api/v1/example')
      .type('json')
      .send('{');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
