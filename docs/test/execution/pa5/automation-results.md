# Automated System Test Results — UC-05 & UC-06 (`PA5-09` · Issue #71)

- **Owners:** Nguyễn Minh Trí (`@nmt1206` — Playwright config, shared fixture, smoke & 2 UC-05 scenarios), Lý Sĩ Vĩ (`@Lysivi2005` — 2 UC-06 scenarios)
- **Branch:** `pa5/09-system-automation`
- **Status:** **Config, fixture, smoke & UC-05 scripts ready** — full integrated run pending merge of `#65` (Auth), `#67` (Booking API), and `#68` (Player UI).

---

## 1. Scenario & Traceability Matrix (2 UCs × 2 Scenarios)

| Use Case | Scenario | Related PA4 TCs | Test File | Owner | Build / Commit | Status | Evidence Link |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Smoke | App shell, `/facilities`, `/facilities/1/select` render cleanly | Smoke | `tests/e2e/smoke.spec.js` | Trí (`@nmt1206`) | `pa5/09-system-automation` (2026-12-13) | **Pass** (`SMOKE-01`, `SMOKE-02` passed in 4.8s; `SMOKE-03` skipped without live API) | PR `#71` screenshot |
| UC-05 | Valid multi-court hold (C1 18:00–19:00 + C2 19:00–20:30, 520,000 VND) & P2 sees HELD | `TC-301`, `TC-102`, `AC-13`, `AC-15`, `AC-16` | `tests/e2e/booking-hold.spec.js` | Trí (`@nmt1206`) | TBD | Not run | — |
| UC-05 | Stale selection rejected atomically when P2 takes 18:30 before Proceed | `TC-311`, `TC-115`, `AC-17`, `AC-37` | `tests/e2e/booking-hold.spec.js` | Trí (`@nmt1206`) | TBD | Not run | — |
| UC-06 | Confirm valid owned hold before expiry → Booking Confirmed (`UI-08`) | `TC-301`, `TC-125`, `AC-19` | `tests/e2e/booking-confirm.spec.js` | Vĩ (`@Lysivi2005`) | TBD | Pending (`#71` Vĩ) | — |
| UC-06 | Hold expiry disables Confirm, rejects late confirm, releases & allows reselection (controlled clock; real-clock NFR-03 in `hold-timing.md`) | `TC-313`, `TC-127`, `TC-137`, `AC-20`, `AC-35` | `tests/e2e/booking-confirm.spec.js` | Vĩ (`@Lysivi2005`) | TBD | Pending (`#71` Vĩ) | — |

---

## 2. How to Run Locally

```powershell
# 1. Install dependencies & Chromium browser once at repo root
npm install
npx playwright install chromium

# 2. Start integrated API + Web (or run in separate terminals with TEST_DATABASE_URL)
$env:TEST_DATABASE_URL = "postgres://postgres:postgres@127.0.0.1:5432/courtconnect_test"
npm run dev

# 3. Run smoke test or full E2E suite in another terminal
$env:TEST_DATABASE_URL = "postgres://postgres:postgres@127.0.0.1:5432/courtconnect_test"
npm run test:e2e:smoke
npm run test:e2e:uc05
npm run test:e2e
```

---

## 3. Shared Fixture & Handoff Notes for `@Lysivi2005` (UC-06)

- Reuse `tests/e2e/fixtures/booking-fixture.js`:
  - `resetTestDatabase()` — resets `TEST_DATABASE_URL` cleanly via `npm run db:reset:test -w @courtconnect/api`.
  - `signInPlayerInBrowser(page, request, FIXTURE.player1)` — signs in via `POST /api/v1/auth/login` (`#65`) or `E2E_PLAYER1_TOKEN` fallback and writes `localStorage['courtconnect.accessToken']`.
  - `createHoldViaApi(request, { token, selections })` — stages an active hold directly via `POST /api/v1/holds`.
  - `slotButton(page, courtName, startTimeVn)` — matches `CourtSelectionPage.jsx` `aria-label` format (`Court 1 18:00...`).
- For controlled expiry in `TC-313`, coordinate with `#67`'s injectable clock (`BookingService.setClock`) or back-dated hold fixture (`expires_at = clock_timestamp() - interval '1 second'`) rather than waiting 5 real minutes. Real-clock 10-sample release latency (≤ 5.0 s, `NFR-03`) is tracked separately in `docs/test/execution/pa5/hold-timing.md`.
