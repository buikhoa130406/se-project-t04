import { ApiError } from '../../http/api-error.js';
import { requireOwnedFacility } from './facility-management.repository.js';
import { runOwnerMutation } from './owner-idempotency.js';
import { id, invalid, object } from './owner-validation.js';

async function requireDirectHold(client, ownerId, facilityId, holdId) {
  const { rows: [hold] } = await client.query(
    `SELECT status, expires_at, release_failed_at
     FROM hold WHERE id = $1 AND facility_id = $2 AND user_id = $3 AND source = 'IN_PERSON'`,
    [holdId, facilityId, ownerId],
  );
  if (!hold) throw new ApiError(404, 'HOLD_NOT_FOUND', 'In-person hold was not found in this facility.');
  return hold;
}

export function createDirectBookingService(database, booking, clock = () => new Date()) {
  function requireBookingService() {
    if (!booking) throw new ApiError(503, 'BOOKING_UNAVAILABLE', 'The shared booking service is unavailable.');
  }

  return {
    create(ownerId, facilityId, input, request) {
      requireBookingService();
      id(facilityId, 'facilityId');
      const { selections } = object(input, 'direct hold', ['selections']);
      if (!Array.isArray(selections) || !selections.length) throw invalid('selections');

      return runOwnerMutation(database, { ...request, userId: ownerId, body: input },
        async (client) => {
          await requireOwnedFacility(client, ownerId, facilityId);
          const hold = await booking.createHoldInTransaction(client, {
            userId: ownerId, actorRole: 'FACILITY_OWNER', facilityId, selections, isDirect: true,
          });
          return { status: 201, body: hold };
        },
        async (client, response) => {
          if (response.status !== 201) return response;
          const hold = await requireDirectHold(client, ownerId, facilityId, response.body.holdId);
          let releaseState = 'None';
          if (hold.status === 'RELEASED') releaseState = 'Released';
          if (hold.status === 'EXPIRED') releaseState = hold.release_failed_at ? 'ReleaseFailed' : 'Releasing';
          return { ...response, body: {
            ...response.body, status: hold.status, releaseState, expiresAt: hold.expires_at, serverNow: clock().toISOString(),
          } };
        });
    },

    confirm(ownerId, facilityId, holdId, request) {
      requireBookingService();
      id(facilityId, 'facilityId');
      id(holdId, 'holdId');
      return runOwnerMutation(database, { ...request, userId: ownerId, body: {} }, async (client) => {
        await requireOwnedFacility(client, ownerId, facilityId);
        await requireDirectHold(client, ownerId, facilityId, holdId);
        const confirmation = await booking.confirmBookingInTransaction(client, { userId: ownerId, holdId, isDirect: true });
        return { status: 201, body: confirmation };
      });
    },
  };
}
