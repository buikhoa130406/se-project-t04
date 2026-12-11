'use strict';

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const { resolveDatabaseUrl } = require('./db-migrate');

const SEEDS_DIR = path.resolve(__dirname, '../db/seeds');

function parseSeedArg(argv) {
  const arg = argv.find((a) => a.startsWith('--seed='));
  return arg ? arg.split('=')[1] : 'demo';
}

async function runSeed({ seedName = 'demo', useTest = false, logger = console } = {}) {
  const allowed = new Set(['demo', 'test']);
  if (!allowed.has(seedName)) {
    throw new Error(`Unsupported seed "${seedName}". Use --seed=demo or --seed=test.`);
  }

  const seedPath = path.join(SEEDS_DIR, `${seedName}.sql`);
  if (!fs.existsSync(seedPath)) {
    throw new Error(`Seed file not found: ${seedPath}`);
  }

  const connectionString = resolveDatabaseUrl(useTest);
  const client = new Client({ connectionString });
  await client.connect();

  try {
    const sql = fs.readFileSync(seedPath, 'utf8');
    await client.query(sql);

    const summaryRes = await client.query(`
      SELECT
        (SELECT count(*)::int FROM app_user)       AS users,
        (SELECT count(*)::int FROM facility)       AS facilities,
        (SELECT count(*)::int FROM court)          AS courts,
        (SELECT count(*)::int FROM court_price)    AS court_prices,
        (SELECT count(*)::int FROM booking)        AS bookings,
        (SELECT count(*)::int FROM schedule_entry) AS schedule_entries,
        (SELECT count(*)::int FROM notification)   AS notifications
    `);
    const counts = summaryRes.rows[0];
    logger.log(`[db:seed] Seeded "${seedName}" successfully:`, JSON.stringify(counts));
    return { seedName, counts };
  } finally {
    await client.end();
  }
}

if (require.main === module) {
  const useTest = process.argv.includes('--test');
  const seedName = parseSeedArg(process.argv);
  runSeed({ seedName, useTest })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[db:seed] ERROR:', err.message);
      process.exit(1);
    });
}

module.exports = { runSeed, SEEDS_DIR };
