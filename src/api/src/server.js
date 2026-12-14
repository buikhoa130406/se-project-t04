import { createApp } from './app.js';
import { createPool } from './db/pool.js';
import { createAuth } from './modules/auth/auth.routes.js';
import { BookingRepository } from './modules/booking/booking.repository.js';
import { createBookingRouter } from './modules/booking/booking.routes.js';
import { BookingService } from './modules/booking/booking.service.js';
import { ReleaseJob } from './modules/booking/release-job.js';
import { createDiscoveryRouter } from './modules/discovery/discovery.routes.js';
import { NotificationsRepository } from './modules/notifications/notifications.repository.js';
import { createNotificationsRouter } from './modules/notifications/notifications.routes.js';
import { NotificationsService } from './modules/notifications/notifications.service.js';
import { createOwnerRouter } from './modules/owner/owner.routes.js';

const port = Number(process.env.API_PORT ?? 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('API_PORT must be an integer between 1 and 65535.');
}

const database = createPool();
const { router: authRouter, authenticate } = createAuth({ database });
const bookingService = new BookingService({ repository: new BookingRepository(database) });
const notificationsService = new NotificationsService({ repository: new NotificationsRepository(database) });
const releaseJob = new ReleaseJob({ bookingService });

const app = createApp({
  database,
  routers: [
    authRouter,
    createDiscoveryRouter({ database }),
    createBookingRouter({ bookingService, requireAuth: authenticate }),
    createNotificationsRouter({ notificationsService, requireAuth: authenticate }),
    createOwnerRouter({ database, authenticate, booking: bookingService }),
  ],
});

const server = app.listen(port, () => {
  releaseJob.start();
  console.log(`CourtConnect API listening on port ${port}`);
});

server.on('error', async (error) => {
  console.error(error.message);
  releaseJob.stop();
  await database.end();
  process.exitCode = 1;
});

function shutdown() {
  releaseJob.stop();
  server.close(async () => {
    await database.end();
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
