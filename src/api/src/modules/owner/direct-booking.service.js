import { ApiError } from '../../http/api-error.js';
import { requireOwnedFacility } from './facility-management.repository.js';
import { id, invalid, object } from './owner-validation.js';

// BookingService owns the transaction and the idempotency record for both steps.
async function bookingResponse(action) {
  try {
    const { httpStatus, body } = await action();
    return { status: httpStatus, body };
  } catch (error) {
    if (error.name === 'AppError' && Number.isInteger(error.httpStatus)) {
      throw new ApiError(error.httpStatus, error.code, error.message, error.details);
    }
    throw error;
  }
}

export function createDirectBookingService(database, booking) {
  async function checkFacility(ownerId, facilityId) {
    if (!booking) throw new ApiError(503, 'BOOKING_UNAVAILABLE', 'The shared booking service is unavailable.');
    id(facilityId, 'facilityId');
    await requireOwnedFacility(database, ownerId, facilityId);
  }

  return {
    async create(ownerId, facilityId, input, { key, path }) {
      await checkFacility(ownerId, facilityId);
      const { selections } = object(input, 'direct hold', ['selections']);
      if (!Array.isArray(selections) || !selections.length) throw invalid('selections');

      return bookingResponse(async () => {
        const result = await booking.createHold(ownerId, 'FACILITY_OWNER', facilityId, selections, true, {
          idempotencyKey: key, path,
        });
        if (!result.replayed || result.httpStatus !== 201) return result;
        // A cached ACTIVE response may have expired or been confirmed in the meantime.
        const body = await booking.getHoldById(ownerId, result.body.holdId);
        return { httpStatus: result.httpStatus, body };
      });
    },

    async confirm(ownerId, facilityId, holdId, { key, path }) {
      await checkFacility(ownerId, facilityId);
      id(holdId, 'holdId');
      const { rowCount } = await database.query(
        `SELECT 1 FROM hold WHERE id = $1 AND facility_id = $2 AND user_id = $3 AND source = 'IN_PERSON'`,
        [holdId, facilityId, ownerId],
      );
      if (!rowCount) throw new ApiError(404, 'HOLD_NOT_FOUND', 'In-person hold was not found in this facility.');
      return bookingResponse(() => booking.confirmBooking(ownerId, holdId, true, { idempotencyKey: key, path }));
    },
  };
}
