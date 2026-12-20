import pg from 'pg';

export function createPool(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) {
    throw new Error('Set DATABASE_URL before starting the API.');
  }

  const pool = new pg.Pool({ connectionString, connectionTimeoutMillis: 3000 });
  pool.on('error', (error) => {
    console.error('Idle PostgreSQL connection failed:', error.message);
  });
  return pool;
}
