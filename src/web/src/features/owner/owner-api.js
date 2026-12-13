import { ApiRequestError, apiRequest } from '../../lib/api-client.js';

export const ACCESS_TOKEN_STORAGE_KEY = 'courtconnect.accessToken';
export const USER_STORAGE_KEY = 'courtconnect.authUser';
export const OWNER_MODE_STORAGE_KEY = 'courtconnect.ownerMode';

const MAX_PG_BIGINT = 9223372036854775807n;

export const SAMPLE_SPORTS = [
  { id: '1', name: 'Badminton' },
  { id: '2', name: 'Football' },
];

export const SAMPLE_AMENITIES = [
  { id: '1', name: 'Parking' },
  { id: '2', name: 'Showers' },
  { id: '3', name: 'Water' },
];

export const WEEKDAY_NAMES = {
  1: 'Thứ Hai',
  2: 'Thứ Ba',
  3: 'Thứ Tư',
  4: 'Thứ Năm',
  5: 'Thứ Sáu',
  6: 'Thứ Bảy',
  7: 'Chủ Nhật',
};

function createInitialSampleState() {
  return {
    nextFacilityId: 10,
    nextCourtId: 30,
    facilities: [
      {
        id: '1',
        source: 'sample',
        ownerId: '1',
        name: 'CourtConnect Center',
        address: '100 Test St',
        district: 'Thủ Đức',
        description: 'Cơ sở cầu lông mẫu (PA4 F1)',
        sportId: '1',
        sportName: 'Badminton',
        amenityIds: ['1', '2'],
        operatingHours: [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => ({
          dayOfWeek,
          openTime: '06:00',
          closeTime: '22:00',
        })),
        courts: [
          {
            id: '1',
            name: 'Court 1',
            status: 'ACTIVE',
            prices: [
              { amountPerSlot: 80000, effectiveFrom: '2026-01-01T00:00:00.000Z' },
              { amountPerSlot: 100000, effectiveFrom: '2026-12-01T00:00:00.000Z' },
              { amountPerSlot: 120000, effectiveFrom: '2026-12-20T11:30:00.000Z' },
            ],
          },
          {
            id: '2',
            name: 'Court 2',
            status: 'ACTIVE',
            prices: [{ amountPerSlot: 100000, effectiveFrom: '2026-01-01T00:00:00.000Z' }],
          },
        ],
      },
      {
        id: '3',
        source: 'sample',
        ownerId: '1',
        name: 'North Badminton Club',
        address: '300 Test St',
        district: 'Thủ Đức',
        description: 'Chi nhánh thứ hai của Owner One (PA4 F3)',
        sportId: '1',
        sportName: 'Badminton',
        amenityIds: ['3'],
        operatingHours: [1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
          dayOfWeek,
          openTime: '06:00',
          closeTime: '22:00',
        })),
        courts: [
          {
            id: '5',
            name: 'North Court 1',
            status: 'ACTIVE',
            prices: [{ amountPerSlot: 90000, effectiveFrom: '2026-01-01T00:00:00.000Z' }],
          },
        ],
      },
    ],
  };
}

let sampleState = createInitialSampleState();
let realSessionState = { accountKey: '', facilities: [] };

export function resetSampleOwnerStore() {
  sampleState = createInitialSampleState();
  realSessionState = { accountKey: '', facilities: [] };
}

export function getAccessToken() {
  try {
    return globalThis.localStorage?.getItem(ACCESS_TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function getStoredOwnerUser() {
  try {
    const raw = globalThis.localStorage?.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function getOwnerAccountScopeKey() {
  const token = getAccessToken() ?? '';
  const userId = getStoredOwnerUser()?.id ?? '';
  return `${token}|${userId}`;
}

export function clearRealSessionFacilities() {
  realSessionState = { accountKey: getOwnerAccountScopeKey(), facilities: [] };
}

function ensureRealAccountScope() {
  const currentKey = getOwnerAccountScopeKey();
  if (realSessionState.accountKey !== currentKey) {
    realSessionState = { accountKey: currentKey, facilities: [] };
  }
}

export function parseOwnerId(value, fieldName = 'facilityId') {
  const raw = String(value ?? '').trim();
  if (!/^[1-9]\d{0,18}$/.test(raw) || BigInt(raw) > MAX_PG_BIGINT) {
    throw new ApiRequestError(400, {
      code: 'VALIDATION_ERROR',
      message: `Mã ${fieldName} phải là số nguyên dương hợp lệ.`,
      details: { field: fieldName },
    });
  }
  return raw;
}

export function buildOwnerToolPath(basePath, facilityId) {
  const raw = String(facilityId ?? '').trim();
  if (!raw) return basePath;
  return `${basePath}?facilityId=${encodeURIComponent(raw)}`;
}

export function signInSampleOwner() {
  clearRealSessionFacilities();
  try {
    globalThis.localStorage?.setItem(ACCESS_TOKEN_STORAGE_KEY, 'sample-jwt.1.FACILITY_OWNER');
    globalThis.localStorage?.setItem(
      USER_STORAGE_KEY,
      JSON.stringify({
        id: '1',
        name: 'Owner One',
        email: 'owner1@test.courtconnect.local',
        phone: '0900000002',
        role: 'FACILITY_OWNER',
      }),
    );
    globalThis.localStorage?.setItem(OWNER_MODE_STORAGE_KEY, 'sample');
  } catch {
    // Storage unavailable.
  }
}

export function isSampleOwnerMode() {
  try {
    if (import.meta?.env?.VITE_OWNER_MODE === 'sample') return true;
  } catch {
    // Ignore outside Vite.
  }
  try {
    const mode = globalThis.localStorage?.getItem(OWNER_MODE_STORAGE_KEY);
    if (mode === 'api') return false;
    if (mode === 'sample') return true;
    const token = getAccessToken();
    if (token && !token.startsWith('sample-jwt.')) return false;
    return true;
  } catch {
    return true;
  }
}

export function setSampleOwnerMode(enabled) {
  clearRealSessionFacilities();
  try {
    globalThis.localStorage?.setItem(OWNER_MODE_STORAGE_KEY, enabled ? 'sample' : 'api');
  } catch {
    // Storage unavailable.
  }
}

function authed(options = {}) {
  return { ...options, token: options.token ?? getAccessToken() ?? undefined };
}

function cloneFacilityView(facility) {
  return {
    ...facility,
    amenityIds: [...(facility.amenityIds ?? [])],
    operatingHours: (facility.operatingHours ?? []).map((hour) => ({ ...hour })),
    courts: (facility.courts ?? []).map((court) => ({
      ...court,
      prices: [...(court.prices ?? [])].sort(
        (a, b) => new Date(a.effectiveFrom).getTime() - new Date(b.effectiveFrom).getTime(),
      ),
    })),
  };
}

export function listSampleFacilities() {
  return sampleState.facilities.map((facility) =>
    cloneFacilityView({ ...facility, source: 'sample' }),
  );
}

export function listRealSessionFacilities() {
  ensureRealAccountScope();
  return realSessionState.facilities.map((facility) =>
    cloneFacilityView({ ...facility, source: 'real' }),
  );
}

export function listOwnerFacilitiesForMode({ sample = isSampleOwnerMode() } = {}) {
  return sample ? listSampleFacilities() : listRealSessionFacilities();
}

function upsertRealFacility(normalized) {
  ensureRealAccountScope();
  const clean = { ...normalized, id: String(normalized.id), source: 'real' };
  const idx = realSessionState.facilities.findIndex((item) => item.id === clean.id);
  if (idx >= 0) {
    realSessionState.facilities[idx] = clean;
  } else {
    realSessionState.facilities.push(clean);
  }
  return cloneFacilityView(clean);
}

function requireRealSelectedFacility(facilityId, options = {}) {
  ensureRealAccountScope();
  if (options.facilitySource === 'sample') {
    throw new ApiRequestError(400, {
      code: 'VALIDATION_ERROR',
      message: 'Không được gửi cơ sở mẫu sang API thật. Hãy tải hoặc tạo cơ sở thật trước.',
    });
  }
  const id = parseOwnerId(facilityId, 'facilityId');
  const found = realSessionState.facilities.find((item) => item.id === id);
  if (!found) {
    throw new ApiRequestError(400, {
      code: 'VALIDATION_ERROR',
      message: 'Chưa chọn cơ sở thật đã xác minh. Vui lòng nhập mã cơ sở để tải chi tiết hoặc tạo cơ sở mới.',
    });
  }
  return found;
}

export function normalizeRealFacilityPayload(raw) {
  const id = String(raw?.id ?? '');
  const amenityIds = Array.isArray(raw?.amenityIds)
    ? raw.amenityIds.map(String)
    : Array.isArray(raw?.amenities)
      ? raw.amenities.map((item) => String(typeof item === 'object' ? item.id : item))
      : [];
  const sportName =
    raw?.sportName ||
    SAMPLE_SPORTS.find((sport) => sport.id === String(raw?.sportId))?.name ||
    `Môn #${raw?.sportId ?? ''}`;

  const courts = (raw?.courts ?? []).map((court) => {
    let prices = [];
    if (Array.isArray(court.prices)) {
      prices = court.prices;
    } else if (court.initialPrice) {
      prices = [
        {
          amountPerSlot: Number(court.initialPrice.amountPerSlot),
          effectiveFrom: court.initialPrice.effectiveFrom || '2026-01-01T00:00:00.000Z',
        },
      ];
    } else if (court.currentPricePerSlot !== null && court.currentPricePerSlot !== undefined) {
      prices = [
        {
          amountPerSlot: Number(court.currentPricePerSlot),
          effectiveFrom: '2026-01-01T00:00:00.000Z',
        },
      ];
    }
    return {
      id: String(court.id),
      name: court.name,
      status: court.status ?? 'ACTIVE',
      prices,
    };
  });

  return {
    id,
    source: 'real',
    name: raw?.name ?? '',
    address: raw?.address ?? '',
    district: raw?.district ?? '',
    description: raw?.description ?? '',
    sportId: String(raw?.sportId ?? ''),
    sportName,
    amenityIds,
    operatingHours: (raw?.operatingHours ?? []).map((row) => ({
      dayOfWeek: Number(row.dayOfWeek),
      openTime: String(row.openTime ?? '').slice(0, 5),
      closeTime: String(row.closeTime ?? '').slice(0, 5),
    })),
    courts,
  };
}

export async function loadRealOwnerFacility(rawFacilityId, options = {}) {
  const facilityId = parseOwnerId(rawFacilityId, 'facilityId');
  const detail = await apiRequest(
    `/facilities/${encodeURIComponent(facilityId)}`,
    authed(options),
  );
  return upsertRealFacility(normalizeRealFacilityPayload(detail));
}

export function normalizePriceInput(input) {
  const rawAmount = input?.amountPerSlot;
  if (rawAmount === '' || rawAmount === null || rawAmount === undefined) {
    throw new ApiRequestError(400, {
      code: 'VALIDATION_ERROR',
      message: 'Giá mỗi slot không được để trống.',
      details: { field: 'amountPerSlot' },
    });
  }
  const amountText = String(rawAmount).trim();
  if (!/^-?\d+(?:\.\d{1,2})?$/.test(amountText)) {
    throw new ApiRequestError(400, {
      code: 'VALIDATION_ERROR',
      message: 'Giá mỗi slot phải là số hợp lệ.',
      details: { field: 'amountPerSlot' },
    });
  }
  const numeric = Number(amountText);
  if (!Number.isFinite(numeric) || numeric < 0) {
    throw new ApiRequestError(400, {
      code: 'VALIDATION_ERROR',
      message: 'Giá mỗi slot phải lớn hơn hoặc bằng 0.',
      details: { field: 'amountPerSlot' },
    });
  }

  const rawEffective = String(input?.effectiveFrom ?? '').trim();
  const parsedTime = Date.parse(rawEffective);
  if (!rawEffective || Number.isNaN(parsedTime)) {
    throw new ApiRequestError(400, {
      code: 'VALIDATION_ERROR',
      message: 'Thời điểm hiệu lực phải là ngày giờ hợp lệ.',
      details: { field: 'effectiveFrom' },
    });
  }

  return {
    amountPerSlot: numeric,
    effectiveFrom: new Date(parsedTime).toISOString(),
  };
}

export function validateOperatingHours(operatingHours) {
  if (!Array.isArray(operatingHours) || operatingHours.length > 7) {
    throw new ApiRequestError(400, {
      code: 'VALIDATION_ERROR',
      message: 'Giờ hoạt động không hợp lệ.',
      details: { field: 'operatingHours' },
    });
  }
  const seenDays = new Set();
  const clockRegex = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  return operatingHours.map((row) => {
    const dayOfWeek = Number(row.dayOfWeek);
    if (!Number.isInteger(dayOfWeek) || dayOfWeek < 1 || dayOfWeek > 7 || seenDays.has(dayOfWeek)) {
      throw new ApiRequestError(400, {
        code: 'VALIDATION_ERROR',
        message: 'Thứ trong tuần phải từ 1 đến 7 và không trùng lặp.',
        details: { field: 'dayOfWeek' },
      });
    }
    seenDays.add(dayOfWeek);
    const openTime = String(row.openTime ?? '').slice(0, 5);
    const closeTime = String(row.closeTime ?? '').slice(0, 5);
    if (!clockRegex.test(openTime) || !clockRegex.test(closeTime) || closeTime <= openTime) {
      throw new ApiRequestError(400, {
        code: 'VALIDATION_ERROR',
        message: 'Giờ đóng cửa phải sau giờ mở cửa.',
        details: { field: 'operatingHours' },
      });
    }
    return { dayOfWeek, openTime, closeTime };
  });
}

export function validateCreateFacilityInput(input) {
  const name = String(input?.name ?? '').trim();
  const address = String(input?.address ?? '').trim();
  const district = String(input?.district ?? '').trim();
  const sportId = String(input?.sportId ?? '').trim();
  if (!name) {
    throw new ApiRequestError(400, {
      code: 'VALIDATION_ERROR',
      message: 'Tên cơ sở không được để trống.',
      details: { field: 'name' },
    });
  }
  if (!address) {
    throw new ApiRequestError(400, {
      code: 'VALIDATION_ERROR',
      message: 'Địa chỉ cơ sở không được để trống.',
      details: { field: 'address' },
    });
  }
  if (!district) {
    throw new ApiRequestError(400, {
      code: 'VALIDATION_ERROR',
      message: 'Quận / khu vực không được để trống.',
      details: { field: 'district' },
    });
  }
  parseOwnerId(sportId, 'sportId');

  const operatingHours = validateOperatingHours(input?.operatingHours);
  if (!Array.isArray(input?.courts) || input.courts.length === 0) {
    throw new ApiRequestError(400, {
      code: 'VALIDATION_ERROR',
      message: 'Cơ sở phải có ít nhất 1 sân khi tạo mới.',
      details: { field: 'courts' },
    });
  }

  const courtNames = new Set();
  const courts = input.courts.map((court) => {
    const courtName = String(court?.name ?? '').trim();
    if (!courtName) {
      throw new ApiRequestError(400, {
        code: 'VALIDATION_ERROR',
        message: 'Tên sân không được để trống.',
        details: { field: 'courts' },
      });
    }
    const lower = courtName.toLowerCase();
    if (courtNames.has(lower)) {
      throw new ApiRequestError(400, {
        code: 'VALIDATION_ERROR',
        message: `Tên sân "${courtName}" bị trùng trong cùng cơ sở.`,
        details: { field: 'courts' },
      });
    }
    courtNames.add(lower);
    return {
      name: courtName,
      initialPrice: normalizePriceInput(court.initialPrice),
    };
  });

  const amenityIds = [...new Set((input?.amenityIds ?? []).map((item) => parseOwnerId(item, 'amenityIds')))];
  const payload = {
    name,
    address,
    district,
    sportId,
    amenityIds,
    operatingHours,
    courts,
  };
  if (
    input?.description !== undefined &&
    input.description !== null &&
    String(input.description).trim() !== ''
  ) {
    payload.description = String(input.description).trim();
  }
  return payload;
}

export function describeOwnerError(error, fallback = 'Không thể thực hiện thao tác chủ sân.') {
  switch (error?.code) {
    case 'UNAUTHORIZED':
      return 'Bạn cần đăng nhập bằng tài khoản Chủ sân để thực hiện thao tác này.';
    case 'NOT_FACILITY_OWNER':
      return 'Tài khoản này không có quyền quản lý cơ sở này (yêu cầu chủ sở hữu).';
    case 'FACILITY_NOT_FOUND':
      return 'Không tìm thấy cơ sở thể thao.';
    case 'COURT_NOT_FOUND':
      return 'Không tìm thấy sân đang hoạt động.';
    case 'VALIDATION_ERROR':
      return error.message || 'Dữ liệu nhập chưa hợp lệ hoặc bị trùng tên.';
    default:
      return error?.message || fallback;
  }
}

export async function createOwnerFacility(input, options = {}) {
  const payload = validateCreateFacilityInput(input);
  const useSample = options.sample ?? isSampleOwnerMode();
  if (useSample) {
    const sport = SAMPLE_SPORTS.find((item) => item.id === payload.sportId);
    if (!sport) {
      throw new ApiRequestError(400, {
        code: 'VALIDATION_ERROR',
        message: 'Môn thể thao không tồn tại.',
      });
    }
    const created = {
      id: String(sampleState.nextFacilityId++),
      source: 'sample',
      ownerId: '1',
      name: payload.name,
      address: payload.address,
      district: payload.district,
      description: payload.description ?? '',
      sportId: payload.sportId,
      sportName: sport.name,
      amenityIds: payload.amenityIds,
      operatingHours: payload.operatingHours,
      courts: payload.courts.map((court) => ({
        id: String(sampleState.nextCourtId++),
        name: court.name,
        status: 'ACTIVE',
        prices: [court.initialPrice],
      })),
    };
    sampleState.facilities.push(created);
    return {
      ...created,
      courts: created.courts.map((c) => ({
        id: c.id,
        name: c.name,
        initialPrice: c.prices[0],
      })),
    };
  }

  const created = await apiRequest('/owner/facilities', {
    ...authed(options),
    method: 'POST',
    body: payload,
  });
  upsertRealFacility(
    normalizeRealFacilityPayload({
      ...payload,
      ...created,
      courts: (created?.courts ?? []).map((court, idx) => ({
        ...court,
        initialPrice: court.initialPrice ?? payload.courts[idx]?.initialPrice,
      })),
    }),
  );
  return created;
}

export async function updateOwnerFacility(facilityId, patch, options = {}) {
  const body = {};
  if ('name' in patch) {
    const name = String(patch.name ?? '').trim();
    if (!name) {
      throw new ApiRequestError(400, {
        code: 'VALIDATION_ERROR',
        message: 'Tên cơ sở không được để trống.',
      });
    }
    body.name = name;
  }
  if ('address' in patch) {
    const address = String(patch.address ?? '').trim();
    if (!address) {
      throw new ApiRequestError(400, {
        code: 'VALIDATION_ERROR',
        message: 'Địa chỉ không được để trống.',
      });
    }
    body.address = address;
  }
  if ('district' in patch) {
    const district = String(patch.district ?? '').trim();
    if (!district) {
      throw new ApiRequestError(400, {
        code: 'VALIDATION_ERROR',
        message: 'Khu vực không được để trống.',
      });
    }
    body.district = district;
  }
  if ('description' in patch) {
    body.description =
      patch.description === null || String(patch.description).trim() === ''
        ? null
        : String(patch.description).trim();
  }
  if ('amenityIds' in patch) {
    body.amenityIds = [
      ...new Set((patch.amenityIds ?? []).map((item) => parseOwnerId(item, 'amenityIds'))),
    ];
  }

  const useSample = options.sample ?? isSampleOwnerMode();
  if (useSample) {
    const target = sampleState.facilities.find((item) => item.id === String(facilityId));
    if (!target) {
      throw new ApiRequestError(404, {
        code: 'FACILITY_NOT_FOUND',
        message: 'Không tìm thấy cơ sở.',
      });
    }
    Object.assign(target, {
      ...body,
      description: 'description' in body ? (body.description ?? '') : target.description,
    });
    return { ...target, description: target.description || null };
  }

  const realTarget = requireRealSelectedFacility(facilityId, options);
  const updated = await apiRequest(`/owner/facilities/${encodeURIComponent(realTarget.id)}`, {
    ...authed(options),
    method: 'PATCH',
    body,
  });
  Object.assign(realTarget, {
    ...body,
    description: 'description' in body ? (body.description ?? '') : realTarget.description,
  });
  return updated;
}

export async function addOwnerCourt(facilityId, courtInput, options = {}) {
  const name = String(courtInput?.name ?? '').trim();
  if (!name) {
    throw new ApiRequestError(400, {
      code: 'VALIDATION_ERROR',
      message: 'Tên sân không được để trống.',
    });
  }
  const initialPrice = normalizePriceInput(courtInput?.initialPrice);
  const body = { name, initialPrice };

  const useSample = options.sample ?? isSampleOwnerMode();
  if (useSample) {
    const facility = sampleState.facilities.find((item) => item.id === String(facilityId));
    if (!facility) {
      throw new ApiRequestError(404, {
        code: 'FACILITY_NOT_FOUND',
        message: 'Không tìm thấy cơ sở.',
      });
    }
    if (
      facility.courts.some((c) => c.status === 'ACTIVE' && c.name.toLowerCase() === name.toLowerCase())
    ) {
      throw new ApiRequestError(400, {
        code: 'VALIDATION_ERROR',
        message: 'Tên sân đã tồn tại trong cơ sở này.',
      });
    }
    const court = {
      id: String(sampleState.nextCourtId++),
      name,
      status: 'ACTIVE',
      prices: [initialPrice],
    };
    facility.courts.push(court);
    return { id: court.id, name: court.name, initialPrice };
  }

  const realTarget = requireRealSelectedFacility(facilityId, options);
  const created = await apiRequest(
    `/owner/facilities/${encodeURIComponent(realTarget.id)}/courts`,
    {
      ...authed(options),
      method: 'POST',
      body,
    },
  );
  realTarget.courts.push({
    id: String(created.id),
    name: created.name ?? name,
    status: 'ACTIVE',
    prices: [initialPrice],
  });
  return created;
}

export async function renameOwnerCourt(facilityId, courtId, rawName, options = {}) {
  const name = String(rawName ?? '').trim();
  if (!name) {
    throw new ApiRequestError(400, {
      code: 'VALIDATION_ERROR',
      message: 'Tên sân mới không được để trống.',
    });
  }
  const cleanCourtId = parseOwnerId(courtId, 'courtId');
  const useSample = options.sample ?? isSampleOwnerMode();
  if (useSample) {
    const facility = sampleState.facilities.find((item) => item.id === String(facilityId));
    if (!facility) {
      throw new ApiRequestError(404, {
        code: 'FACILITY_NOT_FOUND',
        message: 'Không tìm thấy cơ sở.',
      });
    }
    const court = facility.courts.find(
      (item) => item.id === cleanCourtId && item.status === 'ACTIVE',
    );
    if (!court) {
      throw new ApiRequestError(404, {
        code: 'COURT_NOT_FOUND',
        message: 'Không tìm thấy sân.',
      });
    }
    if (
      facility.courts.some(
        (c) => c.id !== court.id && c.status === 'ACTIVE' && c.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      throw new ApiRequestError(400, {
        code: 'VALIDATION_ERROR',
        message: 'Tên sân đã tồn tại trong cơ sở này.',
      });
    }
    court.name = name;
    return { id: court.id, name: court.name };
  }

  const realTarget = requireRealSelectedFacility(facilityId, options);
  const updated = await apiRequest(
    `/owner/facilities/${encodeURIComponent(realTarget.id)}/courts/${encodeURIComponent(cleanCourtId)}`,
    {
      ...authed(options),
      method: 'PATCH',
      body: { name },
    },
  );
  const targetCourt = realTarget.courts.find((item) => item.id === cleanCourtId);
  if (targetCourt) targetCourt.name = updated?.name ?? name;
  return updated;
}

export async function updateCourtPrice(facilityId, courtId, priceInput, options = {}) {
  const cleanCourtId = parseOwnerId(courtId, 'courtId');
  const body = normalizePriceInput(priceInput);
  const useSample = options.sample ?? isSampleOwnerMode();
  if (useSample) {
    const facility = sampleState.facilities.find((item) => item.id === String(facilityId));
    if (!facility) {
      throw new ApiRequestError(404, {
        code: 'FACILITY_NOT_FOUND',
        message: 'Không tìm thấy cơ sở.',
      });
    }
    const court = facility.courts.find(
      (item) => item.id === cleanCourtId && item.status === 'ACTIVE',
    );
    if (!court) {
      throw new ApiRequestError(404, {
        code: 'COURT_NOT_FOUND',
        message: 'Không tìm thấy sân.',
      });
    }
    court.prices = court.prices.filter((p) => p.effectiveFrom !== body.effectiveFrom);
    court.prices.push(body);
    court.prices.sort(
      (a, b) => new Date(a.effectiveFrom).getTime() - new Date(b.effectiveFrom).getTime(),
    );
    return {
      courtId: court.id,
      amountPerSlot: body.amountPerSlot,
      effectiveFrom: body.effectiveFrom,
    };
  }

  const realTarget = requireRealSelectedFacility(facilityId, options);
  const updated = await apiRequest(
    `/owner/facilities/${encodeURIComponent(realTarget.id)}/courts/${encodeURIComponent(cleanCourtId)}/price`,
    {
      ...authed(options),
      method: 'PUT',
      body,
    },
  );
  const targetCourt = realTarget.courts.find((item) => item.id === cleanCourtId);
  if (targetCourt) {
    targetCourt.prices = (targetCourt.prices ?? []).filter(
      (p) => p.effectiveFrom !== body.effectiveFrom,
    );
    targetCourt.prices.push(body);
  }
  return updated;
}

export function formatVnd(amount) {
  if (amount === null || amount === undefined) return 'Chưa có giá';
  return `${Number(amount).toLocaleString('vi-VN')} ₫`;
}

export function getEffectiveCurrentPrice(prices = [], nowMs = Date.now()) {
  let latest = null;
  for (const row of prices) {
    const ts = new Date(row.effectiveFrom).getTime();
    if (ts <= nowMs) {
      latest = row.amountPerSlot;
    }
  }
  return latest ?? prices[0]?.amountPerSlot ?? null;
}
