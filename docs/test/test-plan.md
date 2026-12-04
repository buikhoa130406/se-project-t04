# Test Plan — CourtConnect · PA4 Section 2

| Item | Content |
| --- | --- |
| Project / team | CourtConnect — sports court search, booking and management system · Team T04 |
| Assignee / reviewer | Nguyễn Minh Trí (@nmt1206) / @buikhoa130406 |
| Version | v1.1 — revised after the review of Issue #43 (v1.0) |
| Inputs | PA2 SRS (submitted), PA3 Software Design (submitted), PA3 traceability, design guide, PA4 template, Working Agreement |
| Scope of this document | Test strategy and shared conventions only. PA4 designs the tests; no test has been executed and no result is claimed (results belong to PA5) |
| TC ID ranges | Account/Discovery TC-001–099 (#46) · Booking TC-101–199 (#44) · Owner TC-201–299 (#47) · System/Acceptance TC-301–399 (#48) |

---

## 2.1. Test Objectives and Scope

### 2.1.1 Objectives

| # | Objective | Measurable criterion | Source |
| --- | --- | --- | --- |
| M1 | Verify the 32 Must FRs and trace every other PA2 requirement | Each of the 32 FR (the only items PA2 labels Must), 9 NFR, 16 BR, 13 UC and 39 AC traced to at least one TC in the traceability matrix; NFR, BR, UC and AC coverage is reported separately from the Must FRs | PA2 §5–§7, §9 |
| M2 | No double booking under contention | 10 independent concurrent runs: each run yields exactly 1 successful hold and 0 duplicate bookings | NFR-02, AC-18, ADR-002, DB-CON-01 |
| M3 | Five-minute hold and timely release | Confirmation succeeds only while `serverNow < expiresAt` (`createdAt + 5 min`); rejected at or after that instant; release completed within 5.0 s after expiry | NFR-03, BR-01, BR-07, DB-BV-02/03 |
| M4 | All-or-nothing atomicity | One conflicting or invalid slot ⇒ 0 slots held, full rollback, no residual rows | BR-05, FR-13, FR-32, DB-ATOM-02 |
| M5 | Server-side authorization | Guest, player and other-owner attempts on out-of-scope operations rejected in 100% of the cases tried | NFR-04, AC-06, AC-07, ADR-003 |
| M6 | Passwords stored only as hashes | Database inspection finds no plain-text password | NFR-05, DB-TBL-01 |
| M7 | Performance, compatibility, usability | P95 ≤ 2.0 s (100 requests, 50 concurrent users); AC-01–39 pass on Chrome and Safari in desktop and mobile layouts; ≥ 3 first-time players finish within 3 min | NFR-06, NFR-01, NFR-07 |
| M8 | Verify PA3 design constraints | `DB-CON-01..09`, `DB-ATOM-02..06`, `DB-BV-01..10`, `API-01/HOLD/BOOK/OWN/NTF` exercised by integration tests | PA3 §3.7, §4, §5 |
| M9 | Safe request replay (idempotency) | Same key + same payload ⇒ original result, no second effect; same key + different payload ⇒ 422 `IDEMPOTENCY_KEY_REUSED`; in progress ⇒ 409 `IDEMPOTENCY_IN_FLIGHT` | PA3 API-01 |

### 2.1.2 In scope

| Feature | Use cases | Main requirements (PA2) | Testing notes |
| --- | --- | --- | --- |
| F01 Accounts and authorization | UC-01, UC-02 | FR-01, FR-03, FR-23, FR-24; NFR-04, NFR-05; BR-10, BR-14 | Registration/login, guest selects slots then must log in and re-select, RBAC, hash inspection |
| F02 Search and filter | UC-03 | FR-04, FR-05; NFR-06, NFR-07; BR-14 | Filter by sport, area, amenity without login; P95 measurement |
| F03 Court details and availability | UC-04 | FR-06, FR-07, FR-08; NFR-06, NFR-08; BR-03, BR-14 | Effective price per slot, 30-minute slot states |
| F04 Booking and booking management | UC-05, UC-06, UC-07, UC-08 | FR-02, FR-09–FR-16, FR-23, FR-25–FR-28, FR-30–FR-32; NFR-02, NFR-03, NFR-07, NFR-09; BR-01–BR-09, BR-14–BR-16 | Highest risk: 5-minute hold, atomicity, concurrency, release ≤ 5 s, reload, heartbeat, 3-hour cancellation |
| F05 Owner schedule management | UC-09–UC-13 | FR-03, FR-10–FR-12, FR-17–FR-22, FR-27, FR-29, FR-30; NFR-04, NFR-08, NFR-09; BR-10–BR-13, BR-16 | 24-hour block/change rules, waiting for holds, preview and `expectedBookingIds`, in-person booking exempt from the 60-minute cutoff |

PA2 assigns the priority Must to the 32 FRs only. NFR, BR, UC and AC carry no Must label in PA2; they are in scope because each of them must be traced to at least one TC (M1) and each NFR must receive a verdict (2.6). In this plan the "Must scope" means the TCs that trace to at least one of the 32 FRs; the traceability and coverage of NFR, BR, UC and AC are reported separately.

### 2.1.3 Out of scope and reasons

| Item | Reason |
| --- | --- |
| Online payment, deposits | Excluded by PA2 (BR-15) and PA3 CON-05; nothing to test |
| Native iOS/Android apps | PA2 and PA3 require a responsive web application only (NFR-01, ASR-G8, CON-02) |
| Reviews, chat, team matching, tournaments | Not required by PA2 and excluded by PA3 CON-05 |
| Email/SMS/phone notifications | NFR-09, BR-16: in-app notifications only; the test only checks that no external channel exists |
| Unblocking or editing blocked periods | Not in the PA3 design (`DB-CON-08`: blocks stay active) |
| Deep penetration testing, load above 50 users | No corresponding NFR; beyond the course scope |
| Execution results and pass/fail reports | PA5; PA4 designs the tests and records no assumed results |

---

## 2.2. Test Levels

The table states the **strategy** (what is tested, by whom, with what). Writing scripts and running them is PA5 work. Responsibilities are **proposals**, to be confirmed by the team and recorded in the Issues.

| Level | Target | Responsible (proposal, by business module) | Approach / tools | PA5 implementation task |
| --- | --- | --- | --- | --- |
| Unit | Business logic per module: auth/RBAC and discovery filters (Khôi); booking, hold, confirm, cancel, price split, idempotency, ReleaseJob (Trí); owner schedule change, direct hold, notification (Vĩ). Time boundaries 30 min/60 min/3 h/24 h/5 min and STM-01–03 | Module owner as listed, regardless of who designs the system-level cases | Jest, mocked repositories, injectable clock (`now`) | Write unit tests; run in CI; report statement and branch coverage |
| Integration | REST API `/api/v1/*`, JWT/RBAC, `Idempotency-Key` (`api_request_result`), PostgreSQL transactions and row locks, GiST constraint (23P01), deadlock 40P01, ReleaseJob, heartbeat | Module owner as above | Jest + Supertest on real PostgreSQL 16 (`btree_gist`); `Promise.all` for concurrency | Provision test DB, seed fixtures, run in CI |
| System | End-to-end flows on React + Express + PostgreSQL (UI-01–UI-15), responsive layouts, load | Khôi (#48) with cross-feature support from the module owners | Playwright (proposed, to be confirmed), k6/Autocannon for NFR-06, manual checks | Run E2E and load tests, store evidence |
| Acceptance | 39 AC (AC-01–AC-39) and first-time-user experience (NFR-07) | Khôi (#48); Khoa checks AC mapping in the traceability matrix (#45) | AC-to-TC matrix; observe ≥ 3 first-time players | Run the acceptance session, record measurements |

Tech baseline: React – Node.js/Express – PostgreSQL 16 (CON-01); Linux cloud for integration and demo (CON-02); CI: GitHub Actions (Jest on every push/PR).

**Minimum PA5 expectations used by this plan** (confirmed against the PA5 template in the review of Issue #43): at least 2 use cases × 2 automated scenarios; a unit-test coverage report (statement and branch); a CI build that runs the unit tests. The 80% line-coverage figure in 2.4 is a team proposal, not a PA2 threshold. E2E scenarios are agreed with #48.

---

## 2.3. Test Types

| Type | Purpose | Requirements / AC | Approach (design) | Expected TC group |
| --- | --- | --- | --- | --- |
| Functional | Main, alternate and exception flows of the 13 UC; PA3 error codes (table below) | FR-01–FR-32; AC-01–AC-39 | UC-based, EP, BVA, decision table, state transition | 001–299 |
| Concurrency and atomicity | No duplicate booking, no partial hold, no stuck deadlock | NFR-02; AC-17, AC-18, AC-37; DB-ATOM-03 | `Promise.all` ≥ 2 requests on one slot, 10 independent runs; overlapping multi-court selections | 1xx, 3xx |
| Hold, recovery and presence | Reload keeps remaining time; heartbeat; early release; restart | NFR-03; FR-25, FR-26; AC-22, AC-23 | `GET /holds/active`, `POST /holds/:id/heartbeat`; simulate missing heartbeat and process restart | 1xx |
| Idempotency | Safe replay, no duplicate effect | PA3 API-01; FR-10, FR-11 | Same key, different payload, simultaneous requests | 1xx, 2xx |
| Performance and timing | Search/availability P95; release latency | NFR-03, NFR-06 | k6/Autocannon (100 requests, 50 users) for NFR-06; `released_at − expires_at` for NFR-03 | 0xx (NFR-06), 1xx (NFR-03) |
| Security and authorization | 401/403 rejection, password hashing | NFR-04, NFR-05; AC-06, AC-07, AC-36 | Wrong-role and other-owner tokens; inspect `password_hash` | 0xx, 1xx, 2xx |
| Compatibility and accessibility | Chrome and Safari; desktop and mobile layouts; contrast 4.5:1, keyboard | NFR-01; UI-ACC-01 | Real browsers (see 2.5.1); Playwright WebKit as a supplement only | 3xx |
| Usability | ≥ 3 first-time players finish within 3 min | NFR-07 | Observation with a stopwatch, search → confirmation, already logged in | 3xx |
| Data freshness and notifications | Owner changes visible on next load; in-app only | NFR-08, NFR-09; AC-32 | Owner changes, player reloads; confirm no email/SMS capability | 2xx (primary), 1xx (player-side history) |
| Regression | Detect reintroduced defects | All automated TCs | Jest in GitHub Actions; smoke test before each submission | All |

### PA3 response codes used as expected results

| Response | Meaning | Main TC group |
| --- | --- | --- |
| 422 `SELECTION_INVALID` | Invalid selection: facility, consecutiveness, opening hours, 60-minute cutoff, inactive court | 1xx |
| 409 `SLOT_CONFLICT` (with `conflictedSlots`) | Slot conflict or no longer valid; includes 23P01 and 40P01 mapping | 1xx, 2xx |
| 409 `HOLD_EXPIRED` | Confirm at or after `expiresAt`; no booking created | 1xx, 2xx |
| 404 `HOLD_NOT_FOUND`, 404 `BOOKING_NOT_FOUND` | Resource does not exist | 1xx |
| 403 `NOT_OWNER` / `NOT_FACILITY_OWNER` | Resource belongs to another user/facility | 0xx, 1xx, 2xx |
| 503 `RELEASE_FAILED` | Release failed; UI-07 stays on the screen | 1xx |
| 422 `CANCEL_DEADLINE_PASSED` | Cancellation less than 3 hours before the earliest start | 1xx |
| 409 `BOOKING_INVALID_STATE` | Booking already cancelled or already used | 1xx |
| 409 `AFFECTED_BOOKINGS_CHANGED` | Affected booking set changed between preview and apply | 2xx |
| 422 `IDEMPOTENCY_KEY_REUSED`, 409 `IDEMPOTENCY_IN_FLIGHT` | Key reused with a different payload / request in progress | 1xx, 2xx |

### Non-functional requirements (NFR) verification

A test counts as verifying an NFR only when its result is compared with the PA2 threshold and a pass/fail verdict is recorded; "measured" is not a verdict.

| NFR | How it is verified | PA2 pass threshold | Owning TC group |
| --- | --- | --- | --- |
| NFR-01 Compatibility | Run AC-01–AC-39 on Chrome and Safari, in desktop and mobile layouts | All AC pass on all four combinations | 3xx (#48) |
| NFR-02 Booking consistency | Concurrent requests on one slot, 10 runs | Each run: exactly 1 hold acquired, 0 duplicate bookings | 1xx (#44) |
| NFR-03 Hold duration | Expiry boundary, reload, release measurement with the heartbeat kept until expiry, 10 samples | Confirm rejected at expiry; release ≤ 5.0 s | 1xx (#44) |
| NFR-04 Authorization | Guest, player, other owner against owner functions | 100% rejected; public information still accessible | 0xx, 1xx, 2xx |
| NFR-05 Passwords | Database inspection | Only hashes stored | 0xx (#46) |
| NFR-06 Performance | 100 search/availability requests, 50 concurrent users | P95 ≤ 2.0 s | 0xx (#46); 3xx supports cross-feature scenarios |
| NFR-07 Usability | ≥ 3 first-time players, already logged in | All finish within 3 min without help | 3xx (#48) |
| NFR-08 Data freshness | Owner change, then player reload | Change shown on the next load | 2xx (#47) |
| NFR-09 In-app notifications | Inspect configuration; player opens the application after a cancellation | In-app only; no email/SMS function | 2xx (#47: TC-275, TC-276) |

---

## 2.4. Test Design Techniques

| Technique | Applied to | Why | Detailed document |
| --- | --- | --- | --- |
| Requirements / UC-based | Every UC; each FR/AC has ≥ 1 TC | Coverage and traceability | Group traceability tables |
| Equivalence partitioning (EP) | Email/phone/password, filters, selection shapes (1/many courts, 1/many facilities), `Idempotency-Key`, roles | Large input domains grouped by behaviour | `test-design/booking.md` §3.1 |
| Boundary value analysis (BVA) | 8 vs 7 characters; :00/:30 slots; 60 min; 5-minute hold; 5 s release; 3 h cancellation; 24 h block | PA2 states exact limits ("exactly 3 hours is allowed", "exactly 24 hours is allowed") | `test-design/booking.md` §3.1 |
| Decision table | Hold creation, confirmation, cancellation, hold release/reload/heartbeat/restart, idempotency, owner schedule change | Many combined conditions; each feasible rule has ≥ 1 TC | `test-design/booking.md` §3.2 |
| State transition | STM-01 (hold), STM-02 (slot), STM-03 (booking) | Detect invalid transitions | `test-design/booking.md` §3.3 |
| Unit coverage | Price split, validation, time calculations | Proposal: ≥ 80% lines for the core business modules; statement and branch coverage reported. Team proposal, not a PA2 threshold | Jest coverage report |

### Technique-to-feature mapping

| Feature | EP | BVA | Decision table | State transition | Concurrency |
| --- | :-: | :-: | :-: | :-: | :-: |
| F01 Accounts | ✔ | ✔ | ✔ | — | — |
| F02 Search | ✔ | — | — | — | — |
| F03 Availability | ✔ | — | — | ✔ | — |
| F04 Booking | ✔ | ✔ | ✔ | ✔ | ✔ |
| F05 Owner | ✔ | ✔ | ✔ | ✔ | ✔ |

### Business criteria versus design parameters

Business criteria and NFR thresholds decide pass/fail. PA3 design parameters are target values to be confirmed by measurement.

| Topic | Business criterion / NFR (PA2) | Design parameter (PA3) | How tested |
| --- | --- | --- | --- |
| Hold duration | At most 5 minutes, no extension (BR-01, FR-31) | `expiresAt = createdAt + 5 min`; confirm valid only if `clock_timestamp() < expires_at` (DB-BV-02, DB-ATOM-04) | BVA at 4:59.999 / 5:00.000 |
| Release after expiry | ≤ 5 seconds (NFR-03) | ReleaseJob polls ≤ 1 s (DB-BV-03) | Measure `released_at − expires_at`, 10 samples, with the heartbeat kept until expiry |
| Early release when the tab is closed or the connection is lost | Best-effort early detection, not guaranteed (FR-26, AC-23) | Heartbeat every **10 s**; early release attempt after **30 s** without heartbeat; after a process restart the original 5-minute expiry applies | Simulate missing heartbeat below/above 30 s; restart. Measured and reported **separately in the FR-26 group** (TC-144–147), not mixed into the NFR-03 samples |
| Reload (F5) | Keeps the remaining time, does not reset (FR-25) | `GET /holds/active`; heartbeat immediately after recovery; `beforeunload/pagehide` do not release the hold | See "Time-based tests" below |
| Release state in the UI | Confirm rejected immediately at expiry; re-selection allowed after release (FR-14) | EXPIRED/Releasing → RELEASED/Released; EXPIRED/ReleaseFailed on error or > 5 s after expiry | Check each state on UI-07 |
| Holds per user | PA2 sets no limit | `DB-CON-02`: one ACTIVE hold per user | Dedicated TC in Booking; open point because PA2 is silent |

### Time-based tests: fake clock versus real measurement

| Need | Method | Reason |
| --- | --- | --- |
| Boundaries of 60 min, 5 min (hold), 3 h, 24 h | Injected clock (`now`) at unit and integration level, to the millisecond | Reproducible; independent of wall-clock time |
| Release latency ≤ 5.0 s (NFR-03) | **Real** measurement on the demo environment, **10 independent samples**, each waiting for a real expiry, using DB timestamps `released_at − expires_at` (not a fake clock). The test keeps sending a heartbeat every 10 s until `expiresAt`, so a missing heartbeat cannot trigger an early release inside these samples. Early release caused by a missing heartbeat is a different measurement and is reported separately in the FR-26 group (TC-144–147). Because `DB-CON-02` allows one ACTIVE hold per user, run the 10 samples in parallel with 10 test accounts, or sequentially (about 50 minutes plus release time) | The measure must reflect the real ReleaseJob |
| Reload (F5) | The reload keeps the same hold with the same fixed `expiresAt`. Expected remaining time = `expiresAt − serverNow` at the moment of reload. Tolerance: displayed remaining time within ≤ 2 s of that expected value (not compared with the number shown before the reload) | A reload takes time; the check must follow the server expiry |
| Consistency with Booking (#44) | Same approach as `test-design/booking.md` §2.2 and §3.4.3 | One method across groups |

---

## 2.5. Test Environment and Test Data

### 2.5.1 Environment (to be confirmed by the team)

| Item | Proposal / baseline | Status |
| --- | --- | --- |
| Server OS | Linux cloud for integration tests and demo (CON-02); Nginx serves the React build and proxies the API to the Node.js process (C4-DEP). PA3 names no distribution; proposal: an Ubuntu LTS release | Version to be confirmed |
| Runtime | Node.js with a **single** Express process; ReleaseJob polls ≤ 1 s; presence map held in process memory (PA3 API-HOLD). PA3 names no Node.js version; proposal: a supported LTS release | Version to be confirmed |
| Database | PostgreSQL 16 with the `btree_gist` extension; `timestamptz` (UTC); opening hours interpreted in `Asia/Ho_Chi_Minh` | Per PA3 §5 (`API-01`, `DB-TBL-06`, `DB-CON-01`) |
| Test/demo hardware | The machine(s) used for the demo and load test are recorded in the PA5 evidence (CPU, RAM, disk, OS). Proposed minimum for the demo server: 4 vCPU, 8 GB RAM, SSD storage (assumption) | Awaiting team confirmation of the actual machine |
| Browsers | Chrome: current stable release, exact version recorded at run time. Safari: real Safari on macOS and on iOS (record macOS/iOS and Safari versions and the device model). Playwright WebKit is **a supplement only**; it does not replace the Safari verdict for NFR-01 | Devices to be confirmed |
| Layouts / devices | Desktop 1440×900; mobile 390×844 (Chrome device emulation plus a real iPhone) | Per template and `UI-ACC-01` |
| If no real Safari/iPhone is available | State the limitation in the PA5 report; NFR-01 stays "not concluded" for Safari; do not infer a pass from WebKit alone | Risk R4 |
| Tools | Jest, Supertest, Playwright (proposed), k6/Autocannon, GitHub Actions | Playwright/k6 to be confirmed |
| Time zone and clock | API/DB in ISO-8601 UTC; opening hours and UI in `Asia/Ho_Chi_Minh`; boundary tests use an injectable clock; hold expiry is checked with `clock_timestamp()` (not `now()`); avoid real `sleep` except for NFR-03 sampling | Mandatory |
| Idempotency table | `api_request_result` keeps results ≥ 24 h; reset between TCs in the fixture | Per PA3 API-01 |

### 2.5.2 Accounts and sample data (synthetic; no real data)

PA2 and PA3 define no sample accounts or facility names; this table is defined by the Test Plan for all test groups. Only the price example (VND 100,000 → 120,000 from 18:30) comes from the PA3 §5 "Price example" paragraph (price splitting at hold creation, DB-ATOM-02; snapshot NE-4). Status: shared in Issue #43; awaiting confirmation from #44, #46, #47 and #48.

| Entity | Sample value | Purpose |
| --- | --- | --- |
| Owner 1 | `owner1@test.courtconnect.local` — facility #1 "CourtConnect Center" (badminton, Thủ Đức, 06:00–22:00 `Asia/Ho_Chi_Minh`; parking, showers) | Owner flows |
| Courts of facility #1 | Court 1: VND 100,000/30 min before 18:30, VND 120,000/30 min from 18:30; Court 2: VND 100,000/30 min | Price split, multi-court |
| Owner 2 | `owner2@test.courtconnect.local` — facility #2 "Eastside Arena" | 403 for another owner |
| Players | `player1@test.courtconnect.local`, `player2@test.courtconnect.local` | Booking, contention |
| Guest | Session without login | Guest flows |
| Passwords/tokens | Generated in the fixture; never committed | Security |

### 2.5.3 Shared test case conventions (short version shared with the team)

| Item | Convention |
| --- | --- |
| TC ID | Unique across the project; ranges per group (Account/Discovery 001–099, Booking 101–199, Owner 201–299, System/Acceptance 301–399); a range need not be used up |
| Naming | Action + Function + Condition, e.g. `Verify <action> <function> <condition>` (English in the submitted documents) |
| TC list columns | ID · Title · Req./UC · Technique · Priority · Automated? (planned) |
| Detailed cases | Add Preconditions · Test data · Test steps · Expected result · Postconditions; **Actual result is filled in PA5 only**. The template expects 15–20 detailed cases for the whole team (18 is the plan, not an exact requirement); the full TC list is not limited |
| Test priority (Critical/High/Medium/Low) | Classifies the importance of a **test case**; it is not the PA2 requirement priority. PA2 marks the 32 FRs as Must; a Medium or Low test case (input validation, exception flow) can still verify a Must FR, and an NFR, BR or AC is covered regardless of a Must label. Critical: violation of NFR-02/04/05 or data loss; High: main Must function; Medium/Low: secondary paths |
| Data reset | Each TC builds its own fixture; rollback/`TRUNCATE` after each TC; fixed seed from 2.5.2; separate test database, never real data |
| Dates and times | Test date `D` is simulated; relative points (`D 18:00`, `now + 60m`); independent of the real run date |
| Time measurement | DB clock `clock_timestamp()` with `expires_at` / `released_at`, millisecond precision; repeat 10 times and report max and P95 (see "Time-based tests" in 2.4) |
| Reload tolerance | See "Time-based tests" in 2.4 |
| Traceability | Each TC lists FR/NFR/BR/UC and AC; each feasible decision-table rule has ≥ 1 TC. TC IDs go into the new matrix `docs/test/traceability.md` (#45); the submitted PA3 file `docs/design/traceability.md` is not edited |
| Open points | Recorded in the Issue and reported early; business rules and baselines are not changed by the test authors |

---

## 2.6. Entry and Exit Criteria

PA2 assigns the priority Must to the 32 FRs, so "test cases for Must requirements" means every planned TC that traces to at least one of the 32 FRs. NFR, BR, UC and AC are traced and reported separately (see 2.1.2 and M1). Test priority (Critical/High/Medium/Low) is a separate classification.

| Type | Criterion | Verified by |
| --- | --- | --- |
| Entry | Build deployed to the test environment, with API `/api/v1/*` and UI-01–UI-15 | Smoke test passes |
| Entry | Smoke test passes 100% | CI report |
| Entry | Sample data (2.5.2) and the clock control are ready | Seed can be re-run |
| Entry | Test cases approved by the reviewer | PA4 review complete |
| Exit | 100% of the test cases traced to the 32 Must FRs are executed; Blocked and Not-run are listed in the statistics and never counted as executed | PA5 report |
| Exit | Pass rate ≥ 90% (template suggestion; the group threshold is to be confirmed on Issue #43) | PA5 report |
| Exit | No open Critical or High **defects** (severity, see 2.7) | Defect Issue list |
| Exit | Each NFR has a recorded pass/fail verdict against its PA2 threshold (NFR-01, 02, 03, 06, 07 at least); "measured" alone is not a pass | PA5 report, logs, screenshots |
| Exit | Evidence stored for each executed TC without secrets | Issue/PR links |
| Additional proposal (not in the template) | 100% of Critical-priority test cases pass. Reason: Critical TCs cover NFR-02, NFR-04, NFR-05 and data-loss scenarios, where a single failure is unacceptable even if the overall rate is ≥ 90% | To be accepted or dropped by @buikhoa130406 |
| Suspension | Smoke test fails, DB cannot be reset, or a Critical defect blocks many TCs | Decision by Khoa |
| Resumption | Blocking defect fixed and smoke test passes again | CI report |

Definitions for PA5 reporting:

| Term | Definition |
| --- | --- |
| Pass rate | Passed TCs ÷ all planned TCs in scope. Blocked and Not-run TCs stay in the denominator. The PA5 statistics always show the counts of Executed, Passed, Failed, Blocked and Not-run |
| Executed | TC run to a Pass or Fail verdict |
| Blocked / Not-run | Counted as not executed. Each needs a reason and a linked Issue. The exit criterion "100% executed" holds only if there are none, or if Khoa accepts each as a recorded exception in the Issue. An accepted exception is recorded separately (reason, Issue link, who accepted) and the report shows the **actual execution rate** next to any adjusted figure |

---

## 2.7. Defect Management

Severity describes technical impact; priority describes the order and deadline of the fix. They are recorded separately in the defect Issue.

| Severity | Definition | Example |
| --- | --- | --- |
| Critical | System crash, data loss, **double booking** (NFR-02), plain-text password (NFR-05), authorization bypass (NFR-04) | Two bookings on one slot |
| High | A main Must function fails and no workaround exists | Hold not created or not released within 5 s; wrong 3-hour cancellation rule |
| Medium | Minor deviation with a workaround | Unclear error message; countdown deviates by more than 2 s after reload |
| Low | Cosmetic issue with no effect on the flow | Typo, misaligned layout |

| Fix priority | Meaning | Decided by |
| --- | --- | --- |
| P1 | Fix immediately; blocks testing or exit | Khoa with the TC owner |
| P2 | Fix before the final regression run | Khoa with the TC owner |
| P3 | Fix if time allows | Khoa with the TC owner |

Severity and priority may differ (for example, a Low-severity typo on the demo landing screen can be P2 before the demonstration).

| Item | Convention |
| --- | --- |
| Where | GitHub Issue of repository `se-project-t04`, labels `defect` + severity + priority |
| Required content | TC ID, environment, payload/log, steps to reproduce, expected vs actual result |
| Secrets | Never paste passwords, tokens, keys or personal data; mask them in logs and screenshots |
| Life cycle | New → Confirmed → In progress → Fixed → Verified → Closed (or Rejected with reason) |
| Baseline conflicts / open points | Separate Issue; business rules are not changed by testers |

---

## 2.8. Schedule, Responsibilities and Tools

Each task has its own pull request (Trí owns #43 and #44, Khôi owns #46 and #48). Each member keeps one personal AI usage log `docs/ai-usage/PA4/<student-ID>-<name>.md`; to avoid branch conflicts it is committed on one branch and updated for the other task.

| Activity | Date | Responsible (proposal) | Tools | Output / evidence |
| --- | --- | --- | --- | --- |
| Share the short convention (2.5.3) | On receiving the task | Trí | GitHub Issue | Comment on #43 |
| Progress checkpoint | 30/11/2026 | All | Issue #45 | Draft, evidence links, missing parts. Decisions (for example PA5 assignment) are recorded only when minutes exist |
| Technical deliverables of 4.1.1–4.1.6 (one PR each) | By 23:00 on 02/12/2026 | Trí (#43, #44), Khoa (#45 matrix draft), Khôi (#46, #48), Vĩ (#47) | Markdown, GitHub PR | `docs/test/test-plan.md`, `test-design/*.md`, `test-cases/*.md` |
| Traceability matrix and review file | Internal draft by 23:00 on 04/12/2026 | Khoa (#45) with TC IDs supplied by each owner | Markdown | `docs/test/traceability.md`, `docs/test/review.md`; `docs/design/traceability.md` of PA3 stays unchanged |
| Consolidation and submission package | Internal by 23:00 on 04/12/2026 | Khoa (#49) | Word, GitHub | DOCX/PDF draft |
| Fix and finalize after review | 05–07/12/2026 | Each owner; Khoa consolidates | Word, GitHub | Final documents |
| PA4 submission | 08/12/2026 | Khoa (#49) | Moodle | Submitted package |
| PA5 execution (unit, integration, E2E, load) | Not fixed; to be agreed and recorded | Module owners for their groups; scenarios agreed with #48 | Jest, Supertest, Playwright, k6 | Actual results, logs, defect Issues |

Notes: effort estimates are references only, not contribution ratios. PA5 dates are not stated in the source documents and are not guessed here.

---

## 2.9. Risks and Mitigation

| ID | Risk | Likelihood | Impact | Mitigation | Owner |
| --- | --- | --- | --- | --- | --- |
| R1 | Long time boundaries (5 min, 3 h, 24 h) slow CI | High | Medium | Use the injected clock for boundary tests. Real time is used only for NFR-03 sampling (heartbeat kept until expiry), which needs 10 independent samples of real expiry (parallel with 10 accounts, or sequential ≈ 50 min); this differs from fake-clock BVA and matches #44 | Trí |
| R2 | Race conditions and deadlocks are hard to reproduce | Medium | High | `Promise.all` with 10–20 requests on a real DB, 10 runs; synchronization barrier; overlapping multi-court selections to trigger 23P01/40P01; verify with SQL queries | Trí |
| R3 | The ≤ 5.0 s measurement may be flaky on a weak machine | Medium | Medium | Measure with `clock_timestamp()` and `released_at − expires_at`; report max and P95 of 10 samples; run on a fixed demo environment | Trí, Khoa |
| R4 | No real Safari/iOS device for NFR-01 | Medium | High | Record exact devices and versions; Playwright WebKit only supplements; if no real Safari/iOS is available, record the limitation and do not conclude NFR-01 for Safari | Khôi |
| R5 | Mixing PA3 design parameters (10 s/30 s, ≤ 1 s) with business criteria/NFR (5 min, ≤ 5 s) | Medium | Medium | Use the criteria table in 2.4; record open points in Issues; do not change the baseline | Khoa |
| R6 | Fewer people available in PA5 than planned | Medium | High | Prioritize automation of the core flows (hold, confirm, cancel); E2E on mandatory AC | Khoa |
| R7 | Test groups use inconsistent IDs, fixtures or the wrong traceability file | High | Medium | Fix the ID ranges and fixture (2.5); IDs go to the new `docs/test/traceability.md` (#45); the PA3 file is not edited | Khoa, Trí |
| R8 | Not enough outside users for NFR-07 | Low | Medium | List users early; keep reserves | Khôi |
| R9 | Secrets or real data leak into the repository | Low | High | Synthetic data only; check before commit; `.env` never committed; mask logs in defect Issues | All |
| R10 | Release failure (`RELEASE_FAILED`) is hard to simulate | Medium | Medium | Fault injection with mocks at the repository layer | Trí |
| R11 | Presence map lives in one process memory: a restart loses it and missing-heartbeat results are hard to repeat | Medium | Medium | Test the two cases separately (missing heartbeat; restart ⇒ original 5-minute expiry) with the fake clock and a test-process restart | Trí |
| R12 | Time-based reload tests compare against the pre-reload display instead of the server expiry | Medium | Medium | Compare with `expiresAt − serverNow` at reload (2.4) | Trí |
