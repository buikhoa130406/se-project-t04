/**
 * Booking & Hold Repository — PostgreSQL 16 (PA5-05)
 * ESM-compatible with src/api/package.json ("type": "module").
 * All schedule mutations run inside PostgreSQL transactions backed by
 * schedule_entry_no_overlap (EXCLUDE USING gist) and api_request_result.
 */

export class BookingRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async withTransaction(fn) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // Ignore rollback error if connection already closed
      }
      throw err;
    } finally {
      client.release();
    }
  }

  async getDbClockNow(client) {
    const res = await client.query('SELECT clock_timestamp() AS now');
    return new Date(res.rows[0].now);
  }

  // ---------- Idempotency Gate (API-01 / DT-06) ----------

  async tryAcquireIdempotencyLock(client, { userId, method, path, key }) {
    const res = await client.query(
      'SELECT pg_try_advisory_xact_lock(idempotency_lock_key($1::bigint, $2::text, $3::text, $4::text)) AS acquired',
      [String(userId), method.toUpperCase(), path, key]
    );
    return Boolean(res.rows[0]?.acquired);
  }

  async findIdempotencyRecord(client, { userId, method, path, key }) {
    const res = await client.query(
      `SELECT user_id, method, path, idempotency_key, request_hash, status, http_status, response_body, created_at, expires_at
       FROM api_request_result
       WHERE user_id = $1 AND method = $2 AND path = $3 AND idempotency_key = $4
         AND expires_at > clock_timestamp()`,
      [String(userId), method.toUpperCase(), path, key]
    );
    return res.rows[0] || null;
  }

  async upsertIdempotencyInProgress(client, { userId, method, path, key, requestHash }) {
    await client.query(
      `INSERT INTO api_request_result
         (user_id, method, path, idempotency_key, request_hash, status, created_at, updated_at, expires_at)
       VALUES ($1, $2, $3, $4, $5, 'IN_PROGRESS', clock_timestamp(), clock_timestamp(), clock_timestamp() + interval '24 hours')
       ON CONFLICT (user_id, method, path, idempotency_key)
       DO UPDATE SET
         request_hash = EXCLUDED.request_hash,
         status = 'IN_PROGRESS',
         http_status = NULL,
         response_body = NULL,
         updated_at = clock_timestamp(),
         expires_at = clock_timestamp() + interval '24 hours'`,
      [String(userId), method.toUpperCase(), path, key, requestHash]
    );
  }

  async completeIdempotencyRecord(client, { userId, method, path, key, httpStatus, responseBody }) {
    await client.query(
      `UPDATE api_request_result
       SET status = 'COMPLETED',
           http_status = $5,
           response_body = $6::jsonb,
           updated_at = clock_timestamp(),
           expires_at = GREATEST(expires_at, clock_timestamp() + interval '24 hours')
       WHERE user_id = $1 AND method = $2 AND path = $3 AND idempotency_key = $4`,
      [String(userId), method.toUpperCase(), path, key, httpStatus, JSON.stringify(responseBody)]
    );
  }

  // ---------- Courts, Operating Hours & Effective Prices ----------

  async getFacilityOwnerId(client, facilityId) {
    const res = await client.query(
      'SELECT owner_id FROM facility WHERE id = $1 FOR SHARE',
      [String(facilityId)]
    );
    return res.rowCount > 0 ? String(res.rows[0].owner_id) : null;
  }

  async getCourtsByIds(client, courtIds) {
    const res = await client.query(
      `SELECT id, facility_id, name, status, deleted_at
       FROM court
       WHERE id = ANY($1::bigint[])
       FOR SHARE`,
      [courtIds.map(String)]
    );
    return res.rows;
  }

  async getOperatingHours(client, facilityId) {
    const res = await client.query(
      `SELECT day_of_week, open_time, close_time
       FROM operating_hours
       WHERE facility_id = $1`,
      [String(facilityId)]
    );
    return res.rows;
  }

  async getEffectivePricePerSlot(client, courtId, slotStartIso) {
    const res = await client.query(
      `SELECT amount_per_slot
       FROM court_price
       WHERE court_id = $1 AND effective_from <= $2::timestamptz
       ORDER BY effective_from DESC
       LIMIT 1`,
      [String(courtId), slotStartIso]
    );
    if (res.rowCount === 0) return null;
    return Number(res.rows[0].amount_per_slot);
  }

  async findConflictingSlots(client, slots) {
    const conflicts = [];
    for (const slot of slots) {
      const res = await client.query(
        `SELECT id, entry_type
         FROM schedule_entry
         WHERE court_id = $1
           AND is_active = true
           AND tstzrange(start_time, end_time, '[)') && tstzrange($2::timestamptz, $3::timestamptz, '[)')
         LIMIT 1`,
        [String(slot.courtId), slot.startTime, slot.endTime]
      );
      if (res.rowCount > 0) {
        conflicts.push({
          courtId: String(slot.courtId),
          startTime: slot.startTime,
        });
      }
    }
    return conflicts;
  }

  // ---------- Hold Lifecycle ----------

  async createHoldWithEntries(client, { userId, facilityId, source, createdAt, expiresAt, mergedEntries }) {
    const holdRes = await client.query(
      `INSERT INTO hold (user_id, facility_id, source, status, created_at, expires_at)
       VALUES ($1, $2, $3, 'ACTIVE', $4::timestamptz, $5::timestamptz)
       RETURNING id, user_id, facility_id, source, status, created_at, expires_at, released_at, release_failed_at`,
      [String(userId), String(facilityId), source, createdAt.toISOString(), expiresAt.toISOString()]
    );
    const hold = holdRes.rows[0];

    for (const entry of mergedEntries) {
      await client.query(
        `INSERT INTO schedule_entry
           (court_id, facility_id, start_time, end_time, entry_type, hold_id, unit_price, is_active)
         VALUES ($1, $2, $3::timestamptz, $4::timestamptz, 'HOLD', $5, $6, true)`,
        [
          String(entry.courtId),
          String(facilityId),
          entry.startTime,
          entry.endTime,
          String(hold.id),
          entry.unitPrice,
        ]
      );
    }

    return hold;
  }

  async getActiveHoldByUser(client, userId) {
    const res = await client.query(
      `SELECT id, user_id, facility_id, source, status, created_at, expires_at, released_at, release_failed_at
       FROM hold
       WHERE user_id = $1 AND status = 'ACTIVE'
       ORDER BY created_at DESC
       LIMIT 1`,
      [String(userId)]
    );
    return res.rows[0] || null;
  }

  async getHoldById(client, holdId, { forUpdate = false } = {}) {
    const lockClause = forUpdate ? 'FOR UPDATE' : '';
    const res = await client.query(
      `SELECT id, user_id, facility_id, source, status, created_at, expires_at, released_at, release_failed_at
       FROM hold
       WHERE id = $1
       ${lockClause}`,
      [String(holdId)]
    );
    return res.rows[0] || null;
  }

  async getHoldEntries(client, holdId) {
    const res = await client.query(
      `SELECT e.id, e.court_id, c.name AS court_name, e.facility_id, e.start_time, e.end_time,
              e.entry_type, e.unit_price, e.is_active
       FROM schedule_entry e
       JOIN court c ON c.id = e.court_id
       WHERE e.hold_id = $1
       ORDER BY e.court_id, e.start_time`,
      [String(holdId)]
    );
    return res.rows;
  }

  async releaseHold(client, { holdId, releasedAt }) {
    await client.query(
      `UPDATE schedule_entry
       SET is_active = false
       WHERE hold_id = $1 AND entry_type = 'HOLD' AND is_active = true`,
      [String(holdId)]
    );
    const res = await client.query(
      `UPDATE hold
       SET status = 'RELEASED',
           released_at = $2::timestamptz,
           release_failed_at = NULL
       WHERE id = $1
       RETURNING id, user_id, facility_id, source, status, created_at, expires_at, released_at, release_failed_at`,
      [String(holdId), releasedAt.toISOString()]
    );
    return res.rows[0];
  }

  async markHoldReleaseFailed(client, { holdId, failedAt }) {
    const res = await client.query(
      `UPDATE hold
       SET status = 'EXPIRED',
           released_at = NULL,
           release_failed_at = $2::timestamptz
       WHERE id = $1
       RETURNING id, user_id, facility_id, source, status, created_at, expires_at, released_at, release_failed_at`,
      [String(holdId), failedAt.toISOString()]
    );
    return res.rows[0];
  }

  async findExpiredOrStaleHolds(client, { now, staleHoldIds = [] }) {
    const res = await client.query(
      `SELECT id, user_id, facility_id, source, status, created_at, expires_at, released_at, release_failed_at
       FROM hold
       WHERE (status = 'ACTIVE' AND expires_at <= $1::timestamptz)
          OR status = 'EXPIRED'
          OR (status = 'ACTIVE' AND id = ANY($2::bigint[]))
       ORDER BY expires_at ASC
       LIMIT 50`,
      [now.toISOString(), staleHoldIds.map(String)]
    );
    return res.rows;
  }

  // ---------- Booking Lifecycle ----------

  async confirmHoldToBooking(client, { holdId, userId, facilityId, source, confirmedAt }) {
    const bookRes = await client.query(
      `INSERT INTO booking (hold_id, user_id, facility_id, source, status, created_at)
       VALUES ($1, $2, $3, $4, 'CONFIRMED', $5::timestamptz)
       RETURNING id, hold_id, user_id, facility_id, source, status, created_at, cancelled_at, cancel_reason, cancel_note`,
      [String(holdId), String(userId), String(facilityId), source, confirmedAt.toISOString()]
    );
    const booking = bookRes.rows[0];

    await client.query(
      `UPDATE hold
       SET status = 'CONFIRMED'
       WHERE id = $1`,
      [String(holdId)]
    );

    await client.query(
      `UPDATE schedule_entry
       SET entry_type = 'BOOKING',
           booking_id = $2
       WHERE hold_id = $1 AND entry_type = 'HOLD' AND is_active = true`,
      [String(holdId), String(booking.id)]
    );

    return booking;
  }

  async listBookingsByUser(client, userId) {
    const res = await client.query(
      `SELECT b.id, b.hold_id, b.user_id, b.facility_id, f.name AS facility_name,
              b.source, b.status, b.created_at, b.cancelled_at, b.cancel_reason, b.cancel_note
       FROM booking b
       JOIN facility f ON f.id = b.facility_id
       WHERE b.user_id = $1
       ORDER BY b.created_at DESC`,
      [String(userId)]
    );
    return res.rows;
  }

  async getBookingById(client, bookingId, { forUpdate = false } = {}) {
    const lockClause = forUpdate ? 'FOR UPDATE OF b' : '';
    const res = await client.query(
      `SELECT b.id, b.hold_id, b.user_id, b.facility_id, f.name AS facility_name,
              b.source, b.status, b.created_at, b.cancelled_at, b.cancel_reason, b.cancel_note
       FROM booking b
       JOIN facility f ON f.id = b.facility_id
       WHERE b.id = $1
       ${lockClause}`,
      [String(bookingId)]
    );
    return res.rows[0] || null;
  }

  async getBookingEntries(client, bookingId) {
    const res = await client.query(
      `SELECT e.id, e.court_id, c.name AS court_name, e.facility_id, e.start_time, e.end_time,
              e.entry_type, e.unit_price, e.is_active
       FROM schedule_entry e
       JOIN court c ON c.id = e.court_id
       WHERE e.booking_id = $1
       ORDER BY e.court_id, e.start_time`,
      [String(bookingId)]
    );
    return res.rows;
  }

  async cancelBookingByPlayer(client, { bookingId, cancelledAt, cancelNote = null }) {
    const res = await client.query(
      `UPDATE booking
       SET status = 'CANCELLED_BY_PLAYER',
           cancelled_at = $2::timestamptz,
           cancel_note = $3
       WHERE id = $1
       RETURNING id, hold_id, user_id, facility_id, source, status, created_at, cancelled_at, cancel_reason, cancel_note`,
      [String(bookingId), cancelledAt.toISOString(), cancelNote]
    );
    await client.query(
      `UPDATE schedule_entry
       SET is_active = false
       WHERE booking_id = $1 AND is_active = true`,
      [String(bookingId)]
    );
    return res.rows[0];
  }
}
