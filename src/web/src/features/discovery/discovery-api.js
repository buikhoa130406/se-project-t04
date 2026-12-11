import { apiRequest } from '../../lib/api-client.js';

export function fetchFacilityFilters(options = {}) {
  return apiRequest('/facilities/filters', options);
}

export function searchFacilities(filters = {}, options = {}) {
  const params = new URLSearchParams();
  if (filters.sportId) params.set('sportId', String(filters.sportId));
  if (filters.district) params.set('district', String(filters.district).trim());
  if (filters.keyword) params.set('keyword', String(filters.keyword).trim());
  if (Array.isArray(filters.amenityIds) && filters.amenityIds.length > 0) {
    params.set('amenityIds', filters.amenityIds.join(','));
  } else if (typeof filters.amenityIds === 'string' && filters.amenityIds.trim() !== '') {
    params.set('amenityIds', filters.amenityIds.trim());
  }
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));

  const queryString = params.toString();
  return apiRequest(queryString ? `/facilities?${queryString}` : '/facilities', options);
}

export function fetchFacilityDetail(facilityId, options = {}) {
  return apiRequest(`/facilities/${encodeURIComponent(facilityId)}`, options);
}

/**
 * Shared schedule reader exported for UI-05 (PA5-04 #66) and UI-06 CourtSelectionPage (PA5-06 #68).
 */
export function fetchFacilitySchedule(facilityId, date, options = {}) {
  const params = new URLSearchParams();
  if (date !== undefined && date !== null) {
    params.set('date', String(date));
  }
  return apiRequest(
    `/facilities/${encodeURIComponent(facilityId)}/schedule?${params.toString()}`,
    options,
  );
}

export const getFacilitySchedule = fetchFacilitySchedule;

export function getTodayVietnamDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

export function formatVnd(amount) {
  if (amount === null || amount === undefined) return 'Liên hệ';
  return `${Number(amount).toLocaleString('vi-VN')} ₫`;
}

export function formatTimeVn(isoString) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(isoString));
}

export function formatSlotStatusLabel(status) {
  if (status === 'AVAILABLE') return 'Trống (Available)';
  if (status === 'HELD') return 'Đang giữ (Held)';
  if (status === 'BOOKED') return 'Đã đặt (Booked)';
  return 'Không khả dụng (Unavailable)';
}

export const ISO_WEEKDAY_LABELS = {
  1: 'Thứ Hai',
  2: 'Thứ Ba',
  3: 'Thứ Tư',
  4: 'Thứ Năm',
  5: 'Thứ Sáu',
  6: 'Thứ Bảy',
  7: 'Chủ Nhật',
};
