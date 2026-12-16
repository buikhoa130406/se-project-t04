# PA5 Test Execution Summary — CourtConnect (`PA5-10` · Issue #72)

- **Coordinator:** Nguyễn Minh Trí (`@nmt1206`)
- **Reviewer:** Bùi Nguyễn Đăng Khoa (`@buikhoa130406`)
- **Verified Build Reference:** Commit `a011af1` (PR `#84`, `pa5/05-booking-api`) on base `#75` (`pa5/01-app-ci`) + `#64` (`pa5/02-db-fixtures`) — update to final merged `main` SHA at 15/12 & 18/12 checkpoints
- **Environment:** PostgreSQL 16.16 (`btree_gist v1.7`), Node.js v24.19.0 (`"type": "module"`), Jest 30.2.0
- **Status:** **Round-1 Framework & API-only Booking/DB results recorded** — only pure-API TCs with full evidence (`40/72`) are counted as `Pass`; E2E-only (`6` TCs) and dual `API, E2E` (`2` TCs) cases remain `Not run` until browser evidence is merged.

---

## 1. Aggregation Rules & CSV Source Registry (PA4 §2.5.3, §2.6 & Issue #74)

- **Standardized `#74` CSV Schema:** All `case-results-*.csv` files follow the exact 10-column schema from `#74`: `case_id,level,configuration,build,tested_at,expected,actual,status,defect_url,evidence_url`.
- **Unique Must TC count:** Every TC tracing to at least one PA2 `Must` FR/UC is counted **once** by unique `case_id` (denominator = **218**). Multi-browser runs are tracked separately in `compatibility.md`.
- **Deduplication across split API/UI CSV files & across runs:** When a TC spans both API and UI (e.g., `TC-127`, `TC-140` in `case-results-booking-api.csv` + `case-results-booking-ui.csv`, or Owner TCs across `case-results-owner-api.csv` + `case-results-owner-ui.csv` + `case-results-owner-boundaries.csv`), the unique `case_id` is marked `Pass` in the summary **only when all required levels (API and E2E) have passed**. Never add raw pass counts across separate runs (e.g., do not add 40 Pass from `a011af1` with 58 Pass from `325fc16` because `case_id` sets overlap); always deduplicate by unique `case_id` and retain the exact commit SHA per evidence row. Partial verification (API passed, E2E pending) is tracked separately in Section 2.1 and counted as **`Not run`** in the exit criteria formula.
- **Status definitions:** `Executed = Pass + Fail` (`Blocked` and `Not run` are never counted as Executed); `Pass Rate = Pass / Planned`.
- **Registered CSV Sources Merged via `main` / `pa5/integration`:**
  - `case-results-account.csv` — Account (`TC-001–022`, 22 TCs) — Owner: Khoa (API) / Vĩ (UI) (`#65`)
  - `case-results-discovery.csv` — Discovery (`TC-040–061`, 22 TCs) — Owner: Vĩ (`#66`)
  - `case-results-booking-api.csv` — Booking & Hold API (`TC-101–172`, 72 TCs) — Owner: Trí (`#67` / PR `#84`)
  - `case-results-booking-ui.csv` — Booking & Hold UI / E2E (`TC-1xx` UI, `TC-301/311/313`) — Owner: Vĩ (`#68` / PR `#82`)
  - `case-results-owner-api.csv` (API), `case-results-owner-ui.csv` (`#86` UI), & `case-results-owner-boundaries.csv` (`#91` `TC-319/322/323`) — Owner Management (`TC-201–277`, 75 TCs + System boundary cases) — Owner: Khoa & Vĩ (`#69`, `#70`, `#91`)
  - `case-results-system.csv` — System & Acceptance (`TC-301–327`, 27 TCs) — Owner: Trí & Vĩ (`#71` Playwright) / Khoa (acceptance)

---

## 2. Summary by Module & Test Level

| Module / Suite | Source CSV(s) | Planned (Unique) | Executed (`Pass+Fail`) | Fully Verified `Pass` | Fail | Blocked | Not run (incl. Partial) | Pass Rate (`Pass/Planned`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Account (`TC-001–022`) | `case-results-account.csv` | 22 | 0 | 0 | 0 | 0 | 22 | 0.0% |
| Discovery (`TC-040–061`) | `case-results-discovery.csv` | 22 | 0 | 0 | 0 | 0 | 22 | 0.0% |
| Booking & Hold (`TC-101–172`) | `case-results-booking-api.csv` + `case-results-booking-ui.csv` (`#82`) | 72 | 40 | 40 | 0 | 0 | 32 | 55.6% |
| Owner Management (`TC-201–277`) | `case-results-owner-api.csv` + `case-results-owner-ui.csv` (`#86`) | 75 | 0 | 0 | 0 | 0 | 75 | 0.0% |
| System & Acceptance (`TC-301–327`) | `case-results-system.csv` | 27 | 0 | 0 | 0 | 0 | 27 | 0.0% |
| **Total Unique TCs** | — | **218** | **40** | **40** | **0** | **0** | **178** | **18.3%** |

### 2.1 Partial Verification Log (API Verified, Awaiting E2E Browser Evidence — Counted as `Not run` Above)

| TC IDs | Planned Mode (PA4) | Completed Level | Missing Level | Blocking Dependency |
| --- | --- | --- | --- | --- |
| `TC-102`, `TC-142`, `TC-149`, `TC-150`, `TC-151`, `TC-152` (6 TCs) | `E2E` | API unit/integration passed (`#84`) | Browser E2E | Integrated build `#65` + `#67` + `#68` (`#82`) |
| `TC-127`, `TC-140` (2 TCs) | `API, E2E` | API unit/integration passed (`#84`) | Browser E2E | Integrated build `#65` + `#67` + `#68` (`#82`) |

### 2.2 Breakdown by Test Level

| Test Level | Tooling | Executed | Pass | Fail | Blocked | Build / Evidence |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| Unit | Jest 30 (`--experimental-vm-modules`) | 16 (Booking) | 16 | 0 | 0 | `coverage.md` (`unit/booking.test.js` 16/16 on PR `#84`) |
| Integration | Jest 30 + PostgreSQL 16.16 (`btree_gist v1.7`) | 19 (DB + Booking + Concurrency) | 19 | 0 | 0 | PR `#64` (`schedule-constraints` 7/7), PR `#84` (`booking` 7/7, `hold-concurrency` 5/5) |
| System (E2E & Load) | Playwright Chromium + k6/Autocannon | 2 (Smoke only) | 2 | 0 | 0 | PR `#71` (`smoke.spec.js` `SMOKE-01/02` passed in 4.8s); UC-05/06 pending integration |
| Acceptance | 39 ACs × 4 configs + Usability (`TC-326`) | 0 | 0 | 0 | 0 | `compatibility.md`, `usability.md` |

---

## 3. Exit Criteria Assessment (PA4 Test Plan §2.6)

| # | Exit Criterion | Target | Actual | Verdict | Notes / Exceptions |
| --- | --- | --- | --- | --- | --- |
| E1 | Must TC execution rate | 100% (`218 / 218`) | `40 / 218 (18.3%)` | Pending | 8 additional Booking TCs have API-only verification (kept as `Not run` until E2E runs) |
| E2 | Overall pass rate (`Pass / Planned`) | ≥ 90% | `40 / 218 (18.3%)` (`100%` of executed) | Pending | — |
| E3 | Open Critical/High defects | 0 open | `0` | Pending | See `defects.md` |
| E4 | Automated CI & Coverage | ≥ 2 UCs × ≥ 2 scenarios, CI unit build + coverage report | `booking.service.js` 96.11% Stmts / 84.12% Branch | In progress | See `coverage.md` |
| E5 | NFR-01–NFR-09 verified with evidence | All 9 NFRs evaluated | `NFR-02` API concurrency passed (10/10 runs) | Pending | See Section 4 |

---

## 4. Non-Functional Requirements (`NFR-01`–`NFR-09`) Evaluation

| NFR | Criterion (PA2 / PA4) | Related TCs | Measurement / Evidence | Verdict |
| --- | --- | --- | --- | --- |
| NFR-01 | Real Safari (version + device) + Chrome, desktop & mobile | `TC-301–327` | `compatibility.md` | Pending |
| NFR-02 | 10 concurrent runs: 1 hold wins, 0 double bookings | `TC-118`, `TC-119`, `TC-123`, `TC-132`, `TC-133` | `hold-concurrency.test.js` (PR `#84`, 10/10 runs passed) | In progress (API met; E2E `TC-312` pending) |
| NFR-03 | Confirm rejected at expiry; released ≤ 5.0 s (10 real samples) | `TC-126`, `TC-127`, `TC-137`, `TC-138` | `hold-timing.md` | Pending |
| NFR-04 | 100% unauthorized guest/player/cross-owner calls rejected | `TC-017`, `TC-128`, `TC-153`, `TC-162`, `TC-240–246`, `TC-307`, `TC-308`, `TC-327` | Integration & E2E logs | Pending |
| NFR-05 | Passwords stored only as bcrypt/Argon2 hashes | `TC-011`, `TC-022` | DB query + API test | Pending |
| NFR-06 | P95 ≤ 2.0 s across 100 requests, 50 concurrent users | `TC-060`, `TC-061` | k6/Autocannon report | Pending |
| NFR-07 | ≥ 3 first-time external users complete booking ≤ 3 min | `TC-326` | `usability.md` | Pending |
| NFR-08 | Owner updates visible to players on next reload | `TC-264`, `TC-270–272`, `TC-324` | E2E logs | Pending |
| NFR-09 | In-app notifications only; no email/SMS/phone channel | `TC-275`, `TC-276`, `TC-325` | Code inspection + demo | Pending |
