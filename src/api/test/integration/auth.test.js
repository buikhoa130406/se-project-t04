import { beforeAll, afterAll, expect, test } from '@jest/globals';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import express from 'express';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { createAuth } from '../../src/modules/auth/auth.routes.js';
import { requireRole } from '../../src/modules/auth/auth.middleware.js';

const url = process.env.TEST_DATABASE_URL;
if (!url || url === process.env.DATABASE_URL) throw new Error('Use a separate TEST_DATABASE_URL');
const database = new pg.Client({ connectionString: url });
const secret = randomBytes(32).toString('hex');
const { router, authenticate } = createAuth({ database, secret });
const probe = express.Router();
probe.get('/owner-check', authenticate, requireRole('FACILITY_OWNER'), (_req, res) => res.sendStatus(204));
const api = request(createApp({ database, routers: [router, probe] }));
const password = 'TestPass123!';
const profile = { name: 'An', email: 'an@example.org', phone: '09000001', role: 'PLAYER' };

beforeAll(async () => {
  await database.connect();
  await database.query(`CREATE TEMP TABLE app_user (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name text NOT NULL,
    email text UNIQUE NOT NULL, phone text UNIQUE NOT NULL, password_hash text NOT NULL,
    role text NOT NULL CHECK (role IN ('PLAYER','FACILITY_OWNER')))`);
});
afterAll(() => database.end());

test.each([profile, { ...profile, role: 'FACILITY_OWNER', email: 'owner@example.org', phone: '09000002' }])(
  'TC-002/011/013/017/020/022 register, login, me and permissions for $role', async user => {
    const account = { ...user, password };
    const created = await api.post('/api/v1/auth/register').send(account).expect(201);
    const publicUser = { ...user, id: expect.stringMatching(/^\d+$/) };
    expect(created.body).toEqual({ user: publicUser });
    const result = await database.query('SELECT password_hash FROM app_user WHERE email=$1', [user.email]);
    expect(await bcrypt.compare(password, result.rows[0].password_hash)).toBe(true);
    const login = await api.post('/api/v1/auth/login').send(account).expect(200);
    expect(login.body).toEqual({ user: publicUser, accessToken: expect.any(String) });
    const header = 'Bearer ' + login.body.accessToken;
    await api.get('/api/v1/auth/me').set('Authorization', header).expect(200, created.body.user);
    await api.get('/api/v1/owner-check').set('Authorization', header).expect(user.role === 'PLAYER' ? 403 : 204);
  },
);
test('TC-007/008 reject duplicate email and phone independently', async () => {
  const account = { ...profile, password, email: 'unique@example.org', phone: '09000003' };
  await api.post('/api/v1/auth/register').send(account).expect(201);
  for (const change of [{ email: 'other@example.org' }, { phone: '09000004' }]) {
    const response = await api.post('/api/v1/auth/register').send({ ...account, ...change }).expect(409);
    expect(response.body.error.code).toBe('EMAIL_OR_PHONE_EXISTS');
  }
});
test('TC-015/016 reject unknown, wrong and blank credentials', async () => {
  const email = 'invalid-login@example.org';
  await api.post('/api/v1/auth/register').send({ ...profile, email, phone: '09000005', password }).expect(201);
  for (const input of [{ email, password: 'wrong' }, { email: 'unknown@example.org', password }, { email, password: '' }, {}]) {
    const response = await api.post('/api/v1/auth/login').send(input).expect(401);
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
  }
});
test('TC-017 rejects missing, malformed and expired tokens', async () => {
  const expired = jwt.sign({ role: 'PLAYER' }, secret, { subject: '1', issuer: 'courtconnect', expiresIn: -1 });
  for (const header of ['', 'Bearer invalid', 'Bearer ' + expired]) {
    await api.get('/api/v1/auth/me').set('Authorization', header).expect(401);
  }
});
