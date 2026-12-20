import { Router } from 'express';
import { createAuthRepository } from './auth.repository.js';
import { createAuthService } from './auth.service.js';
import { createAuthenticate } from './auth.middleware.js';

export function createAuth({ database, secret = process.env.JWT_SECRET }) {
  const service = createAuthService(createAuthRepository(database), secret);
  const authenticate = createAuthenticate(service);
  const router = Router();
  router.post('/auth/register', async (request, response) => {
    response.status(201).json({ user: await service.register(request.body) });
  });
  router.post('/auth/login', async (request, response) => {
    response.set('Cache-Control', 'no-store').json(await service.login(request.body));
  });
  router.get('/auth/me', authenticate, (request, response) => {
    response.set('Cache-Control', 'no-store').json(request.user);
  });
  return { router, authenticate };
}
