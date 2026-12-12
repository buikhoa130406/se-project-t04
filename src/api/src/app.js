import express from 'express';
import { ApiError, errorHandler } from './http/api-error.js';

export function createApp({ database, routers = [] }) {
  const app = express();
  const api = express.Router();

  app.disable('x-powered-by');
  app.use(express.json());

  api.get('/health', async (_request, response) => {
    try {
      await database.query('SELECT 1');
    } catch {
      throw new ApiError(503, 'DATABASE_UNAVAILABLE', 'PostgreSQL is currently unavailable.');
    }

    response.json({ status: 'ok', database: 'ready' });
  });

  for (const router of routers) {
    api.use(router);
  }

  app.use('/api/v1', api);
  app.use((_request, _response, next) => {
    next(new ApiError(404, 'NOT_FOUND', 'The requested endpoint does not exist.'));
  });
  app.use(errorHandler);
  return app;
}
