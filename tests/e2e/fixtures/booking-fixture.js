import { execSync } from 'node:child_process';
import crypto from 'node:crypto';

/**
 * Shared E2E Booking Fixture (PA5-09 / #71)
 * Aligned with PA4 Test Plan §2.5.2, PA5-02 (seeds/test.sql / #80), PA5-05 (#67), and PA5-06 (#68).
 * Used by both UC-05 (booking-hold.spec.js — @nmt1206) and UC-06 (booking-confirm.spec.js — @Lysivi2005).
 */

export const E2E_API_URL = process.env.E2E_API_URL || 'http://127.0.0.1:3001/api/v1';
export const ACCESS_TOKEN_STORAGE_KEY = 'courtconnect.accessToken';

/**
 * Simulated test clock (Asia/Ho_Chi_Minh, UTC+7) kept in sync with API TEST_NOW / BookingService.setClock
 * so re-runs near or after 2026-12-20 afternoon do not trip the 60-minute player booking cutoff
 * while still hitting the seeded #80 price transition on 2026-12-20 18:30+07 (100k -> 120k).
 */
export const E2E_BOOKING_DATE = process.env.E2E_BOOKING_DATE || '2026-12-20';
export const E2E_SIMULATED_NOW =
  process.env.E2E_SIMULATED_NOW || `${E2E_BOOKING_DATE}T09:00:00+07:00`;

export const FIXTURE = {
  date: E2E_BOOKING_DATE,
  simulatedNow: E2E_SIMULATED_NOW,
  facilityId: '1', // CourtConnect Center (Badminton, Thủ Đức)
  facilityName: 'CourtConnect Center',
  court1: { id: '1', name: 'Court 1' }, // 100k before 18:30, 120k from 18:30 (seeds/test.sql #80)
  court2: { id: '2', name: 'Court 2' }, // 100k flat
  expectedMultiCourtTotalVnd: '520.000', // C1 (100k + 120k) + C2 (3 x 100k) on anchor date D
  player1: {
    id: '3',
    email: 'player1@test.courtconnect.local',
    password: process.env.E2E_TEST_PASSWORD || 'TestPass123!',
    fallbackTokenEnv: 'E2E_PLAYER1_TOKEN',
  },
  player2: {
    id: '4',
    email: 'player2@test.courtconnect.local',
    password: process.env.E2E_TEST_PASSWORD || 'TestPass123!',
    fallbackTokenEnv: 'E2E_PLAYER2_TOKEN',
  },
};

/**
 * Derives an ISO-8601 UTC timestamp from a Vietnam date (YYYY-MM-DD) and local slot time (HH:MM, UTC+7).
 * Avoids hardcoding UTC timestamps in specs when FIXTURE.date changes.
 */
export function vnSlotToIsoUtc(dateYmd, hhmmVn) {
  return new Date(`${dateYmd}T${hhmmVn}:00+07:00`).toISOString();
}

/**
 * Installs a deterministic browser clock aligned with E2E_SIMULATED_NOW (and API TEST_NOW)
 * before navigating to booking pages.
 */
export async function installTestClock(page, simulatedNowIso = FIXTURE.simulatedNow) {
  await page.clock.install({ time: new Date(simulatedNowIso) });
}

/**
 * Resets the dedicated PostgreSQL test database using PA5-02's npm script.
 * Strictly requires TEST_DATABASE_URL and strips DATABASE_URL in the child env
 * so db-migrate's safety guard never rejects an inherited matching DATABASE_URL.
 */
export function resetTestDatabase() {
  if (!process.env.TEST_DATABASE_URL?.trim()) {
    throw new Error(
      'Missing TEST_DATABASE_URL. Set TEST_DATABASE_URL before running E2E tests against PostgreSQL.'
    );
  }
  const childEnv = { ...process.env };
  delete childEnv.DATABASE_URL;
  execSync('npm run db:reset:test -w @courtconnect/api', {
    stdio: 'inherit',
    env: childEnv,
  });
}

/**
 * Obtains a JWT for a seeded player via POST /api/v1/auth/login (#65),
 * or falls back to an injected token env var during pre-#65 integration.
 */
export async function obtainPlayerToken(request, player = FIXTURE.player1) {
  const envToken = process.env[player.fallbackTokenEnv]?.trim();
  if (envToken) return envToken;

  const res = await request.post(`${E2E_API_URL}/auth/login`, {
    data: { email: player.email, password: player.password },
  });
  if (!res.ok()) {
    const body = await res.text();
    throw new Error(
      `Failed to sign in ${player.email} via ${E2E_API_URL}/auth/login (${res.status()}): ${body}`
    );
  }
  const json = await res.json();
  if (!json.accessToken) {
    throw new Error(`POST /auth/login did not return accessToken for ${player.email}`);
  }
  return json.accessToken;
}

/**
 * Seeds the player's JWT into browser localStorage before navigation so UI-06..UI-11 treat
 * the browser session as authenticated (matches booking-api.js ACCESS_TOKEN_STORAGE_KEY).
 */
export async function signInPlayerInBrowser(page, request, player = FIXTURE.player1) {
  const token = await obtainPlayerToken(request, player);
  await page.addInitScript(
    ([storageKey, jwt]) => {
      globalThis.localStorage.setItem(storageKey, jwt);
    },
    [ACCESS_TOKEN_STORAGE_KEY, token]
  );
  return token;
}

/**
 * Creates a hold directly via POST /api/v1/holds (used in TC-311 to stage a competing P2 hold
 * and in UC-06 scenarios to prepare an active hold).
 */
export async function createHoldViaApi(
  request,
  { token, facilityId = FIXTURE.facilityId, selections }
) {
  const res = await request.post(`${E2E_API_URL}/holds`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Idempotency-Key': crypto.randomUUID(),
    },
    data: { facilityId: String(facilityId), selections },
  });
  if (!res.ok()) {
    const body = await res.text();
    throw new Error(`createHoldViaApi failed (${res.status()}): ${body}`);
  }
  return res.json();
}

/**
 * Helper to locate a 30-minute slot button on UI-06 (CourtSelectionPage.jsx).
 * Button aria-label format: "<courtName> <HH:MM>–<HH:MM> <statusLabel>"
 */
export function slotButton(page, courtName, startTimeVn) {
  return page.locator(`button.cc-slot-btn[aria-label^="${courtName} ${startTimeVn}"]`);
}

/**
 * Safely expires an ACTIVE hold in TEST_DATABASE_URL for TC-313 without violating
 * PA5-02 (#80) CHECK (expires_at = created_at + interval '5 minutes').
 * Shifts both created_at and expires_at backward together relative to the hold's
 * own created_at so it works under both TEST_NOW and real wall-clock runs.
 */
export async function expireHoldSafelyInDb(holdId) {
  const connectionString = process.env.TEST_DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error(
      'Missing TEST_DATABASE_URL. Set TEST_DATABASE_URL before running expireHoldSafelyInDb.'
    );
  }
  const id = String(holdId ?? '').trim();
  if (!/^[1-9]\d*$/.test(id)) {
    throw new Error(`Invalid holdId for expireHoldSafelyInDb: "${holdId}"`);
  }

  const { Client } = await import('pg');
  const client = new Client({ connectionString });
  await client.connect();
  try {
    const res = await client.query(
      `UPDATE hold
       SET created_at = created_at - interval '6 minutes',
           expires_at = created_at - interval '1 minute'
       WHERE id = $1 AND status = 'ACTIVE'
       RETURNING id, created_at, expires_at, status`,
      [id]
    );
    if (res.rowCount !== 1) {
      throw new Error(`expireHoldSafelyInDb did not find an ACTIVE hold with id=${id}`);
    }
    return res.rows[0];
  } finally {
    await client.end();
  }
}

/**
 * Calls POST /api/v1/holds/:holdId/confirm directly (returns { status, body })
 * to assert API-level rejection (e.g. 409 HOLD_EXPIRED in TC-313).
 */
export async function confirmHoldViaApi(request, { token, holdId }) {
  const res = await request.post(
    `${E2E_API_URL}/holds/${encodeURIComponent(String(holdId))}/confirm`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Idempotency-Key': crypto.randomUUID(),
      },
      data: {},
    }
  );
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status(), body };
}

/**
 * Lists the signed-in player's bookings via GET /api/v1/bookings.
 */
export async function listMyBookingsViaApi(request, { token }) {
  const res = await request.get(`${E2E_API_URL}/bookings`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok()) {
    const body = await res.text();
    throw new Error(`listMyBookingsViaApi failed (${res.status()}): ${body}`);
  }
  return res.json();
}
