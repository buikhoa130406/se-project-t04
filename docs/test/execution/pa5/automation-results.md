# Automated System Test Results — UC-05 & UC-06 (`PA5-09` · Issue #71)

- **Owners:** Nguyễn Minh Trí (`@nmt1206` — Playwright config, shared fixture, smoke & 2 UC-05 scenarios), Lý Sĩ Vĩ (`@Lysivi2005` — 2 UC-06 scenarios)
- **Branch / PR:** `pa5/09-system-automation` (PR `#90`)
- **Verified Integrated Build:** `05cf312` (`pa5/e2e-test-clock` on `pa5/integration` `325fc16` + `84329c4` shared local E2E clock) + PostgreSQL 16.16 (`courtconnect_test`, `seeds/test.sql`)
- **Status:** **7/7 Playwright E2E Passed (47.7s)** on integrated build `05cf312` (3 Smoke + 2 UC-05 + 2 UC-06) + smoke negative test verified (0 false positives).

---

## 1. Scenario & Traceability Matrix (2 UCs × 2 Scenarios + Smoke)

| Use Case | Scenario | Related PA4 TCs | Test File | Owner | Build / Commit | Status | Evidence / Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Smoke (Negative) | Dummy server returning `<h1>Không tìm thấy trang</h1>` (200 on `/`, 404 on `/facilities` & `/facilities/1/select`) | False-positive check | `tests/e2e/smoke.spec.js` | Trí (`@nmt1206`) | PR `#90` (`ad7eabd`) | **Verified Fail (2 failed, 1 skipped)** | Both `SMOKE-01` & `SMOKE-02` properly fail (0 false positives) |
| Smoke (Integrated) | `SMOKE-01` (`/`), `SMOKE-02` (`/facilities` & `/facilities/1/select`), `SMOKE-03` (`/api/v1/health` `status=ok, database=ready`) | App & API smoke | `tests/e2e/smoke.spec.js` | Trí (`@nmt1206`) | `05cf312` (`pa5/e2e-test-clock`) | **Pass (3/3: 1.3s, 2.7s, 33ms)** | Verified on integrated API + Web + PG 16.16 |
| UC-05 | Valid multi-court hold (C1 18:00–19:00 + C2 19:00–20:30, 520,000 VND) & P2 sees HELD | `TC-301`, `TC-102`, `AC-13`, `AC-15`, `AC-16` | `tests/e2e/booking-hold.spec.js` | Trí (`@nmt1206`) | `05cf312` (`pa5/e2e-test-clock`) | **Pass (17.1s)** | Verified on Chromium + `start:e2e` (`TEST_NOW=2026-12-20T09:00:00+07:00`) |
| UC-05 | Stale selection rejected atomically when P2 takes 18:30 before Proceed | `TC-311`, `TC-115`, `AC-17`, `AC-37` | `tests/e2e/booking-hold.spec.js` | Trí (`@nmt1206`) | `05cf312` (`pa5/e2e-test-clock`) | **Pass (8.5s)** | Timestamp derived via `vnSlotToIsoUtc(FIXTURE.date, '18:30')` |
| UC-06 | Confirm valid owned hold before expiry → Booking Confirmed (`UI-08`) | `TC-301`, `TC-125`, `TC-170`, `AC-19` | `tests/e2e/booking-confirm.spec.js` | Vĩ (`@Lysivi2005`) | `05cf312` (`pa5/e2e-test-clock`) | **Pass (7.3s)** | Verified exact created `bookingId`/`holdId` (520,000 VND) + P2 sees 5 `BOOKED` slots |
| UC-06 | Hold expiry disables Confirm, rejects late confirm, releases & allows reselection (controlled clock; real-clock NFR-03 in `hold-timing.md`) | `TC-313`, `TC-127`, `TC-137`, `TC-141`, `AC-20`, `AC-35` | `tests/e2e/booking-confirm.spec.js` | Vĩ (`@Lysivi2005`) | `05cf312` (`pa5/e2e-test-clock`) | **Pass (7.6s)** | Verified `409`, before/after P1 booking IDs unchanged (4 seeded bookings intact, 0 new), `released` + reselectable |

---

## 2. How to Run Locally (Separated Terminals — Same Dedicated Test DB + Shared E2E Clock)

> **Important:** Both the E2E API server (`npm run start:e2e -w @courtconnect/api` from `84329c4`) and the Playwright runner use `TEST_DATABASE_URL` pointing to the **same dedicated local `_test` database** (`courtconnect_test`), with `DATABASE_URL` **unset** in both terminals. The normal `start:api` keeps real system time; use `start:e2e` so `TEST_NOW` drives discovery availability, booking/hold deadlines, release worker, owner checks, and notifications together. Verify Vite proxy (`/api/v1`) and `E2E_API_URL` both point to the same `API_PORT` (`127.0.0.1:3001`).

```powershell
# 0. One-time install at repo root (after syncing lockfile on integrated base: npm ci)
npm ci
npx playwright install chromium

# Terminal 1 — Reset test DB and start local E2E API with shared advancing TEST_NOW clock
Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
$env:TEST_DATABASE_URL = "postgres://postgres:postgres@127.0.0.1:5432/courtconnect_test"
$env:JWT_SECRET = node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
$env:TEST_NOW = "2026-12-20T09:00:00+07:00"
$env:API_PORT = "3001"
npm run db:reset:test -w @courtconnect/api
npm run start:e2e -w @courtconnect/api

# Terminal 2 — Start Web dev server (Vite proxies /api/v1 -> http://127.0.0.1:3001)
$env:API_PORT = "3001"
npm run dev -w @courtconnect/web

# Terminal 3 — Playwright runner (same TEST_DATABASE_URL, DATABASE_URL unset, same E2E_SIMULATED_NOW)
Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
$env:TEST_DATABASE_URL = "postgres://postgres:postgres@127.0.0.1:5432/courtconnect_test"
$env:E2E_BASE_URL = "http://127.0.0.1:5173"
$env:E2E_API_URL = "http://127.0.0.1:3001/api/v1"
$env:E2E_BOOKING_DATE = "2026-12-20"
$env:E2E_SIMULATED_NOW = "2026-12-20T09:00:00+07:00"
$env:E2E_CHECK_API = "1"
$env:E2E_SKIP_WEBSERVER = "1"

npm run test:e2e:smoke
npm run test:e2e:uc05
npm run test:e2e:uc06
npm run test:e2e
```

---

## 3. Shared Fixture, Time Control & Handoff Notes for `@Lysivi2005` (UC-06)

- Reuse `tests/e2e/fixtures/booking-fixture.js`:
  - `resetTestDatabase()` — resets `TEST_DATABASE_URL` cleanly via `npm run db:reset:test -w @courtconnect/api` (strips `DATABASE_URL` in child env automatically).
  - `installTestClock(page, simulatedNowIso)` — installs Playwright's deterministic browser clock aligned with `E2E_SIMULATED_NOW` / API `TEST_NOW` so re-runs near or after `2026-12-20` afternoon never fail the 60-minute player booking cutoff.
  - `vnSlotToIsoUtc(FIXTURE.date, '18:30')` — derives UTC ISO timestamps from `FIXTURE.date` instead of hardcoding dates.
  - `signInPlayerInBrowser(page, request, FIXTURE.player1)` — signs in via `POST /api/v1/auth/login` (`#65`) or `E2E_PLAYER1_TOKEN` fallback and writes `localStorage['courtconnect.accessToken']`.
  - `createHoldViaApi(request, { token, selections })` — stages an active hold directly via `POST /api/v1/holds`.
  - `slotButton(page, courtName, startTimeVn)` — matches `CourtSelectionPage.jsx` `aria-label` format (`Court 1 18:00...`).
  - `expireHoldSafelyInDb(holdId)` — shifts both `created_at` (`-6 min`) and `expires_at` (`-1 min` from original `created_at`) together in `TEST_DATABASE_URL` so `#80`'s `CHECK (expires_at = created_at + interval '5 minutes')` is always preserved.
  - `confirmHoldViaApi(request, { token, holdId })` & `listMyBookingsViaApi(request, { token })` — verify API-level `409 HOLD_EXPIRED` / `CONFIRMED` persistence in `booking-confirm.spec.js`.
- **Controlled expiry for `TC-313` (DB constraint safe):** Do **NOT** update `expires_at` alone because `#80` enforces `CHECK (expires_at = created_at + interval '5 minutes')`. Instead, either:
  1. Advance `#67`'s injectable clock (`BookingService.setClock`) past `expires_at` (preferred), **or**
  2. Shift **both** timestamps together in a test helper (`created_at = now() - interval '6 minutes', expires_at = now() - interval '1 minute'`), preserving the 5-minute invariant.
  Real-clock 10-sample release latency (≤ 5.0 s, `NFR-03`) is tracked separately in `docs/test/execution/pa5/hold-timing.md`.

---

## 4. Root `package.json` and Lockfile

- PR #90 targets `pa5/integration` with the shared test clock from #91. The root manifest keeps the workspace scripts and adds the four Playwright scripts and `@playwright/test`.
- The lockfile preserves the integration branch dependencies and adds the three Playwright packages. Run `npm ci` from a clean checkout, then `npm run test:e2e` against the isolated database described above before integrating #90.
