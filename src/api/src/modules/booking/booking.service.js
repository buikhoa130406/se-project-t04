import crypto from 'node:crypto';

export const SLOT_MS = 30 * 60 * 1000;
export const HOLD_TTL_MS = 5 * 60 * 1000;
export const PLAYER_LEAD_TIME_MS = 60 * 60 * 1000;
export const PLAYER_CANCEL_LIMIT_MS = 3 * 60 * 60 * 1000;
export const RELEASE_SLA_MS = 5 * 1000;
export const HEARTBEAT_STALE_MS = 30 * 1000;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const MAX_PG_BIGINT = 9223372036854775807n;
const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class AppError extends Error {
  constructor(httpStatus, code, message, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.httpStatus = httpStatus;
    this.code = code;
    this.details = details;
  }
}

/**
 * Validates that an identifier is a positive PostgreSQL bigint (1 .. 9223372036854775807)
 * before hitting the database so out-of-range or malformed IDs return 400 VALIDATION_ERROR.
 */
export function parsePositiveBigIntId(raw, fieldName = 'id') {
  if (raw === null || raw === undefined || typeof raw === 'boolean') {
    throw new AppError(400, 'VALIDATION_ERROR', `${fieldName} không hợp lệ.`, { field: fieldName });
  }
  const str = String(raw).trim();
  if (!/^[1-9]\d*$/.test(str)) {
    throw new AppError(400, 'VALIDATION_ERROR', `${fieldName} phải là số nguyên dương.`, { field: fieldName });
  }
  if (BigInt(str) > MAX_PG_BIGINT) {
    throw new AppError(400, 'VALIDATION_ERROR', `${fieldName} vượt quá giới hạn kiểu bigint PostgreSQL.`, {
      field: fieldName,
    });
  }
  return str;
}

/**
 * Validates a required UUID v4 Idempotency-Key header (API-01).
 */
export function validateIdempotencyKey(rawKey) {
  const key = typeof rawKey === 'string' ? rawKey.trim() : '';
  if (!key || !UUID_V4_RE.test(key)) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Header Idempotency-Key là bắt buộc và phải đúng định dạng UUID v4.',
      { field: 'Idempotency-Key' }
    );
  }
  return key;
}

export function stableHash(payload) {
  const canonical = JSON.stringify(payload, (_, value) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return Object.keys(value)
        .sort()
        .reduce((acc, k) => {
          acc[k] = value[k];
          return acc;
        }, {});
    }
    return value;
  });
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

function toVietnamParts(date) {
  const vn = new Date(date.getTime() + VN_OFFSET_MS);
  const jsDay = vn.getUTCDay();
  const isoDow = jsDay === 0 ? 7 : jsDay;
  const minutes = vn.getUTCHours() * 60 + vn.getUTCMinutes();
  const dateKey = `${vn.getUTCFullYear()}-${String(vn.getUTCMonth() + 1).padStart(2, '0')}-${String(
    vn.getUTCDate()
  ).padStart(2, '0')}`;
  return { isoDow, minutes, dateKey };
}

function parseTimeToMinutes(timeStr) {
  const [h, m] = String(timeStr).split(':').map(Number);
  return h * 60 + m;
}

function isAligned30Min(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return false;
  return (
    date.getUTCMilliseconds() === 0 &&
    date.getUTCSeconds() === 0 &&
    date.getUTCMinutes() % 30 === 0
  );
}

/**
 * Pure validation of slot selection (UC-05 & UC-13, BR-03, BR-08, FR-27, FR-32).
 */
export function validateSelectionInput({
  facilityId,
  selections,
  courtsById,
  operatingHoursByDow,
  now,
  isDirect = false,
}) {
  if (!facilityId || !Array.isArray(selections) || selections.length === 0) {
    throw new AppError(422, 'SELECTION_INVALID', 'Danh sách khung giờ không được rỗng.', {
      reason: 'INVALID_SEQUENCE',
    });
  }

  const normalizedSlots = [];
  const seenCourtIds = new Set();

  for (const sel of selections) {
    const courtId = String(sel.courtId);
    if (seenCourtIds.has(courtId)) {
      throw new AppError(422, 'SELECTION_INVALID', 'Mỗi sân chỉ xuất hiện một lần trong lựa chọn.', {
        reason: 'INVALID_SEQUENCE',
      });
    }
    seenCourtIds.add(courtId);

    if (!Array.isArray(sel.slotStartTimes) || sel.slotStartTimes.length === 0) {
      throw new AppError(422, 'SELECTION_INVALID', 'Mỗi sân phải chọn ít nhất một khung giờ.', {
        reason: 'INVALID_SEQUENCE',
      });
    }

    const court = courtsById.get(courtId);
    if (!court) {
      throw new AppError(422, 'SELECTION_INVALID', 'Sân không tồn tại hoặc không thuộc cơ sở.', {
        reason: 'COURT_INACTIVE',
      });
    }
    if (String(court.facility_id) !== String(facilityId)) {
      throw new AppError(422, 'SELECTION_INVALID', 'Tất cả sân phải thuộc cùng một cơ sở.', {
        reason: 'NOT_SINGLE_FACILITY',
      });
    }
    if (court.status !== 'ACTIVE') {
      throw new AppError(422, 'SELECTION_INVALID', 'Sân đã ngừng hoạt động.', {
        reason: 'COURT_INACTIVE',
      });
    }

    const parsedDates = sel.slotStartTimes.map((raw) => {
      const d = new Date(raw);
      if (!isAligned30Min(d)) {
        throw new AppError(422, 'SELECTION_INVALID', 'Khung giờ phải khớp mốc 30 phút (:00 hoặc :30).', {
          reason: 'INVALID_SEQUENCE',
        });
      }
      return d;
    });

    parsedDates.sort((a, b) => a.getTime() - b.getTime());

    for (let i = 0; i < parsedDates.length; i += 1) {
      const start = parsedDates[i];
      const end = new Date(start.getTime() + SLOT_MS);

      if (i > 0) {
        const prevEnd = parsedDates[i - 1].getTime() + SLOT_MS;
        if (start.getTime() !== prevEnd) {
          throw new AppError(
            422,
            'SELECTION_INVALID',
            'Các khung giờ trên cùng một sân phải liền kề nhau.',
            { reason: 'INVALID_SEQUENCE' }
          );
        }
      }

      const diffMs = start.getTime() - now.getTime();
      if (isDirect) {
        if (diffMs <= 0) {
          throw new AppError(422, 'SELECTION_INVALID', 'Không thể đặt khung giờ đã bắt đầu hoặc trong quá khứ.', {
            reason: 'TOO_LATE_60M',
          });
        }
      } else if (diffMs < PLAYER_LEAD_TIME_MS) {
        throw new AppError(
          422,
          'SELECTION_INVALID',
          'Người chơi cần đặt trước ít nhất 60 phút so với giờ bắt đầu.',
          { reason: 'TOO_LATE_60M' }
        );
      }

      const startVn = toVietnamParts(start);
      const endVn = toVietnamParts(end);
      const hours = operatingHoursByDow.get(startVn.isoDow);
      if (!hours) {
        throw new AppError(422, 'SELECTION_INVALID', 'Cơ sở đóng cửa vào ngày đã chọn.', {
          reason: 'OUTSIDE_HOURS',
        });
      }
      const openMin = parseTimeToMinutes(hours.open_time);
      const closeMin = parseTimeToMinutes(hours.close_time);
      const endMin = endVn.dateKey !== startVn.dateKey && endVn.minutes === 0 ? 1440 : endVn.minutes;

      if (startVn.minutes < openMin || endMin > closeMin || (endVn.dateKey !== startVn.dateKey && endMin !== 1440)) {
        throw new AppError(422, 'SELECTION_INVALID', 'Khung giờ nằm ngoài giờ mở cửa của cơ sở.', {
          reason: 'OUTSIDE_HOURS',
        });
      }

      normalizedSlots.push({
        courtId,
        startDate: start,
        endDate: end,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      });
    }
  }

  return normalizedSlots;
}

export function mergePricedSlotsToRanges(pricedSlots) {
  const sorted = [...pricedSlots].sort((a, b) => {
    if (a.courtId !== b.courtId) return Number(a.courtId) - Number(b.courtId);
    return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
  });

  const merged = [];
  for (const slot of sorted) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      prev.courtId === slot.courtId &&
      prev.endTime === slot.startTime &&
      Number(prev.unitPrice) === Number(slot.unitPrice)
    ) {
      prev.endTime = slot.endTime;
      prev.slotCount += 1;
    } else {
      merged.push({
        courtId: slot.courtId,
        startTime: slot.startTime,
        endTime: slot.endTime,
        unitPrice: Number(slot.unitPrice),
        slotCount: 1,
      });
    }
  }
  return merged;
}

export function expandEntriesToSlotItems(entries) {
  const items = [];
  let totalPrice = 0;
  let earliestStartMs = Infinity;
  let latestEndMs = -Infinity;

  for (const entry of entries) {
    const startMs = new Date(entry.start_time).getTime();
    const endMs = new Date(entry.end_time).getTime();
    const unitPrice = Number(entry.unit_price || 0);

    if (startMs < earliestStartMs) earliestStartMs = startMs;
    if (endMs > latestEndMs) latestEndMs = endMs;

    for (let t = startMs; t < endMs; t += SLOT_MS) {
      items.push({
        courtId: String(entry.court_id),
        courtName: entry.court_name,
        startTime: new Date(t).toISOString(),
        endTime: new Date(t + SLOT_MS).toISOString(),
        price: unitPrice,
      });
      totalPrice += unitPrice;
    }
  }

  return {
    items,
    totalPrice,
    earliestStartTime: earliestStartMs === Infinity ? null : new Date(earliestStartMs).toISOString(),
    latestEndTime: latestEndMs === -Infinity ? null : new Date(latestEndMs).toISOString(),
  };
}

export function computeReleaseState(hold, now) {
  if (!hold) return 'None';
  if (hold.status === 'RELEASED') return 'Released';
  if (hold.status === 'CONFIRMED') return 'None';

  const expiresMs = new Date(hold.expires_at).getTime();
  if (hold.status === 'ACTIVE' && now.getTime() < expiresMs) {
    return 'None';
  }
  if (hold.release_failed_at) {
    return 'ReleaseFailed';
  }
  if (now.getTime() - expiresMs > RELEASE_SLA_MS) {
    return 'ReleaseFailed';
  }
  return 'Releasing';
}

export function computeDerivedDisplayStatus(bookingStatus, latestEndTime, now) {
  if (bookingStatus === 'CONFIRMED' && latestEndTime && now.getTime() >= new Date(latestEndTime).getTime()) {
    return 'COMPLETED';
  }
  return bookingStatus;
}

export function validatePlayerCancel({ booking, userId, earliestStartTime, latestEndTime, now }) {
  if (!booking) {
    throw new AppError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt sân.');
  }
  if (String(booking.user_id) !== String(userId)) {
    throw new AppError(403, 'NOT_OWNER', 'Bạn không có quyền hủy đơn đặt sân này.');
  }
  if (booking.status !== 'CONFIRMED') {
    throw new AppError(409, 'BOOKING_INVALID_STATE', 'Đơn đặt sân đã bị hủy trước đó.', {
      currentStatus: booking.status,
    });
  }
  if (latestEndTime && now.getTime() >= new Date(latestEndTime).getTime()) {
    throw new AppError(409, 'BOOKING_INVALID_STATE', 'Đơn đặt sân đã hoàn thành, không thể hủy.', {
      currentStatus: 'COMPLETED',
    });
  }
  if (earliestStartTime && now.getTime() >= new Date(earliestStartTime).getTime()) {
    throw new AppError(409, 'BOOKING_INVALID_STATE', 'Đơn đặt sân đã đến giờ sử dụng, không thể hủy.', {
      currentStatus: 'IN_USE',
    });
  }
  if (earliestStartTime) {
    const remainingMs = new Date(earliestStartTime).getTime() - now.getTime();
    if (remainingMs < PLAYER_CANCEL_LIMIT_MS) {
      throw new AppError(
        422,
        'CANCEL_DEADLINE_PASSED',
        'Chỉ được hủy đơn trước giờ bắt đầu sớm nhất ít nhất 3 giờ.',
        {
          earliestStartTime,
          serverNow: now.toISOString(),
        }
      );
    }
  }
}

export class BookingService {
  constructor({ repository, clock = () => new Date(), presenceMap = new Map(), testHooks = {} }) {
    this.repo = repository;
    this.clock = clock;
    this.presenceMap = presenceMap;
    this.testHooks = testHooks;
  }

  setClock(clockFn) {
    this.clock = clockFn;
  }

  getNow() {
    return this.clock();
  }

  formatHoldResponse(hold, entries, now) {
    const { items, totalPrice } = expandEntriesToSlotItems(entries);
    const effectiveStatus =
      hold.status === 'ACTIVE' && now.getTime() >= new Date(hold.expires_at).getTime()
        ? 'EXPIRED'
        : hold.status;
    return {
      holdId: String(hold.id),
      facilityId: String(hold.facility_id),
      source: hold.source,
      isDirect: hold.source === 'IN_PERSON',
      status: effectiveStatus,
      releaseState: computeReleaseState(hold, now),
      totalPrice,
      expiresAt: new Date(hold.expires_at).toISOString(),
      serverNow: now.toISOString(),
      items,
    };
  }

  async _executeWithIdempotency(client, { userId, method, path, idempotencyKey, payload }, actionFn) {
    const validatedKey = validateIdempotencyKey(idempotencyKey);

    const acquired = await this.repo.tryAcquireIdempotencyLock(client, {
      userId,
      method,
      path,
      key: validatedKey,
    });
    if (!acquired) {
      throw new AppError(
        409,
        'IDEMPOTENCY_IN_FLIGHT',
        'Yêu cầu với cùng Idempotency-Key đang được xử lý. Vui lòng thử lại sau giây lát.'
      );
    }

    if (typeof this.testHooks.afterIdempotencyLock === 'function') {
      await this.testHooks.afterIdempotencyLock({ userId, method, path, idempotencyKey: validatedKey, client });
    }

    const requestHash = stableHash(payload);
    const existing = await this.repo.findIdempotencyRecord(client, {
      userId,
      method,
      path,
      key: validatedKey,
    });

    if (existing) {
      if (existing.request_hash !== requestHash) {
        throw new AppError(
          422,
          'IDEMPOTENCY_KEY_REUSED',
          'Idempotency-Key đã được sử dụng với nội dung yêu cầu khác.'
        );
      }
      if (existing.status === 'COMPLETED') {
        return {
          httpStatus: existing.http_status,
          body: existing.response_body,
          replayed: true,
        };
      }
    }

    await this.repo.upsertIdempotencyInProgress(client, {
      userId,
      method,
      path,
      key: validatedKey,
      requestHash,
    });

    const { httpStatus, body } = await actionFn();

    await this.repo.completeIdempotencyRecord(client, {
      userId,
      method,
      path,
      key: validatedKey,
      httpStatus,
      responseBody: body,
    });

    return { httpStatus, body, replayed: false };
  }

  async createHold(userId, actorRole, facilityId, selections, isDirect = false, opts = {}) {
    const validUserId = parsePositiveBigIntId(userId, 'userId');
    const validFacilityId = parsePositiveBigIntId(facilityId, 'facilityId');
    const validatedKey = validateIdempotencyKey(opts.idempotencyKey);
    if (isDirect && actorRole !== 'FACILITY_OWNER') {
      throw new AppError(
        403,
        'NOT_FACILITY_OWNER',
        'Chỉ chủ cơ sở (FACILITY_OWNER) mới được thực hiện đặt trực tiếp tại quầy.'
      );
    }
    if (Array.isArray(selections)) {
      for (const sel of selections) {
        parsePositiveBigIntId(sel?.courtId, 'courtId');
      }
    }

    const path = opts.path || (isDirect ? `/owner/facilities/${validFacilityId}/direct-holds` : '/holds');

    return this.repo.withTransaction(async (client) => {
      const now = this.getNow();
      return this._executeWithIdempotency(
        client,
        {
          userId: validUserId,
          method: 'POST',
          path,
          idempotencyKey: validatedKey,
          payload: { facilityId: validFacilityId, selections, isDirect },
        },
        async () => {
          // Enforce facility ownership inside transaction before granting 60-min direct-booking exemption (BR-10 / AC-25 / TC-254)
          if (isDirect) {
            const ownerId = await this.repo.getFacilityOwnerId(client, validFacilityId);
            if (!ownerId) {
              throw new AppError(404, 'FACILITY_NOT_FOUND', 'Không tìm thấy cơ sở.');
            }
            if (ownerId !== validUserId) {
              throw new AppError(
                403,
                'NOT_FACILITY_OWNER',
                'Bạn không phải chủ sở hữu của cơ sở này để đặt trực tiếp tại quầy.'
              );
            }
          }
          const courtIds = Array.isArray(selections)
            ? [...new Set(selections.map((s) => String(s.courtId)))]
            : [];
          const courts = courtIds.length ? await this.repo.getCourtsByIds(client, courtIds) : [];
          const courtsById = new Map(courts.map((c) => [String(c.id), c]));

          const hoursRows = await this.repo.getOperatingHours(client, validFacilityId);
          const operatingHoursByDow = new Map(hoursRows.map((h) => [Number(h.day_of_week), h]));

          const normalizedSlots = validateSelectionInput({
            facilityId: validFacilityId,
            selections,
            courtsById,
            operatingHoursByDow,
            now,
            isDirect,
          });

          const pricedSlots = [];
          for (const slot of normalizedSlots) {
            const unitPrice = await this.repo.getEffectivePricePerSlot(client, slot.courtId, slot.startTime);
            if (unitPrice === null) {
              throw new AppError(422, 'SELECTION_INVALID', 'Sân chưa có bảng giá hiệu lực cho khung giờ này.', {
                reason: 'COURT_INACTIVE',
              });
            }
            pricedSlots.push({ ...slot, unitPrice });
          }

          const mergedEntries = mergePricedSlotsToRanges(pricedSlots);
          const createdAt = now;
          const expiresAt = new Date(createdAt.getTime() + HOLD_TTL_MS);
          const source = isDirect ? 'IN_PERSON' : 'APP';

          let hold;
          try {
            hold = await this.repo.createHoldWithEntries(client, {
              userId: validUserId,
              facilityId: validFacilityId,
              source,
              createdAt,
              expiresAt,
              mergedEntries,
            });
          } catch (err) {
            if (err.code === '23P01' || err.code === '40P01') {
              let conflictedSlots = [];
              try {
                const readClient = this.repo.pool || client;
                conflictedSlots = await this.repo.findConflictingSlots(readClient, normalizedSlots);
              } catch (_) {
                conflictedSlots = [];
              }
              throw new AppError(
                409,
                'SLOT_CONFLICT',
                'Một hoặc nhiều khung giờ đã được giữ hoặc đặt trước.',
                { conflictedSlots }
              );
            }
            if (err.code === '23505' && String(err.constraint || '').includes('hold_user_active_idx')) {
              throw new AppError(
                409,
                'ACTIVE_HOLD_EXISTS',
                'Bạn đang có một lượt giữ chỗ khác chưa hoàn tất.'
              );
            }
            throw err;
          }

          this.presenceMap.set(String(hold.id), now.getTime());

          const entries = await this.repo.getHoldEntries(client, hold.id);
          return {
            httpStatus: 201,
            body: this.formatHoldResponse(hold, entries, now),
          };
        }
      );
    });
  }

  async getActiveHold(userId, { holdId } = {}) {
    const validUserId = parsePositiveBigIntId(userId, 'userId');
    const validHoldId = holdId !== undefined && holdId !== null && holdId !== ''
      ? parsePositiveBigIntId(holdId, 'holdId')
      : undefined;

    return this.repo.withTransaction(async (client) => {
      const now = this.getNow();
      if (validHoldId) {
        const hold = await this.repo.getHoldById(client, validHoldId);
        if (!hold) {
          throw new AppError(404, 'HOLD_NOT_FOUND', 'Không tìm thấy lượt giữ chỗ.');
        }
        if (String(hold.user_id) !== validUserId) {
          throw new AppError(403, 'NOT_OWNER', 'Bạn không có quyền truy cập lượt giữ chỗ này.');
        }
        const entries = await this.repo.getHoldEntries(client, hold.id);
        return {
          activeHold: this.formatHoldResponse(hold, entries, now),
          serverNow: now.toISOString(),
        };
      }

      const hold = await this.repo.getActiveHoldByUser(client, validUserId);
      if (!hold) {
        return { activeHold: null, serverNow: now.toISOString() };
      }
      const entries = await this.repo.getHoldEntries(client, hold.id);
      this.presenceMap.set(String(hold.id), now.getTime());
      return {
        activeHold: this.formatHoldResponse(hold, entries, now),
        serverNow: now.toISOString(),
      };
    });
  }

  async getHoldById(userId, holdId) {
    const validUserId = parsePositiveBigIntId(userId, 'userId');
    const validHoldId = parsePositiveBigIntId(holdId, 'holdId');

    return this.repo.withTransaction(async (client) => {
      const now = this.getNow();
      const hold = await this.repo.getHoldById(client, validHoldId);
      if (!hold) {
        throw new AppError(404, 'HOLD_NOT_FOUND', 'Không tìm thấy lượt giữ chỗ.');
      }
      if (String(hold.user_id) !== validUserId) {
        throw new AppError(403, 'NOT_OWNER', 'Bạn không có quyền truy cập lượt giữ chỗ này.');
      }
      const entries = await this.repo.getHoldEntries(client, hold.id);
      return this.formatHoldResponse(hold, entries, now);
    });
  }

  async recordHeartbeat(userId, holdId) {
    const validUserId = parsePositiveBigIntId(userId, 'userId');
    const validHoldId = parsePositiveBigIntId(holdId, 'holdId');

    return this.repo.withTransaction(async (client) => {
      const now = this.getNow();
      const hold = await this.repo.getHoldById(client, validHoldId);
      if (!hold) {
        throw new AppError(404, 'HOLD_NOT_FOUND', 'Không tìm thấy lượt giữ chỗ.');
      }
      if (String(hold.user_id) !== validUserId) {
        throw new AppError(403, 'NOT_OWNER', 'Bạn không có quyền gửi heartbeat cho lượt giữ chỗ này.');
      }
      if (hold.status === 'ACTIVE' && now.getTime() < new Date(hold.expires_at).getTime()) {
        this.presenceMap.set(String(hold.id), now.getTime());
      }
      return {
        holdId: String(hold.id),
        status:
          hold.status === 'ACTIVE' && now.getTime() >= new Date(hold.expires_at).getTime()
            ? 'EXPIRED'
            : hold.status,
        releaseState: computeReleaseState(hold, now),
        expiresAt: new Date(hold.expires_at).toISOString(),
        serverNow: now.toISOString(),
      };
    });
  }

  async releaseHold(userId, holdId) {
    const validUserId = parsePositiveBigIntId(userId, 'userId');
    const validHoldId = parsePositiveBigIntId(holdId, 'holdId');

    // Commit EXPIRED / release_failed_at BEFORE throwing 503 RELEASE_FAILED so subsequent
    // GET /holds/:holdId polls observe EXPIRED / ReleaseFailed (TC-139 / TC-314).
    const outcome = await this.repo.withTransaction(async (client) => {
      const now = this.getNow();
      const hold = await this.repo.getHoldById(client, validHoldId, { forUpdate: true });
      if (!hold) {
        throw new AppError(404, 'HOLD_NOT_FOUND', 'Không tìm thấy lượt giữ chỗ.');
      }
      if (String(hold.user_id) !== validUserId) {
        throw new AppError(403, 'NOT_OWNER', 'Bạn không có quyền giải phóng lượt giữ chỗ này.');
      }
      if (hold.status === 'RELEASED') {
        this.presenceMap.delete(String(hold.id));
        return {
          failed: false,
          httpStatus: 200,
          body: {
            holdId: String(hold.id),
            status: 'RELEASED',
            releaseState: 'Released',
            expiresAt: new Date(hold.expires_at).toISOString(),
            serverNow: now.toISOString(),
          },
        };
      }
      if (hold.status === 'CONFIRMED') {
        throw new AppError(409, 'HOLD_ALREADY_CONFIRMED', 'Lượt giữ chỗ đã được xác nhận thành đơn đặt.');
      }

      if (typeof this.testHooks.shouldFailRelease === 'function' && this.testHooks.shouldFailRelease(hold)) {
        const failedHold = await this.repo.markHoldReleaseFailed(client, { holdId: hold.id, failedAt: now });
        return {
          failed: true,
          details: {
            holdId: String(failedHold.id),
            status: 'EXPIRED',
            releaseState: 'ReleaseFailed',
            expiresAt: new Date(failedHold.expires_at).toISOString(),
          },
        };
      }

      const released = await this.repo.releaseHold(client, { holdId: hold.id, releasedAt: now });
      this.presenceMap.delete(String(hold.id));
      return {
        failed: false,
        httpStatus: 200,
        body: {
          holdId: String(released.id),
          status: 'RELEASED',
          releaseState: 'Released',
          expiresAt: new Date(released.expires_at).toISOString(),
          serverNow: now.toISOString(),
        },
      };
    });

    if (outcome.failed) {
      throw new AppError(503, 'RELEASE_FAILED', 'Chưa giải phóng được khung giờ.', outcome.details);
    }

    return { httpStatus: outcome.httpStatus, body: outcome.body };
  }

  async confirmBooking(userId, holdId, isDirect = false, opts = {}) {
    const validUserId = parsePositiveBigIntId(userId, 'userId');
    const validHoldId = parsePositiveBigIntId(holdId, 'holdId');
    const validatedKey = validateIdempotencyKey(opts.idempotencyKey);
    const path = opts.path || (isDirect ? `/owner/direct-holds/${validHoldId}/confirm` : `/holds/${validHoldId}/confirm`);

    return this.repo.withTransaction(async (client) => {
      const now = this.getNow();
      return this._executeWithIdempotency(
        client,
        {
          userId: validUserId,
          method: 'POST',
          path,
          idempotencyKey: validatedKey,
          payload: { holdId: validHoldId, isDirect },
        },
        async () => {
          const hold = await this.repo.getHoldById(client, validHoldId, { forUpdate: true });
          if (!hold) {
            throw new AppError(404, 'HOLD_NOT_FOUND', 'Không tìm thấy lượt giữ chỗ.');
          }
          if (String(hold.user_id) !== validUserId) {
            throw new AppError(403, 'NOT_OWNER', 'Bạn không có quyền xác nhận lượt giữ chỗ này.');
          }
          const expectedSource = isDirect ? 'IN_PERSON' : 'APP';
          if (hold.source !== expectedSource) {
            throw new AppError(
              403,
              'NOT_OWNER',
              isDirect
                ? 'Lượt giữ chỗ không thuộc luồng đặt tại quầy (IN_PERSON).'
                : 'Không thể xác nhận lượt giữ chỗ tại quầy (IN_PERSON) qua luồng ứng dụng (APP).'
            );
          }

          const expiresMs = new Date(hold.expires_at).getTime();
          if (hold.status === 'EXPIRED' || (hold.status === 'ACTIVE' && now.getTime() >= expiresMs)) {
            throw new AppError(409, 'HOLD_EXPIRED', 'Lượt giữ chỗ đã hết hạn 5 phút.', {
              holdId: String(hold.id),
              expiresAt: new Date(hold.expires_at).toISOString(),
              serverNow: now.toISOString(),
            });
          }

          if (hold.status !== 'ACTIVE') {
            throw new AppError(409, 'HOLD_INVALID_STATE', 'Lượt giữ chỗ không còn ở trạng thái hoạt động.', {
              holdId: String(hold.id),
              currentStatus: hold.status,
            });
          }

          const entries = await this.repo.getHoldEntries(client, hold.id);
          const activeEntries = entries.filter((e) => e.is_active && e.entry_type === 'HOLD');
          if (activeEntries.length === 0) {
            throw new AppError(409, 'SLOT_CONFLICT', 'Các khung giờ trong lượt giữ không còn khả dụng.', {
              conflictedSlots: [],
            });
          }

          const booking = await this.repo.confirmHoldToBooking(client, {
            holdId: hold.id,
            userId: hold.user_id,
            facilityId: hold.facility_id,
            source: hold.source,
            confirmedAt: now,
          });
          this.presenceMap.delete(String(hold.id));

          const { totalPrice, earliestStartTime, latestEndTime, items } = expandEntriesToSlotItems(activeEntries);
          return {
            httpStatus: 201,
            body: {
              bookingId: String(booking.id),
              holdId: String(booking.hold_id),
              facilityId: String(booking.facility_id),
              source: booking.source,
              status: booking.status,
              totalPrice,
              earliestStartTime,
              latestEndTime,
              createdAt: new Date(booking.created_at).toISOString(),
              items,
            },
          };
        }
      );
    });
  }

  async listMyBookings(userId) {
    const validUserId = parsePositiveBigIntId(userId, 'userId');
    return this.repo.withTransaction(async (client) => {
      const now = this.getNow();
      const rows = await this.repo.listBookingsByUser(client, validUserId);
      const items = [];
      for (const b of rows) {
        const entries = await this.repo.getBookingEntries(client, b.id);
        const summary = expandEntriesToSlotItems(entries);
        items.push({
          bookingId: String(b.id),
          holdId: String(b.hold_id),
          facilityId: String(b.facility_id),
          facilityName: b.facility_name,
          source: b.source,
          status: b.status,
          displayStatus: computeDerivedDisplayStatus(b.status, summary.latestEndTime, now),
          totalPrice: summary.totalPrice,
          earliestStartTime: summary.earliestStartTime,
          latestEndTime: summary.latestEndTime,
          createdAt: new Date(b.created_at).toISOString(),
          cancelledAt: b.cancelled_at ? new Date(b.cancelled_at).toISOString() : null,
          cancelReason: b.cancel_reason || null,
          cancelNote: b.cancel_note || null,
          items: summary.items,
        });
      }
      return { items, serverNow: now.toISOString() };
    });
  }

  async getBookingDetail(userId, bookingId) {
    const validUserId = parsePositiveBigIntId(userId, 'userId');
    const validBookingId = parsePositiveBigIntId(bookingId, 'bookingId');

    return this.repo.withTransaction(async (client) => {
      const now = this.getNow();
      const b = await this.repo.getBookingById(client, validBookingId);
      if (!b) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt sân.');
      }
      if (String(b.user_id) !== validUserId) {
        throw new AppError(403, 'NOT_OWNER', 'Bạn không có quyền xem đơn đặt sân này.');
      }
      const entries = await this.repo.getBookingEntries(client, b.id);
      const summary = expandEntriesToSlotItems(entries);
      return {
        bookingId: String(b.id),
        holdId: String(b.hold_id),
        facilityId: String(b.facility_id),
        facilityName: b.facility_name,
        source: b.source,
        status: b.status,
        displayStatus: computeDerivedDisplayStatus(b.status, summary.latestEndTime, now),
        totalPrice: summary.totalPrice,
        earliestStartTime: summary.earliestStartTime,
        latestEndTime: summary.latestEndTime,
        createdAt: new Date(b.created_at).toISOString(),
        cancelledAt: b.cancelled_at ? new Date(b.cancelled_at).toISOString() : null,
        cancelReason: b.cancel_reason || null,
        cancelNote: b.cancel_note || null,
        items: summary.items,
        serverNow: now.toISOString(),
      };
    });
  }

  async cancelBookingByPlayer(userId, bookingId, reason = null) {
    const validUserId = parsePositiveBigIntId(userId, 'userId');
    const validBookingId = parsePositiveBigIntId(bookingId, 'bookingId');

    return this.repo.withTransaction(async (client) => {
      const now = this.getNow();
      const booking = await this.repo.getBookingById(client, validBookingId, { forUpdate: true });
      const entries = booking ? await this.repo.getBookingEntries(client, booking.id) : [];
      const { earliestStartTime, latestEndTime } = expandEntriesToSlotItems(entries);

      validatePlayerCancel({ booking, userId: validUserId, earliestStartTime, latestEndTime, now });

      const cancelled = await this.repo.cancelBookingByPlayer(client, {
        bookingId: booking.id,
        cancelledAt: now,
        cancelNote: reason ? String(reason).trim() || null : null,
      });

      return {
        bookingId: String(cancelled.id),
        status: cancelled.status,
        cancelledAt: new Date(cancelled.cancelled_at).toISOString(),
        cancelNote: cancelled.cancel_note,
        serverNow: now.toISOString(),
      };
    });
  }

  async releaseExpiredHolds(now = this.getNow()) {
    const staleHoldIds = [];
    for (const [holdId, lastSeenMs] of this.presenceMap.entries()) {
      if (now.getTime() - lastSeenMs > HEARTBEAT_STALE_MS) {
        staleHoldIds.push(holdId);
      }
    }

    const candidates = await this.repo.withTransaction((client) =>
      this.repo.findExpiredOrStaleHolds(client, { now, staleHoldIds })
    );

    const results = { released: [], failed: [] };
    for (const candidate of candidates) {
      try {
        await this.repo.withTransaction(async (client) => {
          const locked = await this.repo.getHoldById(client, candidate.id, { forUpdate: true });
          if (!locked || (locked.status !== 'ACTIVE' && locked.status !== 'EXPIRED')) {
            return;
          }
          const isExpired = now.getTime() >= new Date(locked.expires_at).getTime();
          const lastSeen = this.presenceMap.get(String(locked.id));
          const isStale = lastSeen !== undefined && now.getTime() - lastSeen > HEARTBEAT_STALE_MS;
          if (!isExpired && !isStale && locked.status !== 'EXPIRED') {
            return;
          }

          if (typeof this.testHooks.shouldFailRelease === 'function' && this.testHooks.shouldFailRelease(locked)) {
            await this.repo.markHoldReleaseFailed(client, { holdId: locked.id, failedAt: now });
            results.failed.push(String(locked.id));
            return;
          }

          await this.repo.releaseHold(client, { holdId: locked.id, releasedAt: now });
          this.presenceMap.delete(String(locked.id));
          results.released.push(String(locked.id));
        });
      } catch (_) {
        results.failed.push(String(candidate.id));
      }
    }
    return results;
  }
}
