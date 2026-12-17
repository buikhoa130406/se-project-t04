import { createHash } from 'node:crypto';
import { ApiError } from '../../http/api-error.js';
import { BookingRepository } from '../booking/booking.repository.js';
import { transaction } from './facility-management.repository.js';
import { invalid } from './owner-validation.js';

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonical(value[key])]));
  }
  return value;
}

export async function runOwnerMutation(database, { userId, path, key, body }, action, replay) {
  if (typeof key !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key)) {
    throw invalid('Idempotency-Key');
  }
  const scope = { userId, method: 'POST', path, key: key.toLowerCase() };
  const requestHash = createHash('sha256').update(JSON.stringify(canonical(body))).digest('hex');
  const repository = new BookingRepository(database);

  return transaction(database, async (client) => {
    if (!(await repository.tryAcquireIdempotencyLock(client, scope))) {
      throw new ApiError(409, 'IDEMPOTENCY_IN_FLIGHT', 'This request is being processed.');
    }

    const previous = await repository.findIdempotencyRecord(client, scope);
    if (previous) {
      if (previous.request_hash !== requestHash) {
        throw new ApiError(422, 'IDEMPOTENCY_KEY_REUSED', 'This key was used for a different request.');
      }
      if (previous.status !== 'COMPLETED') {
        throw new ApiError(409, 'IDEMPOTENCY_IN_FLIGHT', 'This request is being processed.');
      }
      const response = { status: previous.http_status, body: previous.response_body };
      return replay ? replay(client, response) : response;
    }

    await repository.upsertIdempotencyInProgress(client, { ...scope, requestHash });
    await client.query('SAVEPOINT owner_action');
    let response;
    try {
      response = await action(client);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status >= 500) throw error;
      await client.query('ROLLBACK TO SAVEPOINT owner_action');
      response = {
        status: error.status,
        body: { error: {
          code: error.code,
          message: error.message,
          details: error.details,
          serverNow: error.details.serverNow ?? new Date().toISOString(),
        } },
      };
    }
    await repository.completeIdempotencyRecord(client, {
      ...scope, httpStatus: response.status, responseBody: response.body,
    });
    return response;
  });
}
