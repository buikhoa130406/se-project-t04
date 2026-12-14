import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Client } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const MIGRATIONS_DIR = path.resolve(__dirname, '../db/migrations');

/**
 * Resolves the PostgreSQL connection string.
 * In test mode (useTest = true), TEST_DATABASE_URL is strictly required and NEVER
 * falls back to DATABASE_URL to prevent accidental writes or resets on dev/demo DBs.
 */
export function resolveDatabaseUrl(useTest) {
  if (useTest) {
    const testUrl = process.env.TEST_DATABASE_URL?.trim();
    if (!testUrl) {
      throw new Error(
        'Missing TEST_DATABASE_URL environment variable. Refusing to fall back to DATABASE_URL in test mode.'
      );
    }
    const defaultUrl = process.env.DATABASE_URL?.trim();
    if (defaultUrl && testUrl === defaultUrl) {
      throw new Error(
        'TEST_DATABASE_URL must point to a dedicated test database and must not equal DATABASE_URL.'
      );
    }
    return testUrl;
  }

  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error('Missing DATABASE_URL environment variable.');
  }
  return url;
}

export async function runMigrations({ useTest = false, logger = console } = {}) {
  const connectionString = resolveDatabaseUrl(useTest);
  const client = new Client({ connectionString });
  await client.connect();

  try {
    const verRes = await client.query('SHOW server_version');
    const serverVersion = verRes.rows[0].server_version;
    logger.log(`[db:migrate] Connected to PostgreSQL ${serverVersion} (${useTest ? 'TEST' : 'DEFAULT'})`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename   text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      );
    `);

    const appliedRes = await client.query('SELECT filename FROM schema_migrations ORDER BY filename');
    const applied = new Set(appliedRes.rows.map((r) => r.filename));

    const files = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    const newlyApplied = [];
    for (const file of files) {
      if (applied.has(file)) {
        logger.log(`[db:migrate] Skipping already applied: ${file}`);
        continue;
      }

      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
        await client.query('COMMIT');
        newlyApplied.push(file);
        logger.log(`[db:migrate] Applied: ${file}`);
      } catch (err) {
        await client.query('ROLLBACK');
        throw new Error(`Migration failed on ${file}: ${err.message}`);
      }
    }

    const extRes = await client.query(
      "SELECT extname, extversion FROM pg_extension WHERE extname = 'btree_gist'"
    );
    if (extRes.rowCount === 0) {
      throw new Error('Required extension btree_gist is not installed after migrations.');
    }

    logger.log(
      `[db:migrate] Done. Applied ${newlyApplied.length} new migration(s). btree_gist v${extRes.rows[0].extversion} active.`
    );
    return { serverVersion, newlyApplied, totalMigrations: files.length };
  } finally {
    await client.end();
  }
}

const isMain = Boolean(process.argv[1]) && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const useTest = process.argv.includes('--test');
  runMigrations({ useTest })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[db:migrate] ERROR:', err.message);
      process.exit(1);
    });
}
