import { Router } from 'express';
import { createDiscoveryService } from './discovery.service.js';

export function createDiscoveryRouter({ database, repository, service, now } = {}) {
  const router = Router();
  const discovery = service ?? createDiscoveryService({ database, repository, now });

  router.get(['/facilities/filters', '/facilities/meta'], async (_request, response) => {
    response.json(await discovery.listFilterMetadata());
  });

  router.get('/facilities', async (request, response) => {
    response.json(await discovery.searchFacilities(request.query));
  });

  router.get('/facilities/:facilityId', async (request, response) => {
    response.json(await discovery.getFacilityDetail(request.params.facilityId));
  });

  router.get('/facilities/:facilityId/schedule', async (request, response) => {
    response.json(
      await discovery.getFacilitySchedule(request.params.facilityId, request.query.date),
    );
  });

  return router;
}
