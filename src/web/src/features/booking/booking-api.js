import { apiRequest } from '../../lib/api-client.js';

// Temporary token source until the shared auth context from PA5-03 (#65) is merged.
// #65 is expected to store the JWT from POST /auth/login under this key or replace getAccessToken.
export const ACCESS_TOKEN_STORAGE_KEY = 'courtconnect.accessToken';

export function getAccessToken() {
  try {
    return globalThis.localStorage?.getItem(ACCESS_TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function isSignedIn() {
  return Boolean(getAccessToken());
}

function authed(options = {}) {
  return { ...options, token: options.token ?? getAccessToken() ?? undefined };
}

export function createIdempotencyKey() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  // RFC 4122 v4 fallback for older browsers.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

// Keep one Idempotency-Key per logical action so a retry after a timeout or reload replays
// the original result instead of creating a second hold or booking (API-01).
function rememberedKey(scope) {
  const storageKey = `courtconnect.idem.${scope}`;
  try {
    const existing = globalThis.sessionStorage?.getItem(storageKey);
    if (existing) return existing;
    const created = createIdempotencyKey();
    globalThis.sessionStorage?.setItem(storageKey, created);
    return created;
  } catch {
    return createIdempotencyKey();
  }
}

export function forgetIdempotencyKey(scope) {
  try {
    globalThis.sessionStorage?.removeItem(`courtconnect.idem.${scope}`);
  } catch {
    // Storage unavailable: nothing to forget.
  }
}

/**
 * Groups selected slots into the PA3 POST /holds payload:
 * { facilityId, selections: [{ courtId, slotStartTimes: [...] }] } (all IDs are decimal strings).
 */
export function buildHoldPayload(facilityId, selectedSlots) {
  const byCourt = new Map();
  for (const slot of selectedSlots) {
    const courtId = String(slot.courtId);
    if (!byCourt.has(courtId)) byCourt.set(courtId, []);
    byCourt.get(courtId).push(slot.startTime);
  }
  return {
    facilityId: String(facilityId),
    selections: [...byCourt.entries()]
      .sort(([courtA], [courtB]) => courtA.localeCompare(courtB, undefined, { numeric: true }))
      .map(([courtId, starts]) => ({
        courtId,
        slotStartTimes: [...starts].sort(),
      })),
  };
}

function selectionScope(payload) {
  return `hold:${JSON.stringify(payload)}`;
}

// API-HOLD
export async function createHold(payload, options = {}) {
  const scope = selectionScope(payload);
  try {
    const result = await apiRequest('/holds', {
      ...authed(options),
      method: 'POST',
      headers: { 'Idempotency-Key': rememberedKey(scope) },
      body: payload,
    });
    forgetIdempotencyKey(scope);
    return result;
  } catch (error) {
    // A completed business rejection is final for this key; a later reselection of the same
    // slots must use a new key. Network errors and in-flight requests keep the key for retry.
    if (isFinalRejection(error)) forgetIdempotencyKey(scope);
    throw error;
  }
}

function isFinalRejection(error) {
  return (
    typeof error?.status === 'number' &&
    error.status >= 400 &&
    error.status < 500 &&
    error.code !== 'IDEMPOTENCY_IN_FLIGHT'
  );
}

export function forgetCreateHoldKey(payload) {
  forgetIdempotencyKey(selectionScope(payload));
}

export function fetchHold(holdId, options = {}) {
  return apiRequest(`/holds/${encodeURIComponent(holdId)}`, authed(options));
}

export function fetchActiveHold(options = {}) {
  return apiRequest('/holds/active', authed(options));
}

export function sendHoldHeartbeat(holdId, options = {}) {
  return apiRequest(`/holds/${encodeURIComponent(holdId)}/heartbeat`, {
    ...authed(options),
    method: 'POST',
  });
}

export function releaseHold(holdId, options = {}) {
  return apiRequest(`/holds/${encodeURIComponent(holdId)}/release`, {
    ...authed(options),
    method: 'POST',
  });
}

// API-BOOK
export async function confirmHold(holdId, options = {}) {
  const scope = `confirm:${holdId}`;
  try {
    return await apiRequest(`/holds/${encodeURIComponent(holdId)}/confirm`, {
      ...authed(options),
      method: 'POST',
      headers: { 'Idempotency-Key': rememberedKey(scope) },
    });
  } catch (error) {
    if (isFinalRejection(error)) forgetIdempotencyKey(scope);
    throw error;
  }
}

export function forgetConfirmKey(holdId) {
  forgetIdempotencyKey(`confirm:${holdId}`);
}

export function fetchBookings(options = {}) {
  return apiRequest('/bookings', authed(options));
}

export function fetchBooking(bookingId, options = {}) {
  return apiRequest(`/bookings/${encodeURIComponent(bookingId)}`, authed(options));
}

export function cancelBooking(bookingId, reason, options = {}) {
  const trimmed = typeof reason === 'string' ? reason.trim() : '';
  return apiRequest(`/bookings/${encodeURIComponent(bookingId)}/cancel`, {
    ...authed(options),
    method: 'POST',
    body: trimmed ? { reason: trimmed } : {},
  });
}

// API-NTF
export function fetchNotifications({ unreadOnly = false, page = 1, limit = 20 } = {}, options = {}) {
  const params = new URLSearchParams({
    unreadOnly: String(Boolean(unreadOnly)),
    page: String(page),
    limit: String(limit),
  });
  return apiRequest(`/notifications?${params.toString()}`, authed(options));
}

export function markNotificationRead(notificationId, options = {}) {
  return apiRequest(`/notifications/${encodeURIComponent(notificationId)}/read`, {
    ...authed(options),
    method: 'PATCH',
  });
}

// Display helpers shared by UI-07..UI-11
export const PLAYER_CANCEL_LEAD_MS = 3 * 60 * 60 * 1000;
export const PLAYER_BOOKING_CUTOFF_MS = 60 * 60 * 1000;

export function bookingIdOf(booking) {
  return String(booking?.bookingId ?? booking?.id ?? '');
}

export function isDirectHold(hold) {
  return Boolean(hold && (hold.isDirect === true || hold.source === 'IN_PERSON'));
}

export function toVietnamDateString(isoString) {
  const ms = Date.parse(isoString);
  if (Number.isNaN(ms)) return '';
  return new Date(ms + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

export function directBookingUrlForHold(hold) {
  const facilityId = String(hold?.facilityId ?? '').trim();
  if (!facilityId) return '/owner/direct-booking';
  const params = new URLSearchParams({ facilityId });
  const firstStart = hold?.items?.[0]?.startTime;
  const dateKey = firstStart ? toVietnamDateString(firstStart) : '';
  if (dateKey) params.set('date', dateKey);
  return `/owner/direct-booking?${params.toString()}`;
}

export function resolveActiveHoldTarget(hold) {
  if (!hold) return null;
  if (isDirectHold(hold)) {
    return {
      kind: 'DIRECT',
      url: directBookingUrlForHold(hold),
    };
  }
  return {
    kind: 'APP',
    url: `/holds/${encodeURIComponent(hold.holdId)}`,
  };
}

export function resolveHoldScreenMode(hold) {
  if (!hold) return { mode: 'LOADING', redirectUrl: null };
  if (isDirectHold(hold)) {
    return {
      mode: 'REDIRECT_DIRECT_BOOKING',
      redirectUrl: directBookingUrlForHold(hold),
    };
  }
  return { mode: 'APP_HOLD', redirectUrl: null };
}

/**
 * Coordinates Proceed-to-booking on player UI-06 while preserving owner IN_PERSON counter holds (TC-262/TC-263).
 * - Never auto-releases an active IN_PERSON hold from player UI.
 * - Releases an active APP hold first (AC-21 / TC-143) before creating the new APP hold.
 * - On multi-tab 409 ACTIVE_HOLD_EXISTS, fetches the active hold and separates DIRECT vs APP recovery.
 */
export async function executePlayerProceed({
  facilityId,
  selectedSlots,
  activeHold,
  releaseFn = releaseHold,
  createFn = createHold,
  fetchActiveFn = fetchActiveHold,
}) {
  if (activeHold && activeHold.status === 'ACTIVE') {
    if (isDirectHold(activeHold)) {
      return {
        outcome: 'DIRECT_HOLD_PRESERVED',
        activeHold,
        redirectUrl: directBookingUrlForHold(activeHold),
      };
    }
    const released = await releaseFn(activeHold.holdId);
    if (released?.status !== 'RELEASED' && released?.releaseState !== 'Released') {
      return { outcome: 'PREVIOUS_APP_RELEASE_PENDING' };
    }
  }

  const requestStartedAt = Date.now();
  try {
    const hold = await createFn(buildHoldPayload(facilityId, selectedSlots));
    return {
      outcome: 'APP_HOLD_CREATED',
      hold,
      requestStartedAt,
      responseReceivedAt: Date.now(),
    };
  } catch (error) {
    if (error?.code === 'ACTIVE_HOLD_EXISTS') {
      const latest = await fetchActiveFn().catch(() => null);
      const discovered = latest?.activeHold ?? null;
      if (discovered && isDirectHold(discovered)) {
        return {
          outcome: 'DIRECT_HOLD_DISCOVERED',
          activeHold: discovered,
          redirectUrl: directBookingUrlForHold(discovered),
          error,
        };
      }
      return {
        outcome: 'APP_HOLD_DISCOVERED',
        activeHold: discovered,
        redirectUrl: discovered ? `/holds/${encodeURIComponent(discovered.holdId)}` : null,
        error,
      };
    }
    throw error;
  }
}

/** UI derives Completed for a CONFIRMED booking whose latestEndTime has passed (STM-03); it is never stored. */
export function deriveBookingStatus(booking, serverNow) {
  if (!booking) return 'UNKNOWN';
  if (booking.status === 'CONFIRMED' && booking.latestEndTime && serverNow) {
    if (new Date(booking.latestEndTime).getTime() <= new Date(serverNow).getTime()) {
      return 'COMPLETED';
    }
  }
  return booking.status;
}

export const BOOKING_STATUS_LABELS = {
  CONFIRMED: 'Đã xác nhận',
  COMPLETED: 'Đã hoàn thành',
  CANCELLED_BY_PLAYER: 'Đã hủy bởi người chơi',
  CANCELLED_BY_OWNER: 'Đã hủy bởi chủ sân',
};

export const CANCEL_REASON_LABELS = {
  BLOCKED_PERIOD: 'Chủ sân chặn khung giờ',
  HOURS_CHANGED: 'Chủ sân thay đổi giờ hoạt động',
  COURT_DELETED: 'Chủ sân xóa sân',
};

/** Player cancellation is allowed when earliestStartTime − serverNow ≥ 3 hours (BR-09, exactly 3h allowed). */
export function canPlayerCancel(booking, serverNow) {
  if (!booking || booking.status !== 'CONFIRMED' || !booking.earliestStartTime || !serverNow) {
    return false;
  }
  const lead = new Date(booking.earliestStartTime).getTime() - new Date(serverNow).getTime();
  return lead >= PLAYER_CANCEL_LEAD_MS;
}

export function describeApiError(error, fallback = 'Không thể xử lý yêu cầu. Vui lòng thử lại.') {
  switch (error?.code) {
    case 'UNAUTHORIZED':
      return 'Bạn cần đăng nhập để tiếp tục.';
    case 'SLOT_CONFLICT':
      return 'Một hoặc nhiều khung giờ vừa được người khác giữ/đặt hoặc bị chặn. Không có khung giờ nào được giữ; vui lòng chọn lại.';
    case 'SELECTION_INVALID':
      return `Lựa chọn không hợp lệ${error.details?.reason ? ` (${error.details.reason})` : ''}. Không có khung giờ nào được giữ; vui lòng chọn lại.`;
    case 'HOLD_EXPIRED':
      return 'Thời gian giữ chỗ 5 phút đã hết. Đơn đặt sân chưa được tạo.';
    case 'ACTIVE_HOLD_EXISTS':
      return 'Bạn đang có một lượt giữ chỗ khác còn hiệu lực. Vui lòng hoàn tất hoặc hủy lượt giữ chỗ đó trước.';
    case 'HOLD_INVALID_STATE':
      return 'Lượt giữ chỗ không còn ở trạng thái hoạt động (đã được xác nhận hoặc giải phóng).';
    case 'HOLD_ALREADY_CONFIRMED':
      return 'Lượt giữ chỗ này đã được xác nhận thành đơn đặt sân nên không thể giải phóng.';
    case 'HOLD_NOT_FOUND':
      return 'Không tìm thấy lượt giữ chỗ này.';
    case 'NOT_OWNER':
      return 'Tài nguyên này thuộc về người dùng khác.';
    case 'RELEASE_FAILED':
      return 'Hệ thống chưa giải phóng xong các khung giờ. Đang tự động thử lại, vui lòng chờ.';
    case 'BOOKING_NOT_FOUND':
      return 'Không tìm thấy đơn đặt sân.';
    case 'CANCEL_DEADLINE_PASSED':
      return 'Chỉ được hủy khi còn ít nhất 3 giờ trước giờ bắt đầu sớm nhất của đơn.';
    case 'BOOKING_INVALID_STATE':
      return 'Đơn đặt sân đã bị hủy hoặc đã sử dụng nên không thể hủy nữa.';
    case 'IDEMPOTENCY_IN_FLIGHT':
      return 'Yêu cầu trước đó vẫn đang được xử lý. Vui lòng chờ giây lát rồi thử lại.';
    case 'IDEMPOTENCY_KEY_REUSED':
      return 'Yêu cầu bị trùng khóa với một lựa chọn khác. Vui lòng chọn lại.';
    default:
      return error?.message || fallback;
  }
}
