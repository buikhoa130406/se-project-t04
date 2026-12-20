import { ApiError } from '../../http/api-error.js';
import * as repository from './facility-management.repository.js';
import { courtInput, facilityInput, id, object, price, text } from './owner-validation.js';

export function createFacilityManagement(database) {
  async function persist(action) {
    try {
      return await repository.transaction(database, action);
    } catch (error) {
      if (['23503', '23505', '23514'].includes(error.code)) {
        throw new ApiError(400, 'VALIDATION_ERROR', 'The facility, court or price data conflicts with existing data.');
      }
      throw error;
    }
  }

  async function forFacility(ownerId, facilityId, action) {
    id(facilityId, 'facilityId');
    return persist(async (client) => {
      await repository.requireOwnedFacility(client, ownerId, facilityId, true);
      return action(client);
    });
  }

  return {
    createFacility(ownerId, body) {
      const input = facilityInput(body, true);
      return persist((client) => repository.addFacility(client, ownerId, input));
    },
    updateFacility(ownerId, facilityId, body) {
      const input = facilityInput(body);
      return forFacility(ownerId, facilityId, (client) => repository.updateFacility(client, facilityId, input));
    },
    addCourt(ownerId, facilityId, body) {
      const input = courtInput(body);
      return forFacility(ownerId, facilityId, (client) => repository.addCourt(client, facilityId, input));
    },
    renameCourt(ownerId, facilityId, courtId, body) {
      id(courtId, 'courtId');
      const name = text(object(body, 'court', ['name']).name, 'name');
      return forFacility(ownerId, facilityId, async (client) => {
        await repository.requireActiveCourt(client, facilityId, courtId);
        return repository.renameCourt(client, courtId, name);
      });
    },
    addPrice(ownerId, facilityId, courtId, body) {
      id(courtId, 'courtId');
      const input = price(body);
      return forFacility(ownerId, facilityId, async (client) => {
        await repository.requireActiveCourt(client, facilityId, courtId);
        return repository.addPrice(client, courtId, input);
      });
    },
  };
}
