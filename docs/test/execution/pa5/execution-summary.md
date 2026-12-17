# PA5 Test Execution Summary — CourtConnect (`PA5-10` · Issue #72)

- **Coordinator:** Nguyễn Minh Trí (`@nmt1206`)
- **Reviewer:** Bùi Nguyễn Đăng Khoa (`@buikhoa130406`)
- **Verified Build Reference:** Integrated base `eebe893` / `ed4031a` (`pa5/integration`, with `#90` & `#91` merged), reconciled with `a011af1` (`#84`), `325fc16` (`#92`), and `84329c4` (`#91`) — final acceptance lock at **18/12 16:00**
- **Environment:** PostgreSQL 16.16 (`btree_gist v1.7`, dedicated `courtconnect_test`), Node.js v24.19.0 (`"type": "module"`), Jest 30.2.0, Playwright Chromium
- **Status:** **17/12 Regression Recorded** — Trí's Booking/DB regression (`TC-310–313, 318, 320–321, 327`), `TC-312` 10/10 2-player race, and `NFR-03` 10/10 real-clock hold-release timing (`317–506 ms`, max `0.506 s ≤ 5.0 s`) completed on `ed4031a`; awaiting Vĩ's final UI/load CSVs & Khoa's `TC-326` usability / real Safari checks for final **18/12 16:00** full-table lock.

---

## 1. Aggregation Rules & CSV Source Registry (PA4 §2.5.3, §2.6 & Issue #74)

- **Standardized `#74` CSV Schema:** All `case-results-*.csv` files follow the exact 10-column schema from `#74`: `case_id,level,configuration,build,tested_at,expected,actual,status,defect_url,evidence_url`.
- **Unique Must TC count:** Every TC tracing to at least one PA2 `Must` FR/UC is counted **once** by unique `case_id` (denominator = **218**). Multi-browser runs are tracked separately in `compatibility.md`.
- **Deduplication across split API/UI CSV files & across runs:** When a TC spans both API and UI (e.g., `TC-127`, `TC-140` in `case-results-booking-api.csv` + `case-results-booking-ui.csv`, or Owner TCs across `case-results-owner-api.csv` + `case-results-owner-ui.csv` + `case-results-owner-boundaries.csv`), the unique `case_id` is marked `Pass` in the summary **only when all required levels (API and E2E) have passed**. Never add raw pass counts across separate runs (e.g., do not add 40 Pass from `a011af1` with 58 Pass from `325fc16` because 7 `case_id`s overlap: `TC-101, 105–109, 153`); always deduplicate by unique `case_id` and retain the exact commit SHA per evidence row. Partial verification is tracked separately and counted as **`Not run`** in the exit criteria formula.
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
| System & Acceptance (`TC-301–327`) | `case-results-system.csv` + `case-results-owner-boundaries.csv` (`#91`) | 27 | 5 | 5 | 0 | 0 | 22 | 18.5% |
| **Total Unique TCs (Audited Baseline)** | — | **218** | **45** | **45** | **0** | **0** | **173** | **20.6%** |

> *Note:* The 5 System `Pass` cases counted above are `TC-311`, `TC-313` (Playwright E2E `eebe893` + 10 real-clock `NFR-03` samples `ed4031a`), and `TC-319`, `TC-322`, `TC-323` (`84329c4` API + Desktop Chrome `#91`). Additional `#92` (`325fc16`) and Vĩ UI/load CSV rows are tracked in Section 2.3 and will be merged into the single final count at **18/12 16:00** after level-by-level audit.

### 2.1 Partial Verification Log (API/DB Verified, Awaiting Browser/UI Half — Counted as `Not run` Above)

| TC IDs | Planned Mode (PA4) | Completed Level & Build | Missing Level | Blocking Dependency |
| --- | --- | --- | --- | --- |
| `TC-102`, `TC-142`, `TC-149`, `TC-150`, `TC-151`, `TC-152` (6 TCs) | `E2E` | API unit/integration passed (`a011af1`) | Browser E2E | Vĩ UI CSV update (`#82`) |
| `TC-127`, `TC-140` (2 TCs) | `API, E2E` | API unit/integration passed (`a011af1`) + E2E expiry (`eebe893`) | Reconcile `case-results-booking-ui.csv` | Vĩ UI CSV update (`#82`) |
| `TC-301` (1 TC) | `E2E` | Signed-in UC-05 + UC-06 Playwright passed (`eebe893`) | Match guest discovery/sign-in/reselection | Vĩ UI CSV update (`18/12`) |
| `TC-310`, `TC-312`, `TC-318`, `TC-320`, `TC-321`, `TC-327` (6 TCs) | `API + Browser` | API/DB regression **6/6 Pass** on `ed4031a` (incl. `TC-312` 10/10 2-player races) | Browser UI confirmation | Final 18/12 reconciliation |

### 2.2 Breakdown by Test Level

| Test Level | Tooling | Executed | Pass | Fail | Blocked | Build / Evidence |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| Unit | Jest 30 + Node test runner | 71 (57 API + 14 Web) | 71 | 0 | 0 | `eebe893` / `05cf312` (`npm run test:unit`) |
| Integration | Jest 30 + PostgreSQL 16.16 (`btree_gist v1.7`) | 50 (8 suites) | 50 | 0 | 0 | `eebe893` (`npm run test:integration -w @courtconnect/api`) |
| System (Playwright E2E) | Playwright Chromium (`start:e2e` + PG 16.16) | 7 (3 Smoke + 2 UC-05 + 2 UC-06) | 7 | 0 | 0 | `eebe893` (`22.9s`, `automation-results.md`) |
| Timing Probe (`NFR-03`) | Live `ReleaseJob` (`500 ms` poll) + PG 16.16 | 10 real-clock samples | 10 | 0 | 0 | `ed4031a` (`317–506 ms`, `hold-timing.md`) |
| Acceptance | 39 ACs × 4 configs + Usability (`TC-326`) | Partial (`3` owner Chrome + Azure smoke) | — | 0 | 0 | `compatibility.md`, `usability.md`, `release-smoke.md` |

### 2.3 17/12 Regression & `#92` Handoff Reconciliation (Pending Final 18/12 16:00 Full-Table Lock)

| Source / Build SHA | Scope Verified | Exact Count / Evidence | Deduplication & Remaining Scope Notes |
| --- | --- | --- | --- |
| PR `#84` (`a011af1`) | Booking API (`case-results-booking-api.csv`) | **40 Pass / 32 Not run** (72 unique `case_id`) | 7 IDs overlap with `325fc16` (`TC-101, 105–109, 153`); never double-counted |
| Khoa `#92` (`325fc16`) | Integrated Account/Discovery/Booking/Owner/System | **58 Pass, 6 Partial** (`evidence-handoff-2026-12-17.md`) | `40 + 58 - 7 overlap = 91` unique IDs across `a011af1` + `325fc16` before final level audit |
| Khoa `#91` (`84329c4` / `05cf312`) | Owner boundaries (`case-results-owner-boundaries.csv`) | **3 unique IDs (`TC-319, TC-322, TC-323`)** API + Desktop Chrome Pass | Remaining browser/mobile configs tracked in `compatibility.md` |
| Integrated `#90` (`eebe893` / `ed4031a`) | Playwright Chromium (`automation-results.md`) | **7/7 Pass (22.9s)** (3 Smoke + `TC-301, TC-311, TC-313`) | `TC-301` counted once after guest discovery/login evidence matched |
| Khoa DB Integration (`eebe893`) | `npm run test:integration -w @courtconnect/api` | **8/8 suites, 50/50 tests Pass** | API/DB level evidence on isolated PG 16.16 |
| Trí 17/12 Regression (`ed4031a`) | Booking/DB `TC-310–313, 318, 320–321, 327` + `NFR-02` + `NFR-03` | **8/8 TCs API/DB Pass**, `TC-312` **10/10 races**, `NFR-03` **10/10 real-clock samples (`317–506 ms`)** | Browser/UI half of `TC-312, 318, 320, 321, 327` & Vĩ's UI/load CSVs reconciled at 18/12 16:00 |

---

## 3. Exit Criteria Assessment (PA4 Test Plan §2.6)

| # | Exit Criterion | Target | Actual | Verdict | Notes / Exceptions |
| --- | --- | --- | --- | --- | --- |
| E1 | Must TC execution rate | 100% (`218 / 218`) | `45 / 218 (20.6%)` audited baseline (91+ unique pending 18/12 merge) | Pending | Final lock 18/12 16:00 |
| E2 | Overall pass rate (`Pass / Planned`) | ≥ 90% | `45 / 218 (20.6%)` (`100%` of executed) | Pending | — |
| E3 | Open Critical/High defects | 0 open | `0` | Pass (current) | See `defects.md` |
| E4 | Automated CI & Coverage | ≥ 2 UCs × ≥ 2 scenarios, CI unit build + coverage report | **7/7 Playwright E2E Pass** (`eebe893`) + `booking.service.js` 96.11% Stmts / 84.12% Branch | **Pass** | See `automation-results.md`, `coverage.md` |
| E5 | NFR-01–NFR-09 verified with evidence | All 9 NFRs evaluated | `NFR-03` **Pass** (`317–506 ms`), `NFR-02` API 10/10 Pass | In progress | See Section 4 |

---

## 4. Non-Functional Requirements (`NFR-01`–`NFR-09`) Evaluation

| NFR | Criterion (PA2 / PA4) | Related TCs | Measurement / Evidence | Verdict |
| --- | --- | --- | --- | --- |
| NFR-01 | Real Safari (version + device) + Chrome, desktop & mobile | `TC-301–327` | `compatibility.md` (Desktop Chrome verified; real Safari pending) | Pending |
| NFR-02 | 10 concurrent runs: 1 hold wins, 0 double bookings | `TC-118`, `TC-119`, `TC-123`, `TC-132`, `TC-133`, `TC-312` | `ed4031a` 10/10 synchronized 2-player races (`201` vs `409 SLOT_CONFLICT`, 0 double holds) + `hold-concurrency.test.js` | In progress (API/DB 10/10 met; browser `TC-312` pending) |
| NFR-03 | Confirm rejected at expiry; released ≤ 5.0 s (10 real samples) | `TC-126`, `TC-127`, `TC-137`, `TC-138`, `TC-313` | `hold-timing.md` (`ed4031a`: **10/10 real-clock samples**, min `317 ms` / avg `462 ms` / max **`506 ms` ≤ `5,000 ms`**, 10/10 late confirm `409`) + `eebe893` E2E `TC-313` | **Pass** |
| NFR-04 | 100% unauthorized guest/player/cross-owner calls rejected | `TC-017`, `TC-128`, `TC-153`, `TC-162`, `TC-240–246`, `TC-307`, `TC-308`, `TC-327` | `eebe893` 50/50 DB integration + `ed4031a` `TC-327` (`403 NOT_OWNER`) | In progress (API met; E2E pending) |
| NFR-05 | Passwords stored only as bcrypt/Argon2 hashes | `TC-011`, `TC-022` | `#80` `cb77297` (8/8 bcrypt seed) + `#88` `auth.test.js` (`eebe893`) | **Pass** |
| NFR-06 | P95 ≤ 2.0 s across 100 requests, 50 concurrent users | `TC-060`, `TC-061` | `performance.md` (awaiting Vĩ per-endpoint P95) | Pending |
| NFR-07 | ≥ 3 first-time external users complete booking ≤ 3 min | `TC-326` | `usability.md` (coordinated by Khoa) | Pending |
| NFR-08 | Owner updates visible to players on next reload | `TC-264`, `TC-270–272`, `TC-324` | `84329c4` (`TC-319` Chrome) + Vĩ UI checks pending | In progress |
| NFR-09 | In-app notifications only; no email/SMS/phone channel | `TC-275`, `TC-276`, `TC-325` | Code inspection + Khoa `TC-325` | Pending |
