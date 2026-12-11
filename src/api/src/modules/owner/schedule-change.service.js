import { ApiError } from '../../http/api-error.js';
import { requireOwnedFacility, transaction } from './facility-management.repository.js';
import { runOwnerMutation } from './owner-idempotency.js';
import { hours, id, invalid, object, timestamp } from './owner-validation.js';
import * as repository from './schedule-change.repository.js';

const day = 24 * 60 * 60 * 1000;
const slot = 30 * 60 * 1000;

function parseChange(input) {
  const fields = ['type', 'courtId', 'startTime', 'endTime', 'operatingHours', 'reason'];
  const change = object(input, 'change', fields);
  if (change.reason !== undefined && typeof change.reason !== 'string') throw invalid('reason');
  const result = { type: change.type };
  if (change.type === 'OPERATING_HOURS') {
    object(change, 'change', ['type', 'operatingHours', 'reason']);
    result.operatingHours = hours(change.operatingHours);
  } else if (change.type === 'BLOCK') {
    object(change, 'change', ['type', 'courtId', 'startTime', 'endTime', 'reason']);
    result.courtId = id(change.courtId, 'courtId');
    result.startTime = timestamp(change.startTime, 'startTime');
    result.endTime = timestamp(change.endTime, 'endTime');
    if (Date.parse(result.startTime) % slot || Date.parse(result.endTime) % slot ||
        result.endTime <= result.startTime) throw invalid('time range');
  } else if (change.type === 'DELETE_COURT') {
    object(change, 'change', ['type', 'courtId', 'reason']);
    result.courtId = id(change.courtId, 'courtId');
  } else {
    throw invalid('change type');
  }
  return result;
}

function affectedIds(rows) {
  return [...new Set(rows.filter((row) => row.entry_type === 'BOOKING').map((row) => row.booking_id))];
}

async function summarize(client, rows, serverNow) {
  const affectedBookings = await repository.bookingDetails(client, affectedIds(rows));
  for (const booking of affectedBookings) {
    booking.affectedSlots = rows.filter((row) => row.booking_id === booking.bookingId).map((row) => ({
      courtId: row.court_id,
      courtName: row.court_name,
      startTime: row.start_time,
      endTime: row.end_time,
    }));
  }
  return { affectedBookings, expectedBookingIds: affectedBookings.map((booking) => booking.bookingId), serverNow };
}

function checkChange(change, rows, summary) {
  const serverNow = summary.serverNow;
  const threshold = Date.parse(serverNow) + day;
  if (change.type === 'BLOCK' && Date.parse(change.startTime) < threshold) {
    throw new ApiError(422, 'BLOCK_DEADLINE_PASSED', 'Block must begin at least 24 hours ahead.', { serverNow });
  }
  const holdIds = [...new Set(rows.filter((row) => row.entry_type === 'HOLD').map((row) => row.hold_id))];
  if (holdIds.length) {
    throw new ApiError(409, 'AFFECTED_HOLDS_ACTIVE', 'Wait for affected holds to clear and retry.', { holdIds, serverNow });
  }
  if (summary.affectedBookings.some((booking) => Date.parse(booking.earliestStartTime) < threshold)) {
    throw new ApiError(422, 'BOOKING_TOO_SOON', 'An affected booking begins less than 24 hours ahead.', summary);
  }
  if (rows.some((row) => row.entry_type === 'BLOCK')) {
    throw new ApiError(409, 'SLOT_CONFLICT', 'This range overlaps an existing maintenance block.', { serverNow });
  }
}

export function createScheduleChangeService(database, clock = () => new Date()) {
  return {
    preview(ownerId, facilityId, input) {
      id(facilityId, 'facilityId');
      const change = parseChange(object(input, 'preview', ['change']).change);
      return transaction(database, async (client) => {
        await client.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
        await requireOwnedFacility(client, ownerId, facilityId);
        await repository.selectCourts(client, facilityId, change.courtId);
        const serverNow = clock().toISOString();
        const rows = await repository.readAffected(client, facilityId, serverNow, change);
        const summary = await summarize(client, rows, serverNow);
        checkChange(change, rows, summary);
        return summary;
      });
    },

    apply(ownerId, facilityId, input, request) {
      id(facilityId, 'facilityId');
      const value = object(input, 'apply', ['change', 'expectedBookingIds']);
      const change = parseChange(value.change);
      if (!Array.isArray(value.expectedBookingIds)) throw invalid('expectedBookingIds');
      const expected = [...new Set(value.expectedBookingIds.map((value) => id(value, 'bookingId')))].sort();

      return runOwnerMutation(database, { ...request, userId: ownerId, body: input }, async (client) => {
        await requireOwnedFacility(client, ownerId, facilityId, true);
        await repository.selectCourts(client, facilityId, change.courtId, true);
        const initialAffected = await repository.readAffected(client, facilityId, clock().toISOString(), change);
        await repository.lockAffectedBookings(client, affectedIds(initialAffected));
        const serverNow = clock().toISOString();
        const rows = await repository.readAffected(client, facilityId, serverNow, change);
        const summary = await summarize(client, rows, serverNow);
        checkChange(change, rows, summary);

        if (summary.expectedBookingIds.length !== expected.length ||
            !summary.expectedBookingIds.every((value) => expected.includes(value))) {
          throw new ApiError(409, 'AFFECTED_BOOKINGS_CHANGED', 'Confirm the updated affected-booking list.', summary);
        }

        try {
          await repository.persistScheduleChange(client, ownerId, facilityId, change, summary.affectedBookings, serverNow);
        } catch (error) {
          if (error.code === '23P01') {
            throw new ApiError(409, 'SLOT_CONFLICT', 'Another entry occupies the requested range.', { serverNow });
          }
          throw error;
        }
        return { status: 200, body: { ...summary, applied: true } };
      });
    },
  };
}
