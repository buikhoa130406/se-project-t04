'use strict';

const { Client } = require('pg');
const { runMigrations, resolveDatabaseUrl } = require('./db-migrate');
const { runSeed } = require('./db-seed');

function parseSeedArg(argv) {
  const arg = argv.find((a) => a.startsWith('--seed='));
  return arg ? arg.split('=')[1] : 'test';
}

function assertSafeResetTarget(connectionString, force) {
  if (force) return;
  let dbName = '';
  try {
    const parsed = new URL(connectionString);
    dbName = parsed.pathname.replace(/^\//, '');
  } catch {
    dbName = connectionString;
  }
  if (!/test/i.test(dbName)) {
    throw new Error(
      `Refusing to reset database "${dbName}" because its name does not contain "test". Pass --force to override.`
    );
  }
}

async function resetDatabase({ useTest = true, seedName = 'test', force = false, logger = console } = {}) {
  const connectionString = resolveDatabaseUrl(useTest);
  assertSafeResetTarget(connectionString, force);

  const client = new Client({ connectionString });
  await client.connect();
  try {
    const verRes = await client.query('SHOW server_version');
    logger.log(`[db:reset] Resetting schema on PostgreSQL ${verRes.rows[0].server_version}`);
    await client.query('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
  } finally {
    await client.end();
  }

  const migrationResult = await runMigrations({ useTest, logger });
  const seedResult = await runSeed({ seedName, useTest, logger });
  logger.log('[db:reset] Reset, migrate, and seed completed cleanly.');
  return { migrationResult, seedResult };
}

if (require.main === module) {
  const useTest = process.argv.includes('--test') || !process.argv.includes('--default');
  const force = process.argv.includes('--force');
  const seedName = parseSeedArg(process.argv);

  resetDatabase({ useTest, seedName, force })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[db:reset] ERROR:', err.message);
      process.exit(1);
    });
}

module.exports = { resetDatabase };
