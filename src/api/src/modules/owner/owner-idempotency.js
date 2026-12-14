import { createHash } from 'node:crypto';
import { ApiError } from '../../http/api-error.js';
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
  const scope = [userId, 'POST', path, key.toLowerCase()];
  const hash = createHash('sha256').update(JSON.stringify(canonical(body))).digest('hex');

  return transaction(database, async (client) => {
    const { rows: [lock] } = await client.query(
      'SELECT pg_try_advisory_xact_lock(hashtextextended($1, 0)) AS acquired', [JSON.stringify(scope)],
    );
    if (!lock.acquired) throw new ApiError(409, 'IDEMPOTENCY_IN_FLIGHT', 'This request is being processed.');

    const identity = 'WHERE user_id = $1 AND method = $2 AND path = $3 AND request_key = $4';
    const { rows: [previous] } = await client.query(
      `SELECT request_hash, status, http_status, response_body FROM api_request_result ${identity}`, scope,
    );
    if (previous) {
      if (previous.request_hash !== hash) {
        throw new ApiError(422, 'IDEMPOTENCY_KEY_REUSED', 'This key was used for a different request.');
      }
      if (previous.status !== 'COMPLETED') {
        throw new ApiError(409, 'IDEMPOTENCY_IN_FLIGHT', 'This request is being processed.');
      }
      const response = { status: previous.http_status, body: previous.response_body };
      return replay ? replay(client, response) : response;
    }

    await client.query(
      'INSERT INTO api_request_result (user_id, method, path, request_key, request_hash) VALUES ($1, $2, $3, $4, $5)',
      [...scope, hash],
    );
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
    await client.query(
      `UPDATE api_request_result SET status = 'COMPLETED', http_status = $5, response_body = $6,
         retain_until = clock_timestamp() + interval '24 hours' ${identity}`,
      [...scope, response.status, JSON.stringify(response.body)],
    );
    return response;
  });
}
