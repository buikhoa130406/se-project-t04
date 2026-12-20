import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import {
  describeAuthError,
  fetchCurrentUser,
  loginAccount,
  logoutAccount,
  MAX_PASSWORD_BYTES,
  normalizeEmail,
  registerAccount,
  resetSampleAuthStore,
  utf8ByteLength,
  validateLoginInput,
  validateRegisterInput,
} from '../../src/features/auth/auth-api.js';
import {
  ACCESS_TOKEN_STORAGE_KEY,
  clearAuthSession,
  clearLegacyMockAuthSession,
  getAccessToken,
  getCurrentUser,
  getUserRole,
  isSignedIn,
  setAuthSession,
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

describe('PA5-03 Auth UI validation, session, and API-AUTH client (TC-001..TC-022 & #88 parity)', () => {
  beforeEach(() => {
    installMemoryStorage();
    clearAuthSession();
    resetSampleAuthStore();
  });

  test('TC-003..TC-006, TC-009: validates 7/8 char boundaries, email format, 72-byte UTF-8 bcrypt limit, and roles', () => {
    assert.equal(MAX_PASSWORD_BYTES, 72);
    assert.equal(normalizeEmail('  Player1@Test.CourtConnect.Local '), 'player1@test.courtconnect.local');

    assert.deepEqual(
      validateRegisterInput({
        name: 'New Player',
        email: 'NewPlayer1@Test.CourtConnect.Local',
        phone: '12345678',
        password: 'a'.repeat(72),
        role: 'PLAYER',
      }),
      {},
    );

    // 36 Vietnamese 'đ' characters = 36 code points (>= 8) and exactly 72 UTF-8 bytes (allowed)
    const unicode72Bytes = 'đ'.repeat(36);
    assert.equal([...unicode72Bytes].length, 36);
    assert.equal(utf8ByteLength(unicode72Bytes), 72);
    assert.deepEqual(
      validateRegisterInput({
        name: 'Unicode Boundary',
        email: 'u72@test.courtconnect.local',
        phone: '0900000011',
        password: unicode72Bytes,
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

    // Invalid email formats & null bytes
    for (const badEmail of ['plainaddress', 'missingdomain@', '@missinglocal.com', 'has space@a.com', 'a\0b@c.com']) {
      const res = validateRegisterInput({
        name: 'User',
        email: badEmail,
        phone: '0900000011',
        password: 'Password8',
        role: 'PLAYER',
      });
      assert.ok(res.email, `Expected email error for ${JSON.stringify(badEmail)}`);
    }

    // Passwords exceeding 72 UTF-8 bytes (ASCII 73 bytes, 37 'đ' = 74 bytes, 19 '🔥' = 76 bytes)
    for (const over72Password of ['a'.repeat(73), 'đ'.repeat(37), '🔥'.repeat(19)]) {
      assert.ok(utf8ByteLength(over72Password) > 72);
      const res = validateRegisterInput({
        name: 'User',
        email: 'valid@test.courtconnect.local',
        phone: '0900000011',
        password: over72Password,
        role: 'PLAYER',
      });
      assert.ok(res.password, 'Expected 72-byte limit error for multi-byte password');
    }

    assert.ok(validateLoginInput({ email: '', password: '' }).email);
    assert.ok(validateLoginInput({ email: 'a@b.c', password: '   ' }).password);
  });

  test('TC-001, TC-002, TC-007, TC-008, TC-020, TC-022: normalizes email case on register/login, detects case-different duplicates, and never stores passwords', async () => {
    const regPlayer = await registerAccount(
      {
        name: 'New Player One',
        email: '  NewPlayer1@Test.CourtConnect.Local ',
        phone: '0900000011',
        password: 'Password8',
        role: 'PLAYER',
      },
      { mock: true },
    );
    assert.equal(regPlayer.user.email, 'newplayer1@test.courtconnect.local');
    assert.equal(regPlayer.user.role, 'PLAYER');
    assert.equal('password' in regPlayer.user, false);
    assert.equal('passwordHash' in regPlayer.user, false);
    assert.equal(isSignedIn(), false);

    // Duplicate email with different letter case -> 409 EMAIL_OR_PHONE_EXISTS
    await assert.rejects(
      registerAccount(
        {
          name: 'Dup Case',
          email: 'NEWPLAYER1@TEST.COURTCONNECT.LOCAL',
          phone: '0999999999',
          password: 'Password8',
          role: 'PLAYER',
        },
        { mock: true },
      ),
      (err) => err.status === 409 && err.code === 'EMAIL_OR_PHONE_EXISTS',
    );

    // Seeded account duplicate with uppercase email -> 409 EMAIL_OR_PHONE_EXISTS
    await assert.rejects(
      registerAccount(
        {
          name: 'Dup Seeded',
          email: 'PLAYER1@TEST.COURTCONNECT.LOCAL',
          phone: '0988888888',
          password: 'Password8',
          role: 'PLAYER',
        },
        { mock: true },
      ),
      (err) => err.status === 409 && err.code === 'EMAIL_OR_PHONE_EXISTS',
    );

    // Invalid email or >72-byte Unicode password rejected by mockRegister with 400 VALIDATION_ERROR
    await assert.rejects(
      registerAccount(
        {
          name: 'Bad Email',
          email: 'invalid-email',
          phone: '0977777777',
          password: 'Password8',
          role: 'PLAYER',
        },
        { mock: true },
      ),
      (err) => err.status === 400 && err.code === 'VALIDATION_ERROR',
    );
    await assert.rejects(
      registerAccount(
        {
          name: 'Over 72 Bytes',
          email: 'unicode@test.courtconnect.local',
          phone: '0977777777',
          password: 'đ'.repeat(37),
          role: 'PLAYER',
        },
        { mock: true },
      ),
      (err) => err.status === 400 && err.code === 'VALIDATION_ERROR',
    );

    // Newly registered player can sign in regardless of email casing (TC-020)
    const loginPlayer = await loginAccount(
      { email: 'NEWPLAYER1@test.courtconnect.local', password: 'Password8' },
      { mock: true },
    );
    assert.equal(loginPlayer.user.email, 'newplayer1@test.courtconnect.local');
    assert.equal(loginPlayer.user.role, 'PLAYER');
    assert.equal(getAccessToken(), loginPlayer.accessToken);
    assert.equal(globalThis.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY), loginPlayer.accessToken);
    assert.equal(getUserRole(), 'PLAYER');

    logoutAccount();
    assert.equal(isSignedIn(), false);
    assert.equal(getCurrentUser(), null);

    // Sample owner sign in with mixed-case email (TC-013)
    const loginOwner = await loginAccount(
      { email: 'Owner1@Test.CourtConnect.Local', password: 'TestPass123!' },
      { mock: true },
    );
    assert.equal(loginOwner.user.role, 'FACILITY_OWNER');
    assert.equal(getUserRole(), 'FACILITY_OWNER');
  });

  test('TC-014, TC-015, TC-017: failed login (including >72-byte password) returns 401; real fetch sends normalized lowercase email and 401 clears session', async () => {
    await assert.rejects(
      loginAccount(
        { email: 'player1@test.courtconnect.local', password: 'WrongPassword!' },
        { mock: true },
      ),
      (err) => err.status === 401 && err.code === 'INVALID_CREDENTIALS',
    );
    await assert.rejects(
      loginAccount(
        { email: 'player1@test.courtconnect.local', password: '🔥'.repeat(19) },
        { mock: true },
      ),
      (err) => err.status === 401 && err.code === 'INVALID_CREDENTIALS',
    );
    assert.equal(isSignedIn(), false);

    const calls = [];
    globalThis.fetch = async (url, init) => {
      calls.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : null });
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

    globalThis.localStorage.setItem('courtconnect.authMode', 'mock');
    const res = await loginAccount(
      { email: '  PLAYER1@Test.CourtConnect.Local ', password: 'TestPass123!' },
    );
    assert.equal(res.accessToken, 'real-jwt-token');
    assert.equal(res.user.id, '3');
    assert.equal(calls[0].url, '/api/v1/auth/login');
    assert.equal(calls[0].body.email, 'player1@test.courtconnect.local');

    await assert.rejects(fetchCurrentUser(), (err) => err.status === 401);
    assert.equal(isSignedIn(), false);
    assert.match(describeAuthError({ code: 'INVALID_CREDENTIALS' }), /Email hoặc mật khẩu/);
    assert.match(describeAuthError({ code: 'EMAIL_OR_PHONE_EXISTS' }), /đã được đăng ký/);
  });

  test('Removes the legacy auth mode and sample session while preserving a real token', () => {
    globalThis.localStorage.setItem('courtconnect.authMode', 'mock');
    setAuthSession({ accessToken: 'sample-jwt.3.PLAYER', user: { id: 3, role: 'PLAYER' } });
    clearLegacyMockAuthSession();
    assert.equal(globalThis.localStorage.getItem('courtconnect.authMode'), null);
    assert.equal(isSignedIn(), false);
    assert.equal(getCurrentUser(), null);

    globalThis.localStorage.setItem('courtconnect.authMode', 'mock');
    setAuthSession({ accessToken: 'real-jwt-token', user: { id: 3, role: 'PLAYER' } });
    clearLegacyMockAuthSession();
    assert.equal(globalThis.localStorage.getItem('courtconnect.authMode'), null);
    assert.equal(getAccessToken(), 'real-jwt-token');
    assert.equal(getUserRole(), 'PLAYER');
  });
});
