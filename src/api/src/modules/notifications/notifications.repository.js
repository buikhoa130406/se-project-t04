/**
 * In-App Notifications Repository (PA5-05 / PA3 API-NTF / FR-30 / NFR-09)
 * ESM-compatible with src/api/package.json ("type": "module").
 * In-app only: no email/SMS/phone channel exists.
 */

export class NotificationsRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async listByUser(userId, { unreadOnly = false, limit = 20, offset = 0 } = {}) {
    const unreadFilter = unreadOnly ? 'AND n.is_read = false' : '';
    const itemsRes = await this.pool.query(
      `SELECT n.id, n.user_id, n.booking_id, n.reason, n.message, n.is_read,
              n.affected_items, n.created_at, f.name AS facility_name
       FROM notification n
       JOIN booking b ON b.id = n.booking_id
       JOIN facility f ON f.id = b.facility_id
       WHERE n.user_id = $1 ${unreadFilter}
       ORDER BY n.created_at DESC, n.id DESC
       LIMIT $2 OFFSET $3`,
      [String(userId), limit, offset]
    );

    const unreadRes = await this.pool.query(
      `SELECT count(*)::int AS unread_count
       FROM notification
       WHERE user_id = $1 AND is_read = false`,
      [String(userId)]
    );

    return {
      rows: itemsRes.rows,
      unreadCount: unreadRes.rows[0].unread_count,
    };
  }

  async findById(notificationId) {
    const res = await this.pool.query(
      `SELECT id, user_id, booking_id, reason, message, is_read, affected_items, created_at
       FROM notification
       WHERE id = $1`,
      [String(notificationId)]
    );
    return res.rows[0] || null;
  }

  async markAsRead(notificationId) {
    const res = await this.pool.query(
      `UPDATE notification
       SET is_read = true
       WHERE id = $1
       RETURNING id, user_id, is_read`,
      [String(notificationId)]
    );
    return res.rows[0] || null;
  }

  async insertManyInTransaction(client, records) {
    const inserted = [];
    for (const rec of records) {
      const res = await client.query(
        `INSERT INTO notification (user_id, booking_id, reason, message, is_read, affected_items)
         VALUES ($1, $2, $3, $4, false, $5::jsonb)
         RETURNING id, user_id, booking_id, reason, message, is_read, affected_items, created_at`,
        [
          String(rec.userId),
          String(rec.bookingId),
          rec.reason,
          rec.message,
          JSON.stringify(rec.affectedItems || []),
        ]
      );
      inserted.push(res.rows[0]);
    }
    return inserted;
  }
}
