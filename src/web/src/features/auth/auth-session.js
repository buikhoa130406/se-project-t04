export const ACCESS_TOKEN_STORAGE_KEY = 'courtconnect.accessToken';
export const USER_STORAGE_KEY = 'courtconnect.authUser';
export const AUTH_CHANGE_EVENT = 'courtconnect:auth-changed';

const memoryStorage = new Map();

function readStorage(key) {
  try {
    if (globalThis.localStorage) return globalThis.localStorage.getItem(key);
  } catch {
    // Fallback to memory when storage is blocked.
  }
  return memoryStorage.get(key) ?? null;
}

function writeStorage(key, value) {
  try {
    if (globalThis.localStorage) {
      globalThis.localStorage.setItem(key, value);
      return;
    }
  } catch {
    // Fallback to memory when storage is blocked.
  }
  memoryStorage.set(key, value);
}

function removeStorage(key) {
  try {
    if (globalThis.localStorage) {
      globalThis.localStorage.removeItem(key);
      return;
    }
  } catch {
    // Fallback to memory when storage is blocked.
  }
  memoryStorage.delete(key);
}

function emitAuthChange() {
  if (typeof globalThis.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    globalThis.dispatchEvent(new CustomEvent(AUTH_CHANGE_EVENT));
  }
}

export function sanitizePublicUser(user) {
  if (!user || typeof user !== 'object') return null;
  return {
    id: String(user.id ?? ''),
    name: String(user.name ?? ''),
    email: String(user.email ?? ''),
    phone: String(user.phone ?? ''),
    role: user.role === 'FACILITY_OWNER' ? 'FACILITY_OWNER' : 'PLAYER',
  };
}

export function getAccessToken() {
  return readStorage(ACCESS_TOKEN_STORAGE_KEY) || null;
}

export function getCurrentUser() {
  const raw = readStorage(USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    return sanitizePublicUser(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function isSignedIn() {
  return Boolean(getAccessToken());
}

export function getUserRole() {
  return getCurrentUser()?.role ?? null;
}

export function setAuthSession({ accessToken, user }) {
  if (!accessToken) {
    throw new TypeError('accessToken is required to store auth session.');
  }
  writeStorage(ACCESS_TOKEN_STORAGE_KEY, String(accessToken));
  if (user) {
    writeStorage(USER_STORAGE_KEY, JSON.stringify(sanitizePublicUser(user)));
  } else {
    removeStorage(USER_STORAGE_KEY);
  }
  emitAuthChange();
}

export function updateStoredUser(user) {
  if (!user) {
    removeStorage(USER_STORAGE_KEY);
  } else {
    writeStorage(USER_STORAGE_KEY, JSON.stringify(sanitizePublicUser(user)));
  }
  emitAuthChange();
}

export function clearAuthSession() {
  removeStorage(ACCESS_TOKEN_STORAGE_KEY);
  removeStorage(USER_STORAGE_KEY);
  emitAuthChange();
}

export function clearLegacyMockAuthSession() {
  const legacyMode = readStorage('courtconnect.authMode');
  removeStorage('courtconnect.authMode');
  if (legacyMode === 'mock' && getAccessToken()?.startsWith('sample-jwt.')) {
    clearAuthSession();
  }
}

export function subscribeAuthChange(listener) {
  if (typeof globalThis.addEventListener !== 'function') {
    return () => {};
  }
  const onStorage = (event) => {
    if (!event.key || event.key === ACCESS_TOKEN_STORAGE_KEY || event.key === USER_STORAGE_KEY) {
      listener();
    }
  };
  globalThis.addEventListener(AUTH_CHANGE_EVENT, listener);
  globalThis.addEventListener('storage', onStorage);
  return () => {
    globalThis.removeEventListener(AUTH_CHANGE_EVENT, listener);
    globalThis.removeEventListener('storage', onStorage);
  };
}
