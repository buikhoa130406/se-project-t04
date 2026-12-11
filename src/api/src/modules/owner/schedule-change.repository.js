import { ApiError } from '../../http/api-error.js';
import { replaceHours } from './facility-management.repository.js';

const active = `
  SELECT s.*, c.name AS court_name
  FROM schedule_entry s
  JOIN court c ON c.id = s.court_id
  WHERE s.facility_id = $1 AND s.is_active AND s.end_time > $2 AND c.status = 'ACTIVE'
`;

export async function selectCourts(client, facilityId, courtId, lock = false) {
  const result = await client.query(
    `SELECT id FROM court WHERE facility_id = $1 AND status = 'ACTIVE'
      AND ($2::bigint IS NULL OR id = $2)
      ORDER BY id ${lock ? 'FOR UPDATE' : ''}`,
    [facilityId, courtId ?? null],
  );
  if (courtId && !result.rowCount) throw new ApiError(404, 'COURT_NOT_FOUND', 'Active court was not found.');
}

export async function readAffected(client, facilityId, serverNow, change) {
  const base = [facilityId, serverNow];
  if (change.type === 'BLOCK') {
    const { rows } = await client.query(
      `WITH entries AS (${active} AND s.court_id = $3
        AND s.start_time < $5 AND s.end_time > $4)
       SELECT court_id, court_name, entry_type, hold_id, booking_id,
         GREATEST(start_time, $4) AS start_time, LEAST(end_time, $5) AS end_time
       FROM entries ORDER BY start_time`,
      [...base, change.courtId, change.startTime, change.endTime],
    );
    return rows;
  }

  if (change.type === 'DELETE_COURT') {
    const { rows } = await client.query(
      `${active} AND s.court_id = $3 AND s.entry_type <> 'BLOCK' ORDER BY s.start_time`,
      [...base, change.courtId],
    );
    return rows;
  }

  const { rows } = await client.query(
    `WITH entries AS (${active} AND s.entry_type <> 'BLOCK'),
       proposed AS (
         SELECT * FROM unnest($3::smallint[], $4::time[], $5::time[]) AS h(dow, opens, closes)
       )
     SELECT e.court_id, e.court_name, e.entry_type, e.hold_id, e.booking_id,
       slot AS start_time, slot + interval '30 minutes' AS end_time
     FROM entries e
     CROSS JOIN LATERAL generate_series(e.start_time, e.end_time - interval '30 minutes', interval '30 minutes') AS slot
     CROSS JOIN LATERAL (
       SELECT slot AT TIME ZONE 'Asia/Ho_Chi_Minh' AS local_start,
         (slot + interval '30 minutes') AT TIME ZONE 'Asia/Ho_Chi_Minh' AS local_end
     ) AS local_times
     WHERE slot + interval '30 minutes' > $2
       AND NOT EXISTS (
         SELECT 1 FROM proposed h WHERE h.dow = extract(isodow FROM local_start)
           AND local_start::date = local_end::date
           AND local_start::time >= h.opens AND local_end::time <= h.closes
       )
     ORDER BY e.court_id, slot`,
    [...base, change.operatingHours.map((h) => h.dayOfWeek),
      change.operatingHours.map((h) => h.openTime), change.operatingHours.map((h) => h.closeTime)],
  );
  return rows;
}

export async function bookingDetails(client, bookingIds) {
  const { rows } = await client.query(
    `SELECT b.id::text AS "bookingId", b.user_id::text AS "playerId",
       u.name AS "playerName", MIN(e.start_time) AS "earliestStartTime",
       SUM(e.unit_price * EXTRACT(EPOCH FROM (e.end_time - e.start_time)) / 1800) AS "totalPrice"
     FROM booking b JOIN app_user u ON u.id = b.user_id
       JOIN schedule_entry e ON e.booking_id = b.id
     WHERE b.id = ANY($1::bigint[]) AND b.status = 'CONFIRMED' AND e.is_active
     GROUP BY b.id, u.name ORDER BY b.id`,
    [bookingIds],
  );
  return rows.map((booking) => ({ ...booking, totalPrice: Number(booking.totalPrice) }));
}

export async function lockAffectedBookings(client, bookingIds) {
  await client.query('SELECT id FROM booking WHERE id = ANY($1::bigint[]) ORDER BY id FOR UPDATE', [bookingIds]);
}

const reason = {
  BLOCK: 'BLOCKED_PERIOD',
  OPERATING_HOURS: 'HOURS_CHANGED',
  DELETE_COURT: 'COURT_DELETED',
};

export async function persistScheduleChange(client, ownerId, facilityId, change, bookings, serverNow) {
  const ids = bookings.map((booking) => booking.bookingId);
  await client.query(
    `UPDATE booking SET status = 'CANCELLED_BY_OWNER', cancelled_at = $2, cancel_reason = $3
     WHERE id = ANY($1::bigint[])`, [ids, serverNow, reason[change.type]],
  );
  await client.query('UPDATE schedule_entry SET is_active = false WHERE booking_id = ANY($1::bigint[]) AND is_active', [ids]);

  if (change.type === 'BLOCK') {
    await client.query(
      `INSERT INTO schedule_entry (court_id, facility_id, start_time, end_time, entry_type, blocked_by)
       VALUES ($1, $2, $3, $4, 'BLOCK', $5)`,
      [change.courtId, facilityId, change.startTime, change.endTime, ownerId],
    );
  } else if (change.type === 'OPERATING_HOURS') {
    await replaceHours(client, facilityId, change.operatingHours);
  } else {
    await client.query("UPDATE court SET status = 'DELETED', deleted_at = $2 WHERE id = $1", [change.courtId, serverNow]);
  }

  for (const booking of bookings) {
    await client.query(
      'INSERT INTO notification (user_id, booking_id, reason, message, affected_items) VALUES ($1, $2, $3, $4, $5)',
      [booking.playerId, booking.bookingId, reason[change.type],
        'Your booking was cancelled because the facility schedule changed.', JSON.stringify(booking.affectedSlots)],
    );
  }
}
