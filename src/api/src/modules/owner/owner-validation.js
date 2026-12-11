import { ApiError } from '../../http/api-error.js';

export function invalid(field) {
  return new ApiError(400, 'VALIDATION_ERROR', `Invalid ${field}.`, { field });
}

export function object(input, field, keys) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some((key) => !keys.includes(key))) throw invalid(field);
  return input;
}

export function id(value, field) {
  if (typeof value !== 'string' || !/^[1-9]\d{0,18}$/.test(value) ||
      BigInt(value) > 9223372036854775807n) throw invalid(field);
  return value;
}

export function text(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw invalid(field);
  return value.trim();
}

export function timestamp(value, field) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) ||
      !Number.isFinite(Date.parse(value))) throw invalid(field);
  const calendarDate = value.slice(0, 10);
  const midnightUtc = new Date(`${calendarDate}T00:00:00Z`);
  if (midnightUtc.toISOString().slice(0, 10) !== calendarDate) throw invalid(field);

  return new Date(value).toISOString();
}

export function hours(input) {
  if (!Array.isArray(input) || input.length > 7) throw invalid('operatingHours');
  const days = new Set();
  return input.map((item) => {
    const { dayOfWeek, openTime, closeTime } = object(item, 'operatingHours', ['dayOfWeek', 'openTime', 'closeTime']);
    if (!Number.isInteger(dayOfWeek) || dayOfWeek < 1 || dayOfWeek > 7 || days.has(dayOfWeek)) {
      throw invalid('dayOfWeek');
    }
    const clock = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;
    if (typeof openTime !== 'string' || typeof closeTime !== 'string' ||
        !clock.test(openTime) || !clock.test(closeTime)) throw invalid('operatingHours');
    const start = openTime.padEnd(8, ':00');
    const end = closeTime.padEnd(8, ':00');
    if (end <= start) throw invalid('operatingHours');
    days.add(dayOfWeek);
    return { dayOfWeek, openTime: start, closeTime: end };
  });
}

export function price(input) {
  const { amountPerSlot, effectiveFrom } = object(input, 'price', ['amountPerSlot', 'effectiveFrom']);
  if (typeof amountPerSlot !== 'number' && typeof amountPerSlot !== 'string') throw invalid('amountPerSlot');
  const amount = String(amountPerSlot);
  if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(amount) || Number(amount) < 0) throw invalid('amountPerSlot');
  return { amountPerSlot: amount, effectiveFrom: timestamp(effectiveFrom, 'effectiveFrom') };
}

function amenities(input) {
  if (!Array.isArray(input)) throw invalid('amenityIds');
  return [...new Set(input.map((value) => id(value, 'amenityIds')))];
}

export function courtInput(input) {
  const { name, initialPrice } = object(input, 'court', ['name', 'initialPrice']);
  return { name: text(name, 'name'), initialPrice: price(initialPrice) };
}

const profileKeys = ['name', 'address', 'district', 'description', 'amenityIds'];

export function facilityInput(input, create = false) {
  const inputKeys = create ? [...profileKeys, 'sportId', 'operatingHours', 'courts'] : profileKeys;
  const value = object(input, 'facility', inputKeys);
  if (!Object.keys(value).length) throw invalid('facility');
  const result = {};
  for (const field of ['name', 'address', 'district']) {
    if (create || field in value) result[field] = text(value[field], field);
  }
  if ('description' in value) {
    if (value.description !== null && typeof value.description !== 'string') throw invalid('description');
    result.description = value.description?.trim() || null;
  }
  if ('amenityIds' in value) result.amenityIds = amenities(value.amenityIds);
  if (create) {
    result.sportId = id(value.sportId, 'sportId');
    result.operatingHours = hours(value.operatingHours);
    if (!Array.isArray(value.courts) || !value.courts.length) throw invalid('courts');
    result.courts = value.courts.map(courtInput);
  }
  return result;
}
