# Automated System Test Results — UC-05 & UC-06 (`PA5-09` · Issue #71)

- **Owners:** Nguyễn Minh Trí (`@nmt1206` — Playwright config, shared fixture, smoke & 2 UC-05 scenarios), Lý Sĩ Vĩ (`@Lysivi2005` — 2 UC-06 scenarios)
- **Branch / PR:** `pa5/09-system-automation` (PR `#90`)
- **Status:** **Pre-integration Draft** — smoke negative test verified (0 false positives), all 4 system E2E scenarios (`UC-05`: `booking-hold.spec.js` by `@nmt1206` & `UC-06`: `booking-confirm.spec.js` by `@Lysivi2005`) implemented with deterministic clock, derived timestamps, and DB-constraint-safe expiry; full end-to-end execution pending merge of `#65`, `#66`, `#67`, `#68`.

---

## 1. Scenario & Traceability Matrix (2 UCs × 2 Scenarios)

| Use Case | Scenario | Related PA4 TCs | Test File | Owner | Build / Commit | Status | Evidence / Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Smoke (Negative) | Dummy server returning `<h1>Không tìm thấy trang</h1>` (200 on `/`, 404 on `/facilities` & `/facilities/1/select`) | False-positive check | `tests/e2e/smoke.spec.js` | Trí (`@nmt1206`) | PR `#90` (post-`e09b18d`) | **Verified Fail (2 failed, 1 skipped)** | Both `SMOKE-01` & `SMOKE-02` properly fail (no false positive) |
| Smoke (`#75` shell) | Bare `#75` app shell (before `#66`/`#68` merge) | App shell smoke | `tests/e2e/smoke.spec.js` | Trí (`@nmt1206`) | PR `#90` on `#75` | **`SMOKE-01` Pass; `SMOKE-02` Fail (expected)** | `SMOKE-02` correctly catches `/facilities` returning `NotFound` before `#66`/`#68` merge; `SMOKE-03` requires live API (`status=ok, database=ready`) |
| UC-05 | Valid multi-court hold (C1 18:00–19:00 + C2 19:00–20:30, 520,000 VND) & P2 sees HELD | `TC-301`, `TC-102`, `AC-13`, `AC-15`, `AC-16` | `tests/e2e/booking-hold.spec.js` | Trí (`@nmt1206`) | TBD | Not run | Pending integrated `#65` + `#66` + `#67` + `#68` |
| UC-05 | Stale selection rejected atomically when P2 takes 18:30 before Proceed | `TC-311`, `TC-115`, `AC-17`, `AC-37` | `tests/e2e/booking-hold.spec.js` | Trí (`@nmt1206`) | TBD | Not run | Timestamp derived via `vnSlotToIsoUtc(FIXTURE.date, '18:30')` |
| UC-06 | Confirm valid owned hold before expiry → Booking Confirmed (`UI-08`) | `TC-301`, `TC-125`, `TC-170`, `AC-19` | `tests/e2e/booking-confirm.spec.js` | Vĩ (`@Lysivi2005`) | TBD | Not run | Script implemented (multi-court 520,000 VND + P2 sees `BOOKED`); pending integrated `#65` + `#66` + `#67` + `#68` |
| UC-06 | Hold expiry disables Confirm, rejects late confirm, releases & allows reselection (controlled clock; real-clock NFR-03 in `hold-timing.md`) | `TC-313`, `TC-127`, `TC-137`, `TC-141`, `AC-20`, `AC-35` | `tests/e2e/booking-confirm.spec.js` | Vĩ (`@Lysivi2005`) | TBD | Not run | Script implemented using `expireHoldSafelyInDb` (shifts `created_at` & `expires_at` together); pending integrated `#65` + `#66` + `#67` + `#68` |

---

## 2. How to Run Locally (Separated Terminals — Same Dedicated Test DB)

> **Important:** API server (`DATABASE_URL`) and Playwright runner (`TEST_DATABASE_URL`) MUST target the **same dedicated test database** (`courtconnect_test`), while the Playwright runner terminal **must not inherit `DATABASE_URL`** (so `db:reset:test` never trips the safety guard or resets a different DB). Verify Vite proxy (`/api/v1`) and `E2E_API_URL` both point to the same API port (`127.0.0.1:3001`).

```powershell
# 0. One-time install at repo root (after #75 base & lockfile sync: npm ci)
npm install
npx playwright install chromium

# Terminal 1 — Start API server against the dedicated test DB + deterministic clock
$env:DATABASE_URL = "postgres://postgres:postgres@127.0.0.1:5432/courtconnect_test"
$env:JWT_SECRET = "test-jwt-secret-courtconnect-e2e"
$env:TEST_NOW = "2026-12-20T09:00:00+07:00"
$env:PORT = "3001"
npm run start:api

# Terminal 2 — Start Web dev server (Vite proxies /api/v1 -> http://127.0.0.1:3001)
npm run dev -w @courtconnect/web

# Terminal 3 — Playwright runner (TEST_DATABASE_URL = same test DB; DATABASE_URL unset)
Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
$env:TEST_DATABASE_URL = "postgres://postgres:postgres@127.0.0.1:5432/courtconnect_test"
$env:E2E_BASE_URL = "http://127.0.0.1:5173"
$env:E2E_API_URL = "http://127.0.0.1:3001/api/v1"
$env:E2E_SIMULATED_NOW = "2026-12-20T09:00:00+07:00"
$env:E2E_CHECK_API = "1"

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

## 4. Root `package.json` & Lockfile Coordination with `#75`

- Root `package.json` preserves all workspace scripts from `#75` (`dev`, `lint`, `build`, `test:unit`, `start:api`) and only adds `@playwright/test` + `test:e2e*` scripts.
- Once `#75` merges into `main`, rebase `pa5/09-system-automation` on `main`, regenerate `package-lock.json` cleanly, and verify `npm ci` from a fresh checkout before marking PR `#90` ready to merge.
