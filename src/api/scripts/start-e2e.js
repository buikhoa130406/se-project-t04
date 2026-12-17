import { performance } from 'node:perf_hooks';
import { startApi } from '../src/api-server.js';
import { resolveDatabaseUrl } from './db-migrate.js';

if (process.env.NODE_ENV === 'production') {
  throw new Error('The E2E API launcher is for local testing only.');
}

const connectionString = resolveDatabaseUrl(true);
let databaseUrl;
try {
  databaseUrl = new URL(connectionString);
} catch {
  throw new Error('TEST_DATABASE_URL must be a PostgreSQL connection URL.');
}
if (!['postgres:', 'postgresql:'].includes(databaseUrl.protocol) ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(databaseUrl.hostname) ||
    !/^\/[a-z0-9_]+_test$/i.test(databaseUrl.pathname) ||
    databaseUrl.search || databaseUrl.hash) {
  throw new Error('TEST_DATABASE_URL must name a dedicated local database ending in _test.');
}

const value = process.env.TEST_NOW?.trim() ?? '';
const epoch = Date.parse(value);
if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) ||
    !Number.isFinite(epoch) || !value.startsWith(new Date(epoch + offsetMs(value)).toISOString().slice(0, 10))) {
  throw new Error('TEST_NOW must be a real ISO timestamp with an explicit UTC offset.');
}

function offsetMs(instant) {
  if (instant.endsWith('Z')) return 0;
  const suffix = instant.slice(-6);
  const minutes = Number(suffix.slice(1, 3)) * 60 + Number(suffix.slice(4, 6));
  return (suffix[0] === '+' ? minutes : -minutes) * 60_000;
}

const startedAt = performance.now();
const clock = () => new Date(epoch + performance.now() - startedAt);
console.log(`Test clock starts at ${new Date(epoch).toISOString()}`);
startApi({ connectionString, clock, host: '127.0.0.1' });
