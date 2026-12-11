import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import pg from 'pg';

export async function openOwnerFixture() {
  const connectionString = process.env.TEST_DATABASE_URL;
  if (!connectionString) {
    throw new Error('Set TEST_DATABASE_URL to an isolated PostgreSQL test database.');
  }

  const schema = `pa5_owner_${randomUUID().replaceAll('-', '')}`;
  const admin = new pg.Pool({ connectionString });
  const database = new pg.Pool({ connectionString, options: `-c search_path=${schema},public` });
  let schemaCreated = false;

  try {
    await admin.query(`CREATE SCHEMA ${schema}`);
    schemaCreated = true;
    const schemaSql = await readFile(new URL('../../../../docs/design/data/schema.sql', import.meta.url), 'utf8');
    const idempotencySql = await readFile(new URL('../../../../docs/design/data/api-request-result.sql', import.meta.url), 'utf8');
    await database.query(schemaSql);
    await database.query(idempotencySql);
    const { rows } = await database.query(`
      INSERT INTO app_user (name, email, phone, password_hash, role) VALUES
        ('Owner A', 'owner-a@example.test', '0900000001', 'fixture', 'FACILITY_OWNER'),
        ('Owner B', 'owner-b@example.test', '0900000002', 'fixture', 'FACILITY_OWNER'),
        ('Player A', 'player-a@example.test', '0900000003', 'fixture', 'PLAYER')
      RETURNING id::text, role
    `);
    await database.query("INSERT INTO sport (name) VALUES ('Badminton')");
    await database.query("INSERT INTO amenity (name) VALUES ('Water')");
    return {
      database,
      identities: { first: rows[0], second: rows[1], player: rows[2] },
      async close() {
        await database.end();
        try {
          await admin.query(`DROP SCHEMA ${schema} CASCADE`);
        } finally {
          await admin.end();
        }
      },
    };
  } catch (error) {
    await database.end();
    try {
      if (schemaCreated) await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    } finally {
      await admin.end();
    }
    throw error;
  }
}

// Inject identities only into the isolated HTTP test app. The runtime uses #65 middleware.
export function fixtureAuthentication(identities) {
  return (request, _response, next) => {
    const value = request.get('Authorization')?.replace(/^Bearer /, '');
    request.user = Object.hasOwn(identities, value) ? identities[value] : undefined;
    next();
  };
}
