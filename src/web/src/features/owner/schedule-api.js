import { apiRequest } from '../../lib/api-client.js';

export const localTime = value => new Date(value).toLocaleTimeString('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit',
});
export const money = amount => Number(amount).toLocaleString('vi-VN') + ' ₫';

export function ownerRequest(path, options = {}) {
  const token = localStorage.getItem('courtconnect.accessToken');
  return apiRequest(path, { ...options, token });
}

export function ownerAction(facilityId, action, body, key) {
  return ownerRequest('/owner/facilities/' + facilityId + '/' + action, {
    method: 'POST', body, headers: key ? { 'Idempotency-Key': key } : {},
  });
}

export function message(error) {
  const errors = {
    UNAUTHORIZED: 'Vui lòng đăng nhập lại.',
    NOT_OWNER: 'Bạn không quản lý cơ sở này.',
    NOT_FACILITY_OWNER: 'Chỉ chủ sân được thực hiện thao tác này.',
    AFFECTED_HOLDS_ACTIVE: 'Có lượt giữ chỗ đang hoạt động. Đợi giải phóng rồi xem trước lại.',
    BLOCK_DEADLINE_PASSED: 'Chỉ có thể khóa giờ trước ít nhất 24 giờ.',
    BOOKING_TOO_SOON: 'Có đơn bắt đầu trong vòng 24 giờ. Hãy chọn khoảng khác.',
    SLOT_CONFLICT: 'Khung giờ vừa được đặt. Vui lòng tải lại lịch.',
    HOLD_EXPIRED: 'Đã hết thời gian giữ chỗ. Vui lòng tải lại lịch.',
    IDEMPOTENCY_IN_FLIGHT: 'Yêu cầu đang xử lý. Vui lòng thử lại sau ít giây.',
  };
  return errors[error.code] ?? error.message;
}

export function toggleSlot(selected, courtId, slot) {
  const existing = selected.filter(item => item.courtId === courtId);
  const others = selected.filter(item => item.courtId !== courtId);
  const index = existing.findIndex(item => item.startTime === slot.startTime);
  if (index >= 0) return others.concat(existing.slice(0, index));
  const range = [...existing, { ...slot, courtId }].sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
  if (range.some((item, i) => i > 0 && Date.parse(range[i - 1].endTime) !== Date.parse(item.startTime))) {
    throw new Error('Chọn các khung giờ liên tiếp trên cùng một sân.');
  }
  return others.concat(range);
}

export function selections(items) {
  const groups = new Map();
  for (const { courtId, startTime } of items) {
    if (!groups.has(courtId)) groups.set(courtId, []);
    groups.get(courtId).push(startTime);
  }
  return Array.from(groups, ([courtId, slotStartTimes]) => ({ courtId, slotStartTimes }));
}
