# PA5 Test Execution Summary — CourtConnect (`PA5-10` · Issue #72)

- **Coordinator:** Nguyễn Minh Trí (`@nmt1206`)
- **Reviewer:** Bùi Nguyễn Đăng Khoa (`@buikhoa130406`)
- **Candidate Build / Commit:** `pa5/05-booking-api` (synced with `#75` `pa5/01-app-ci` & `#64` `pa5/02-db-fixtures`)
- **Environment:** PostgreSQL 16.16 (`btree_gist v1.7`), Node.js v24.19.0 (`"type": "module"`), Jest 30.2.0
- **Status:** **Round-1 Framework & Booking/DB API results recorded** — Booking API (`48/72 Pass`, `24 Not run` E2E/real-clock) filled from real PostgreSQL 16.16 test runs; Account, Discovery, Owner, and System remain `Not run` until module owners submit their PR results.

---

## 1. Execution Conventions (PA4 Test Plan §2.5.3 & §2.6)

- **Unique Must TC count:** Every TC tracing to at least one PA2 `Must` FR/UC is counted **once** by unique `tc_id` (keep multi-configuration runs separate in `compatibility.md`).
- **Status definitions:** `Pass`, `Fail`, `Blocked`, `Not run`.
  - `Executed = Pass + Fail` (`Blocked` and `Not run` are **never** counted as Executed).
  - `Pass Rate = Pass / Planned` (denominator includes `Blocked` and `Not run`).
- **CSV Files by Module Owner:**
  - `case-results-account.csv` — Account (`TC-001–022`, 22 TCs) — Owner: Khoa (API) / Vĩ (UI) (`#65`)
  - `case-results-discovery.csv` — Discovery (`TC-040–061`, 22 TCs) — Owner: Vĩ (`#66`)
  - `case-results-booking-api.csv` — Booking & Hold (`TC-101–172`, 72 TCs) — Owner: Trí (`#67`) / Vĩ (`#68` UI)
  - `case-results-owner.csv` — Owner Management (`TC-201–277`, 75 TCs) — Owner: Khoa (API & UC-11–13 UI) / Vĩ (UC-09–10 UI) (`#69`, `#70`)
  - `case-results-system.csv` — System & Acceptance (`TC-301–327`, 27 TCs) — Owner: Trí & Vĩ (`#71` Playwright) / Khoa (nghiệm thu)

---

## 2. Summary by Module & Test Level

| Module / Suite | CSV File | Planned | Executed (`Pass+Fail`) | Pass | Fail | Blocked | Not run | Pass Rate (`Pass/Planned`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Account (`TC-001–022`) | `case-results-account.csv` | 22 | 0 | 0 | 0 | 0 | 22 | 0.0% |
| Discovery (`TC-040–061`) | `case-results-discovery.csv` | 22 | 0 | 0 | 0 | 0 | 22 | 0.0% |
| Booking & Hold (`TC-101–172`) | `case-results-booking-api.csv` | 72 | 48 | 48 | 0 | 0 | 24 | 66.7% |
| Owner Management (`TC-201–277`) | `case-results-owner.csv` | 75 | 0 | 0 | 0 | 0 | 75 | 0.0% |
| System & Acceptance (`TC-301–327`) | `case-results-system.csv` | 27 | 0 | 0 | 0 | 0 | 27 | 0.0% |
| **Total Unique TCs** | — | **218** | **48** | **48** | **0** | **0** | **170** | **22.0%** |

### Breakdown by Test Level

| Test Level | Tooling | Planned | Executed | Pass | Fail | Blocked | Evidence Link |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| Unit | Jest 30 (`--experimental-vm-modules`) | 19 (Booking + App) | 19 | 19 | 0 | 0 | `coverage.md` (`unit/booking.test.js` 15/15, `unit/app.test.js` 4/4) |
| Integration | Jest 30 + PostgreSQL 16.16 (`btree_gist v1.7`) | 17 (DB + Booking + Concurrency) | 17 | 17 | 0 | 0 | PR `#64`, PR `#67` (`schedule-constraints` 7/7, `booking` 5/5, `hold-concurrency` 5/5) |
| System (E2E & Load) | Playwright / Manual + k6/Autocannon | TBD | 0 | 0 | 0 | 0 | `compatibility.md` |
| Acceptance | 39 ACs × 4 configs + Usability (`TC-326`) | 156 AC checks + 3 users | 0 | 0 | 0 | 0 | `compatibility.md`, `usability.md` |

---

## 3. Exit Criteria Assessment (PA4 Test Plan §2.6)

| # | Exit Criterion | Target | Actual | Verdict | Notes / Exceptions |
| --- | --- | --- | --- | --- | --- |
| E1 | Must TC execution rate | 100% (`218 / 218`) | `48 / 218 (22.0%)` | Pending | Round-1 Booking/DB API done; awaiting Account, Discovery, Owner, System |
| E2 | Overall pass rate (`Pass / Planned`) | ≥ 90% | `48 / 218 (22.0%)` (100% of executed) | Pending | — |
| E3 | Open Critical/High defects | 0 open | `0` | Pending | See `defects.md` |
| E4 | Automated CI & Coverage | ≥ 2 UCs × ≥ 2 scenarios, CI unit build + coverage report | `booking.service.js` 96.19% Stmts / 83.14% Branch | In progress | See `coverage.md` |
| E5 | NFR-01–NFR-09 verified with evidence | All 9 NFRs evaluated | `NFR-02` API concurrency passed (10/10 runs) | Pending | See Section 4 |

---

## 4. Non-Functional Requirements (`NFR-01`–`NFR-09`) Evaluation

| NFR | Criterion (PA2 / PA4) | Related TCs | Measurement / Evidence | Verdict (`met` / `not met` / `inconclusive` / `Pending`) |
| --- | --- | --- | --- | --- |
| NFR-01 | Real Safari (version + device) + Chrome, desktop & mobile | `TC-301–327` | `compatibility.md` | Pending |
| NFR-02 | 10 concurrent runs: 1 hold wins, 0 double bookings | `TC-118`, `TC-119`, `TC-123`, `TC-132`, `TC-133` | `hold-concurrency.test.js` log | Pending |
| NFR-03 | Confirm rejected at expiry; released ≤ 5.0 s (10 real samples) | `TC-126`, `TC-127`, `TC-137`, `TC-138` | `hold-timing.md` | Pending |
| NFR-04 | 100% unauthorized guest/player/cross-owner calls rejected | `TC-017`, `TC-128`, `TC-153`, `TC-162`, `TC-240–246`, `TC-307`, `TC-308`, `TC-327` | Integration & E2E logs | Pending |
| NFR-05 | Passwords stored only as bcrypt/Argon2 hashes | `TC-011`, `TC-022` | DB query + API test | Pending |
| NFR-06 | P95 ≤ 2.0 s across 100 requests, 50 concurrent users | `TC-060`, `TC-061` | k6/Autocannon report | Pending |
| NFR-07 | ≥ 3 first-time external users complete booking ≤ 3 min | `TC-326` | `usability.md` | Pending |
| NFR-08 | Owner updates visible to players on next reload | `TC-264`, `TC-270–272`, `TC-324` | E2E logs | Pending |
| NFR-09 | In-app notifications only; no email/SMS/phone channel | `TC-275`, `TC-276`, `TC-325` | Code inspection + demo | Pending |

---

## 5. Blocked / Not Run Risk Log

| TC ID | Status | Reason / Dependency | Owner | Target Resolution Date |
| --- | --- | --- | --- | --- |
| *(Populate during execution before 15/12 and 18/12 checkpoints)* | — | — | — | — |
