import { ApiRequestError, apiRequest } from '../../lib/api-client.js';
import {
  clearAuthSession,
  getAccessToken,
  sanitizePublicUser,
  setAuthSession,
  updateStoredUser,
} from './auth-session.js';

export const ALLOWED_ROLES = ['PLAYER', 'FACILITY_OWNER'];
export const MIN_PASSWORD_LENGTH = 8;
export const MIN_PHONE_LENGTH = 8;
export const MOCK_MODE_STORAGE_KEY = 'courtconnect.authMode';

const INITIAL_SAMPLE_USERS = [
  {
    id: '1',
    name: 'Owner One',
    email: 'owner1@test.courtconnect.local',
    phone: '0900000002',
    password: 'TestPass123!',
    role: 'FACILITY_OWNER',
  },
  {
    id: '3',
    name: 'Player One',
    email: 'player1@test.courtconnect.local',
    phone: '0900000001',
    password: 'TestPass123!',
    role: 'PLAYER',
  },
];

let sampleUsers = INITIAL_SAMPLE_USERS.map((item) => ({ ...item }));
let nextSampleId = 100;

export function resetSampleAuthStore() {
  sampleUsers = INITIAL_SAMPLE_USERS.map((item) => ({ ...item }));
  nextSampleId = 100;
}

export function isMockAuthEnabled() {
  try {
    if (import.meta?.env?.VITE_AUTH_MODE === 'mock') return true;
  } catch {
    // Ignore when import.meta.env is absent in Node unit tests.
  }
  try {
    return globalThis.localStorage?.getItem(MOCK_MODE_STORAGE_KEY) === 'mock';
  } catch {
    return false;
  }
}

export function setMockAuthEnabled(enabled) {
  try {
    if (enabled) {
      globalThis.localStorage?.setItem(MOCK_MODE_STORAGE_KEY, 'mock');
    } else {
      globalThis.localStorage?.removeItem(MOCK_MODE_STORAGE_KEY);
    }
  } catch {
    // Storage unavailable.
  }
}

export function validateRegisterInput({ name, email, phone, password, role }) {
  const errors = {};
  if (!String(name ?? '').trim()) errors.name = 'Vui lòng nhập họ tên.';
  if (!String(email ?? '').trim()) errors.email = 'Vui lòng nhập email.';
  const rawPhone = String(phone ?? '').trim();
  if (!rawPhone) {
    errors.phone = 'Vui lòng nhập số điện thoại.';
  } else if (rawPhone.length < MIN_PHONE_LENGTH) {
    errors.phone = `Số điện thoại phải có ít nhất ${MIN_PHONE_LENGTH} ký tự.`;
  }
  const rawPassword = String(password ?? '');
  if (!rawPassword.trim()) {
    errors.password = 'Vui lòng nhập mật khẩu.';
  } else if (rawPassword.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Mật khẩu phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`;
  }
  if (!ALLOWED_ROLES.includes(role)) {
    errors.role = 'Vai trò phải là Người chơi (PLAYER) hoặc Chủ sân (FACILITY_OWNER).';
  }
  return errors;
}

export function validateLoginInput({ email, password }) {
  const errors = {};
  if (!String(email ?? '').trim()) errors.email = 'Vui lòng nhập email.';
  if (!String(password ?? '').trim()) errors.password = 'Vui lòng nhập mật khẩu.';
  return errors;
}

export function describeAuthError(error, fallback = 'Không thể xác thực. Vui lòng thử lại.') {
  switch (error?.code) {
    case 'INVALID_CREDENTIALS':
      return 'Email hoặc mật khẩu không đúng.';
    case 'EMAIL_OR_PHONE_EXISTS':
      return 'Email hoặc số điện thoại này đã được đăng ký.';
    case 'VALIDATION_ERROR':
      return error.message || 'Thông tin nhập chưa hợp lệ.';
    case 'UNAUTHORIZED':
      return 'Phiên đăng nhập đã hết hạn hoặc chưa đăng nhập.';
    default:
      return error?.message || fallback;
  }
}

function mockRegister(payload) {
  const errors = validateRegisterInput(payload);
  if (Object.keys(errors).length > 0) {
    const firstMsg = Object.values(errors)[0];
    throw new ApiRequestError(400, { code: 'VALIDATION_ERROR', message: firstMsg });
  }
  const email = String(payload.email).trim();
  const phone = String(payload.phone).trim();
  if (sampleUsers.some((item) => item.email === email || item.phone === phone)) {
    throw new ApiRequestError(409, {
      code: 'EMAIL_OR_PHONE_EXISTS',
      message: 'Email hoặc số điện thoại đã tồn tại.',
    });
  }
  const created = {
    id: String(nextSampleId++),
    name: String(payload.name).trim(),
    email,
    phone,
    password: String(payload.password),
    role: payload.role,
  };
  sampleUsers.push(created);
  return { user: sanitizePublicUser(created) };
}

function mockLogin(payload) {
  const errors = validateLoginInput(payload);
  if (Object.keys(errors).length > 0) {
    throw new ApiRequestError(400, {
      code: 'VALIDATION_ERROR',
      message: Object.values(errors)[0],
    });
  }
  const email = String(payload.email).trim();
  const password = String(payload.password);
  const found = sampleUsers.find((item) => item.email === email && item.password === password);
  if (!found) {
    throw new ApiRequestError(401, {
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid email or password.',
    });
  }
  return {
    accessToken: `sample-jwt.${found.id}.${found.role}`,
    user: sanitizePublicUser(found),
  };
}

function mockMe(token) {
  if (!token || !String(token).startsWith('sample-jwt.')) {
    throw new ApiRequestError(401, { code: 'UNAUTHORIZED', message: 'Unauthorized.' });
  }
  const [, id] = String(token).split('.');
  const found = sampleUsers.find((item) => item.id === id);
  if (!found) {
    throw new ApiRequestError(401, { code: 'UNAUTHORIZED', message: 'Unauthorized.' });
  }
  return sanitizePublicUser(found);
}

export async function registerAccount(payload, options = {}) {
  const useMock = options.mock ?? isMockAuthEnabled();
  if (useMock) return mockRegister(payload);

  const data = await apiRequest('/auth/register', {
    ...options,
    method: 'POST',
    body: {
      name: String(payload.name ?? '').trim(),
      email: String(payload.email ?? '').trim(),
      phone: String(payload.phone ?? '').trim(),
      password: String(payload.password ?? ''),
      role: payload.role,
    },
  });
  return { user: sanitizePublicUser(data?.user) };
}

export async function loginAccount(payload, options = {}) {
  const useMock = options.mock ?? isMockAuthEnabled();
  const data = useMock
    ? mockLogin(payload)
    : await apiRequest('/auth/login', {
        ...options,
        method: 'POST',
        body: {
          email: String(payload.email ?? '').trim(),
          password: String(payload.password ?? ''),
        },
      });

  const user = sanitizePublicUser(data?.user);
  setAuthSession({ accessToken: data?.accessToken, user });
  return { accessToken: data?.accessToken, user };
}

export async function fetchCurrentUser(options = {}) {
  const token = options.token ?? getAccessToken();
  if (!token) {
    throw new ApiRequestError(401, { code: 'UNAUTHORIZED', message: 'Not signed in.' });
  }
  const useMock = options.mock ?? (isMockAuthEnabled() || String(token).startsWith('sample-jwt.'));
  try {
    const data = useMock
      ? mockMe(token)
      : await apiRequest('/auth/me', {
          ...options,
          token,
        });
    const user = sanitizePublicUser(data);
    updateStoredUser(user);
    return user;
  } catch (error) {
    if (error?.status === 401 || error?.code === 'UNAUTHORIZED') {
      clearAuthSession();
    }
    throw error;
  }
}

export function logoutAccount() {
  clearAuthSession();
}
