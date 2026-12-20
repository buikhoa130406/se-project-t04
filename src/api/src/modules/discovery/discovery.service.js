import { ApiError } from '../../http/api-error.js';
import { createDiscoveryRepository } from './discovery.repository.js';

const MAX_PG_BIGINT = 9223372036854775807n;
const MAX_SAFE_INT_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const DECIMAL_ID_PATTERN = /^[1-9]\d{0,18}$/;
const POSITIVE_INT_PATTERN = /^[1-9]\d{0,15}$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const VN_OFFSET = '+07:00';
const SLOT_MS = 30 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function parseDecimalId(value, fieldName) {
  const raw = String(value ?? '').trim();
  if (!DECIMAL_ID_PATTERN.test(raw) || BigInt(raw) > MAX_PG_BIGINT) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      `${fieldName} must be a positive 64-bit integer string.`,
      { field: fieldName },
    );
  }
  return raw;
}

export function parsePositiveInt(value, fieldName, defaultValue) {
  if (value === undefined || value === null || value === '') return defaultValue;
  const raw = String(value).trim();
  if (!POSITIVE_INT_PATTERN.test(raw) || BigInt(raw) > MAX_SAFE_INT_BIGINT) {
    throw new ApiError(400, 'VALIDATION_ERROR', `${fieldName} must be a positive integer.`, {
      field: fieldName,
    });
  }
  return Number(raw);
}

export function parseAmenityIds(raw) {
  if (raw === undefined || raw === null || raw === '') return [];
  const items = Array.isArray(raw)
    ? raw.flatMap((part) => String(part).split(','))
    : String(raw).split(',');
  const cleaned = items.map((item) => item.trim()).filter(Boolean);
  const unique = [];
  const seen = new Set();
  for (const item of cleaned) {
    const id = parseDecimalId(item, 'amenityIds');
    if (!seen.has(id)) {
      seen.add(id);
      unique.push(id);
    }
  }
  return unique;
}

export function parseIsoDate(raw) {
  const value = String(raw ?? '').trim();
  const match = DATE_PATTERN.exec(value);
  if (!match) {
    throw new ApiError(400, 'INVALID_DATE', 'date must be a valid YYYY-MM-DD calendar date.', {
      field: 'date',
    });
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    throw new ApiError(400, 'INVALID_DATE', 'date must be a valid YYYY-MM-DD calendar date.', {
      field: 'date',
    });
  }
  return value;
}

export function getIsoDayOfWeek(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return utcDay === 0 ? 7 : utcDay;
}

export function toVietnamTimestamp(dateStr, timeStr) {
  const raw = String(timeStr);
  const hhmmss = raw.length === 5 ? `${raw}:00` : raw.slice(0, 8);
  if (hhmmss === '24:00:00') {
    const midnightStart = new Date(`${dateStr}T00:00:00${VN_OFFSET}`);
    return new Date(midnightStart.getTime() + DAY_MS);
  }
  return new Date(`${dateStr}T${hhmmss}${VN_OFFSET}`);
}

export function resolveSlotPrice(prices, slotStartMs) {
  let chosen = null;
  for (const row of prices) {
    const effectiveMs = new Date(row.effective_from).getTime();
    if (effectiveMs <= slotStartMs) {
      chosen = Number(row.amount_per_slot);
    } else {
      break;
    }
  }
  return chosen;
}

function mapEntryTypeToStatus(entryType) {
  if (entryType === 'HOLD') return 'HELD';
  if (entryType === 'BOOKING') return 'BOOKED';
  if (entryType === 'BLOCK') return 'BLOCKED';
  return 'AVAILABLE';
}

export function generateCourtSlots(dateStr, openTime, closeTime, entries, prices) {
  const openDate = toVietnamTimestamp(dateStr, openTime);
  const closeDate = toVietnamTimestamp(dateStr, closeTime);
  const slots = [];

  for (
    let startMs = openDate.getTime();
    startMs + SLOT_MS <= closeDate.getTime();
    startMs += SLOT_MS
  ) {
    const endMs = startMs + SLOT_MS;
    let status = 'AVAILABLE';
    for (const entry of entries) {
      const entryStart = new Date(entry.start_time).getTime();
      const entryEnd = new Date(entry.end_time).getTime();
      if (entryStart < endMs && entryEnd > startMs) {
        status = mapEntryTypeToStatus(entry.entry_type);
        break;
      }
    }
    slots.push({
      startTime: new Date(startMs).toISOString(),
      endTime: new Date(endMs).toISOString(),
      status,
      price: resolveSlotPrice(prices, startMs),
    });
  }
  return slots;
}

export function createDiscoveryService({ database, repository, now = () => new Date() } = {}) {
  const repo = repository ?? createDiscoveryRepository(database);

  return {
    async listFilterMetadata() {
      const { sports, amenities, districts } = await repo.listFilterMetadata();
      return {
        sports: sports.map((row) => ({ id: String(row.id), name: row.name })),
        amenities: amenities.map((row) => ({ id: String(row.id), name: row.name })),
        districts: districts.map((row) => row.district),
      };
    },

    async searchFacilities(query = {}) {
      const sportId =
        query.sportId !== undefined && query.sportId !== ''
          ? parseDecimalId(query.sportId, 'sportId')
          : null;
      const district =
        query.district !== undefined && String(query.district).trim() !== ''
          ? String(query.district).trim()
          : null;
      const keyword =
        query.keyword !== undefined && String(query.keyword).trim() !== ''
          ? String(query.keyword).trim()
          : null;
      const amenityIds = parseAmenityIds(query.amenityIds);
      const page = parsePositiveInt(query.page, 'page', 1);
      const limit = parsePositiveInt(query.limit, 'limit', 20);
      const offsetBigInt = (BigInt(page) - 1n) * BigInt(limit);
      if (offsetBigInt > MAX_SAFE_INT_BIGINT) {
        throw new ApiError(400, 'VALIDATION_ERROR', 'page offset exceeds the supported integer range.', {
          field: 'page',
        });
      }
      const offset = Number(offsetBigInt);
      const nowIso = now().toISOString();

      const { rows, total } = await repo.searchFacilities({
        sportId,
        district,
        keyword,
        amenityIds,
        limit,
        offset,
        nowIso,
      });

      return {
        items: rows.map((row) => ({
          id: String(row.id),
          name: row.name,
          address: row.address,
          district: row.district,
          sportId: String(row.sport_id),
          sportName: row.sport_name,
          amenities: row.amenities ?? [],
          minPrice:
            row.min_price === null || row.min_price === undefined ? null : Number(row.min_price),
          openTime: row.open_time ? String(row.open_time).slice(0, 5) : null,
          closeTime: row.close_time ? String(row.close_time).slice(0, 5) : null,
        })),
        total,
        page,
        limit,
      };
    },

    async getFacilityDetail(rawFacilityId) {
      const facilityId = parseDecimalId(rawFacilityId, 'facilityId');
      const facility = await repo.findFacilityById(facilityId);
      if (!facility) {
        throw new ApiError(404, 'FACILITY_NOT_FOUND', 'The requested facility does not exist.');
      }

      const { amenities, operatingHours, courts } = await repo.findFacilityRelations(
        facilityId,
        now().toISOString(),
      );

      return {
        id: String(facility.id),
        name: facility.name,
        address: facility.address,
        district: facility.district,
        description: facility.description ?? '',
        sportId: String(facility.sport_id),
        sportName: facility.sport_name,
        amenities: amenities.map((row) => ({ id: String(row.id), name: row.name })),
        operatingHours: operatingHours.map((row) => ({
          dayOfWeek: Number(row.day_of_week),
          openTime: String(row.open_time).slice(0, 5),
          closeTime: String(row.close_time).slice(0, 5),
        })),
        courts: courts.map((row) => ({
          id: String(row.id),
          name: row.name,
          status: row.status,
          currentPricePerSlot:
            row.current_price_per_slot === null || row.current_price_per_slot === undefined
              ? null
              : Number(row.current_price_per_slot),
        })),
      };
    },

    async getFacilitySchedule(rawFacilityId, rawDate) {
      const facilityId = parseDecimalId(rawFacilityId, 'facilityId');
      const dateStr = parseIsoDate(rawDate);
      const serverNow = now().toISOString();

      const exists = await repo.facilityExists(facilityId);
      if (!exists) {
        throw new ApiError(404, 'FACILITY_NOT_FOUND', 'The requested facility does not exist.');
      }

      const dayOfWeek = getIsoDayOfWeek(dateStr);
      const { hours, courts } = await repo.findScheduleDayContext(facilityId, dayOfWeek);

      if (!hours) {
        return {
          date: dateStr,
          serverNow,
          isClosed: true,
          courts: courts.map((court) => ({
            courtId: String(court.id),
            courtName: court.name,
            slots: [],
          })),
        };
      }

      const { open_time: openTime, close_time: closeTime } = hours;
      const dayStartIso = toVietnamTimestamp(dateStr, openTime).toISOString();
      const dayEndIso = toVietnamTimestamp(dateStr, closeTime).toISOString();
      const courtIds = courts.map((court) => String(court.id));

      if (courtIds.length === 0) {
        return { date: dateStr, serverNow, isClosed: false, courts: [] };
      }

      const { entries, prices } = await repo.findActiveEntriesAndPrices(
        facilityId,
        courtIds,
        dayStartIso,
        dayEndIso,
      );

      const entriesByCourt = new Map();
      for (const row of entries) {
        const key = String(row.court_id);
        if (!entriesByCourt.has(key)) entriesByCourt.set(key, []);
        entriesByCourt.get(key).push(row);
      }

      const pricesByCourt = new Map();
      for (const row of prices) {
        const key = String(row.court_id);
        if (!pricesByCourt.has(key)) pricesByCourt.set(key, []);
        pricesByCourt.get(key).push(row);
      }

      return {
        date: dateStr,
        serverNow,
        isClosed: false,
        courts: courts.map((court) => {
          const id = String(court.id);
          return {
            courtId: id,
            courtName: court.name,
            slots: generateCourtSlots(
              dateStr,
              openTime,
              closeTime,
              entriesByCourt.get(id) ?? [],
              pricesByCourt.get(id) ?? [],
            ),
          };
        }),
      };
    },
  };
}
