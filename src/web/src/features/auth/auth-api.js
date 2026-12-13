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
export const MAX_PASSWORD_BYTES = 72;
export const MIN_PHONE_LENGTH = 8;
export const MOCK_MODE_STORAGE_KEY = 'courtconnect.authMode';

const EMAIL_FORMAT_PATTERN = /^[^\s@]+@[^\s@]+$/;
const utf8Encoder = new TextEncoder();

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

export function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function utf8ByteLength(value) {
  return utf8Encoder.encode(String(value ?? '')).length;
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
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  const normalizedEmail = normalizeEmail(email);
  const trimmedPhone = typeof phone === 'string' ? phone.trim() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (!trimmedName || trimmedName.includes('\0')) {
    errors.name = 'Vui lòng nhập họ tên hợp lệ.';
  }
  if (!normalizedEmail) {
    errors.email = 'Vui lòng nhập email.';
  } else if (!EMAIL_FORMAT_PATTERN.test(normalizedEmail) || normalizedEmail.includes('\0')) {
    errors.email = 'Địa chỉ email không đúng định dạng.';
  }
  if (!trimmedPhone || trimmedPhone.includes('\0')) {
    errors.phone = 'Vui lòng nhập số điện thoại.';
  } else if ([...trimmedPhone].length < MIN_PHONE_LENGTH) {
    errors.phone = `Số điện thoại phải có ít nhất ${MIN_PHONE_LENGTH} ký tự.`;
  }
  if (!rawPassword.trim()) {
    errors.password = 'Vui lòng nhập mật khẩu.';
  } else if ([...rawPassword].length < MIN_PASSWORD_LENGTH) {
    errors.password = `Mật khẩu phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`;
  } else if (utf8ByteLength(rawPassword) > MAX_PASSWORD_BYTES) {
    errors.password = `Mật khẩu không được vượt quá ${MAX_PASSWORD_BYTES} byte UTF-8.`;
  }
  if (!ALLOWED_ROLES.includes(role)) {
    errors.role = 'Vai trò phải là Người chơi (PLAYER) hoặc Chủ sân (FACILITY_OWNER).';
  }
  return errors;
}

export function validateLoginInput({ email, password }) {
  const errors = {};
  if (!normalizeEmail(email)) errors.email = 'Vui lòng nhập email.';
  if (typeof password !== 'string' || !password.trim()) {
    errors.password = 'Vui lòng nhập mật khẩu.';
  }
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
  const name = String(payload.name).trim();
  const email = normalizeEmail(payload.email);
  const phone = String(payload.phone).trim();
  if (sampleUsers.some((item) => item.email.toLowerCase() === email || item.phone === phone)) {
    throw new ApiRequestError(409, {
      code: 'EMAIL_OR_PHONE_EXISTS',
      message: 'Email hoặc số điện thoại đã tồn tại.',
    });
  }
  const created = {
    id: String(nextSampleId++),
    name,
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
  const email = normalizeEmail(payload.email);
  const password = String(payload.password);
  if (email.includes('\0') || utf8ByteLength(password) > MAX_PASSWORD_BYTES) {
    throw new ApiRequestError(401, {
      code: 'INVALID_CREDENTIALS',
      message: 'Email hoặc mật khẩu không đúng.',
    });
  }
  const found = sampleUsers.find(
    (item) => item.email.toLowerCase() === email && item.password === password,
  );
  if (!found) {
    throw new ApiRequestError(401, {
      code: 'INVALID_CREDENTIALS',
      message: 'Email hoặc mật khẩu không đúng.',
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
      name: typeof payload?.name === 'string' ? payload.name.trim() : '',
      email: normalizeEmail(payload?.email),
      phone: typeof payload?.phone === 'string' ? payload.phone.trim() : '',
      password: typeof payload?.password === 'string' ? payload.password : '',
      role: payload?.role,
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
          email: normalizeEmail(payload?.email),
          password: typeof payload?.password === 'string' ? payload.password : '',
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
