import { createApp } from './app.js';
import { createPool } from './db/pool.js';
import { createAuth } from './modules/auth/auth.routes.js';

import { createDiscoveryRouter } from './modules/discovery/discovery.routes.js';

const database = createPool();
const port = Number(process.env.API_PORT ?? 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('API_PORT must be an integer between 1 and 65535.');
}

const auth = createAuth({ database });
const app = createApp({ database, routers: [auth.router, createDiscoveryRouter({ database })] });
const server = app.listen(port, () => {
  console.log(`CourtConnect API listening on port ${port}`);
});

server.on('error', async (error) => {
  console.error(error.message);
  await database.end();
  process.exitCode = 1;
});

function shutdown() {
  server.close(async () => {
    await database.end();
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
