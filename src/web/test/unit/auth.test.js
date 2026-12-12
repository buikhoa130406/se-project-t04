import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import {
  describeAuthError,
  fetchCurrentUser,
  loginAccount,
  logoutAccount,
  registerAccount,
  resetSampleAuthStore,
  validateLoginInput,
  validateRegisterInput,
} from '../../src/features/auth/auth-api.js';
import {
  ACCESS_TOKEN_STORAGE_KEY,
  clearAuthSession,
  getAccessToken,
  getCurrentUser,
  getUserRole,
  isSignedIn,
} from '../../src/features/auth/auth-session.js';

function installMemoryStorage() {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  };
  return store;
}

describe('PA5-03 Auth UI validation, session, and API-AUTH client (TC-001..TC-022)', () => {
  beforeEach(() => {
    installMemoryStorage();
    clearAuthSession();
    resetSampleAuthStore();
  });

  test('TC-003..TC-006, TC-009: validates 7/8 char boundaries, blank fields, and allowed roles', () => {
    assert.deepEqual(
      validateRegisterInput({
        name: 'New Player',
        email: 'newplayer1@test.courtconnect.local',
        phone: '12345678',
        password: 'abcdefgh',
        role: 'PLAYER',
      }),
      {},
    );

    const invalid = validateRegisterInput({
      name: '   ',
      email: '',
      phone: '1234567',
      password: '1234567',
      role: 'ADMIN',
    });
    assert.ok(invalid.name);
    assert.ok(invalid.email);
    assert.ok(invalid.phone);
    assert.ok(invalid.password);
    assert.ok(invalid.role);

    assert.ok(validateLoginInput({ email: '', password: '' }).email);
    assert.ok(validateLoginInput({ email: 'a@b.c', password: '   ' }).password);
  });

  test('TC-001, TC-002, TC-007, TC-008, TC-020, TC-022: sample registration and login for both roles never store or return passwords', async () => {
    const regPlayer = await registerAccount(
      {
        name: 'New Player One',
        email: 'newplayer1@test.courtconnect.local',
        phone: '0900000011',
        password: 'Password8',
        role: 'PLAYER',
      },
      { mock: true },
    );
    assert.equal(regPlayer.user.role, 'PLAYER');
    assert.equal('password' in regPlayer.user, false);
    assert.equal('passwordHash' in regPlayer.user, false);
    assert.equal(isSignedIn(), false);

    // Duplicate email or phone -> 409 EMAIL_OR_PHONE_EXISTS
    await assert.rejects(
      registerAccount(
        {
          name: 'Dup',
          email: 'newplayer1@test.courtconnect.local',
          phone: '0999999999',
          password: 'Password8',
          role: 'PLAYER',
        },
        { mock: true },
      ),
      (err) => err.status === 409 && err.code === 'EMAIL_OR_PHONE_EXISTS',
    );

    await assert.rejects(
      registerAccount(
        {
          name: 'Dup Phone',
          email: 'other@test.courtconnect.local',
          phone: '0900000011',
          password: 'Password8',
          role: 'FACILITY_OWNER',
        },
        { mock: true },
      ),
      (err) => err.status === 409 && err.code === 'EMAIL_OR_PHONE_EXISTS',
    );

    // Newly registered player can sign in (TC-020)
    const loginPlayer = await loginAccount(
      { email: 'newplayer1@test.courtconnect.local', password: 'Password8' },
      { mock: true },
    );
    assert.equal(loginPlayer.user.role, 'PLAYER');
    assert.equal(getAccessToken(), loginPlayer.accessToken);
    assert.equal(globalThis.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY), loginPlayer.accessToken);
    assert.equal(getUserRole(), 'PLAYER');

    logoutAccount();
    assert.equal(isSignedIn(), false);
    assert.equal(getCurrentUser(), null);

    // Sample owner sign in (TC-013)
    const loginOwner = await loginAccount(
      { email: 'owner1@test.courtconnect.local', password: 'TestPass123!' },
      { mock: true },
    );
    assert.equal(loginOwner.user.role, 'FACILITY_OWNER');
    assert.equal(getUserRole(), 'FACILITY_OWNER');
  });

  test('TC-014, TC-015, TC-017: failed login stays signed out; real fetch calls /api/v1/auth/* and 401 clears session', async () => {
    await assert.rejects(
      loginAccount(
        { email: 'player1@test.courtconnect.local', password: 'WrongPassword!' },
        { mock: true },
      ),
      (err) => err.status === 401 && err.code === 'INVALID_CREDENTIALS',
    );
    assert.equal(isSignedIn(), false);

    const calls = [];
    globalThis.fetch = async (url, init) => {
      calls.push({ url, method: init.method, body: init.body });
      if (url === '/api/v1/auth/login') {
        return new Response(
          JSON.stringify({
            accessToken: 'real-jwt-token',
            user: {
              id: 3,
              name: 'Player One',
              email: 'player1@test.courtconnect.local',
              phone: '0900000001',
              role: 'PLAYER',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(
        JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'Expired' } }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      );
    };

    const res = await loginAccount(
      { email: 'player1@test.courtconnect.local', password: 'TestPass123!' },
      { mock: false },
    );
    assert.equal(res.accessToken, 'real-jwt-token');
    assert.equal(res.user.id, '3');
    assert.equal(calls[0].url, '/api/v1/auth/login');

    await assert.rejects(fetchCurrentUser({ mock: false }), (err) => err.status === 401);
    assert.equal(isSignedIn(), false);
    assert.match(describeAuthError({ code: 'INVALID_CREDENTIALS' }), /Email hoặc mật khẩu/);
    assert.match(describeAuthError({ code: 'EMAIL_OR_PHONE_EXISTS' }), /đã được đăng ký/);
  });
});
