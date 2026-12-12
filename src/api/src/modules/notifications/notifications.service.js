import { AppError, parsePositiveBigIntId } from '../booking/booking.service.js';

const VALID_REASONS = new Set(['BLOCKED_PERIOD', 'HOURS_CHANGED', 'COURT_DELETED']);

export function normalizeAffectedItems(items) {
  if (!Array.isArray(items)) return [];
  return items.map((item) => ({
    courtId: String(item.courtId),
    courtName: String(item.courtName || ''),
    startTime: new Date(item.startTime).toISOString(),
    endTime: new Date(item.endTime).toISOString(),
  }));
}

export class NotificationsService {
  constructor({ repository, clock = () => new Date() }) {
    this.repo = repository;
    this.clock = clock;
  }

  getNow() {
    return this.clock();
  }

  async listNotifications(userId, { unreadOnly = false, page = 1, limit = 20 } = {}) {
    const validUserId = parsePositiveBigIntId(userId, 'userId');
    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
    const offset = (safePage - 1) * safeLimit;

    const { rows, unreadCount } = await this.repo.listByUser(validUserId, {
      unreadOnly: unreadOnly === true || unreadOnly === 'true',
      limit: safeLimit,
      offset,
    });

    const items = rows.map((row) => ({
      id: String(row.id),
      bookingId: String(row.booking_id),
      reason: row.reason,
      message: row.message,
      isRead: Boolean(row.is_read),
      createdAt: new Date(row.created_at).toISOString(),
      affectedSummary: {
        facilityName: row.facility_name,
        affectedItems: normalizeAffectedItems(row.affected_items),
      },
    }));

    return { items, unreadCount };
  }

  async markRead(userId, notificationId) {
    const validUserId = parsePositiveBigIntId(userId, 'userId');
    const validNotificationId = parsePositiveBigIntId(notificationId, 'notificationId');
    const existing = await this.repo.findById(validNotificationId);
    if (!existing) {
      throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Không tìm thấy thông báo.');
    }
    if (String(existing.user_id) !== validUserId) {
      throw new AppError(403, 'NOT_OWNER', 'Bạn không có quyền cập nhật thông báo này.');
    }
    const updated = await this.repo.markAsRead(validNotificationId);
    return {
      id: String(updated.id),
      isRead: Boolean(updated.is_read),
    };
  }

  async createCancellationNotifications(client, bookings, reason) {
    if (!VALID_REASONS.has(reason)) {
      throw new AppError(400, 'VALIDATION_ERROR', `Lý do hủy không hợp lệ: ${reason}`);
    }
    const records = (bookings || []).map((b) => ({
      userId: String(b.userId ?? b.playerId),
      bookingId: String(b.bookingId),
      reason,
      message: b.message || `Đơn đặt sân #${b.bookingId} đã bị hủy do thay đổi lịch từ chủ sân.`,
      affectedItems: normalizeAffectedItems(b.affectedItems || b.affectedSlots || []),
    }));
    if (records.length === 0) return [];
    return this.repo.insertManyInTransaction(client, records);
  }
}
