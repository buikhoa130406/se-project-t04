import { Router } from 'express';
import { ApiError } from '../../http/api-error.js';
import { createFacilityManagement } from './facility-management.service.js';
import { createScheduleChangeService } from './schedule-change.service.js';
import { createDirectBookingService } from './direct-booking.service.js';
import { id } from './owner-validation.js';

export function createOwnerRouter({ database, authenticate, booking, clock }) {
  const owner = Router();
  const facilities = createFacilityManagement(database);
  const changes = createScheduleChangeService(database, clock);
  const direct = createDirectBookingService(database, booking, clock);

  if (typeof authenticate !== 'function') throw new TypeError('Owner routes require authentication middleware.');
  owner.use('/owner', authenticate, (request, _response, next) => {
    if (!request.user) throw new ApiError(401, 'UNAUTHORIZED', 'Sign in to access owner tools.');
    if (request.user.role !== 'FACILITY_OWNER') {
      throw new ApiError(403, 'NOT_FACILITY_OWNER', 'This action requires a facility owner.');
    }
    id(request.user.id, 'userId');
    next();
  });

  owner.post('/owner/facilities', async (request, response) => {
    response.status(201).json(await facilities.createFacility(request.user.id, request.body));
  });

  owner.patch('/owner/facilities/:facilityId', async (request, response) => {
    response.json(await facilities.updateFacility(request.user.id, request.params.facilityId, request.body));
  });

  owner.post('/owner/facilities/:facilityId/courts', async (request, response) => {
    response.status(201).json(await facilities.addCourt(request.user.id, request.params.facilityId, request.body));
  });

  owner.patch('/owner/facilities/:facilityId/courts/:courtId', async (request, response) => {
    const { facilityId, courtId } = request.params;
    response.json(await facilities.renameCourt(request.user.id, facilityId, courtId, request.body));
  });

  owner.put('/owner/facilities/:facilityId/courts/:courtId/price', async (request, response) => {
    const { facilityId, courtId } = request.params;
    response.json(await facilities.addPrice(request.user.id, facilityId, courtId, request.body));
  });

  owner.post('/owner/facilities/:facilityId/schedule-changes/preview', async (request, response) => {
    response.json(await changes.preview(request.user.id, request.params.facilityId, request.body));
  });

  owner.post('/owner/facilities/:facilityId/schedule-changes/apply', async (request, response) => {
    const result = await changes.apply(request.user.id, request.params.facilityId, request.body, mutation(request));
    response.status(result.status).json(result.body);
  });

  owner.post('/owner/facilities/:facilityId/direct-holds', async (request, response) => {
    const result = await direct.create(request.user.id, request.params.facilityId, request.body, mutation(request));
    response.status(result.status).json(result.body);
  });

  owner.post('/owner/facilities/:facilityId/direct-holds/:holdId/confirm', async (request, response) => {
    const { facilityId, holdId } = request.params;
    const result = await direct.confirm(request.user.id, facilityId, holdId, mutation(request));
    response.status(result.status).json(result.body);
  });

  return owner;
}

function mutation(request) {
  return { path: request.originalUrl.split('?')[0], key: request.get('Idempotency-Key') };
}
