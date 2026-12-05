# Test Plan — CourtConnect · PA4 Section 2

| Item | Content | 
| ----- | ----- | 
| Project / Team | CourtConnect — sports court search, booking and management system · Team T04 | 
| Assignee | Nguyễn Minh Trí (@nmt1206) — Reviewer: Bùi Nguyễn Đăng Khoa (@buikhoa130406) | 
| Inputs | PA2 (submitted SRS), PA3 (submitted design 22/11/2026), PA3 traceability (`docs/design/traceability.md`), PA3 design guide, PA4 template, Working Agreement, Issue #45 | 
| Document Scope | Overall testing strategy and shared conventions. Test **design** only (PA4); no execution results yet (PA5) | 
| TC ID Convention | Account/Discovery TC-001–099 · Booking TC-101–199 · Owner TC-201–299 · System/Acceptance TC-301–399 | 

## 2.1. Test Objectives and Scope

### 2.1.1 Test Objectives

| \# | Objective | Measurable Criterion | Source | 
| ----- | ----- | ----- | ----- | 
| M1 | Verify all Must requirements of PA2 | PA2 assigns `Must` to both all 32 FRs (FR table) and all 13 UCs (UC table): every FR and every UC has ≥ 1 TC in the traceability matrix. NFR, BR and AC have no separate priority column; they are traced via related FRs/UCs, and each NFR has ≥ 1 TC | PA2 §5–§7, §9 | 
| M2 | Prevent double booking under contention | 10 independent concurrent runs: each run yields exactly 1 successful hold and 0 duplicate bookings | NFR-02, AC-18, ADR-002, DB-CON-01 | 
| M3 | Five-minute hold and timely release | Confirm is valid only when `serverNow < expiresAt` (`createdAt + 5 min`); rejected at or after that instant; released ≤ 5.0 s after expiry | NFR-03, BR-01, BR-07, DB-BV-02/03 | 
| M4 | All-or-nothing atomicity | One invalid or conflicting slot ⇒ 0 slots held, full rollback, no residual rows | BR-05, FR-13, FR-32, DB-ATOM-02 | 
| M5 | Server-side authorization | Guest/player/other facility owner rejected on 100% of out-of-scope operations | NFR-04, AC-06, AC-07, ADR-003 | 
| M6 | Passwords stored only as hashes | Database check: `app_user.password_hash` stores only hashed strings | NFR-05, DB-TBL-01 | 
| M7 | Performance, compatibility, usability | P95 ≤ 2.0s calculated separately per endpoint (50 users, 100 requests/endpoint); Chrome + Safari, desktop + mobile; ≥ 3 first-time users complete ≤ 3 minutes | NFR-06, NFR-01, NFR-07 | 
| M8 | Verify PA3 design constraints | `DB-CON-01..09`, `DB-ATOM-02..06`, `DB-BV-01..10`, `API-01/HOLD/BOOK/OWN/NTF` verified by integration tests | PA3 §3.7, §4, §5 | 
| M9 | Safe request replay (idempotency) | Same key + same payload ⇒ return cached result without re-executing; same key + different payload ⇒ 422 `IDEMPOTENCY_KEY_REUSED`; in progress ⇒ 409 `IDEMPOTENCY_IN_FLIGHT` | PA3 API-01 | 

### 2.1.2 In-Scope

| Feature | Use Cases | Main Requirements (per PA2) | Testing Notes | 
| ----- | ----- | ----- | ----- | 
| F01 Accounts & authorization | UC-01, UC-02 | FR-01, FR-03, FR-23, FR-24; NFR-04, NFR-05; BR-10, BR-14 | Registration/login, guest selects slots then must log in and reselect from the start, RBAC, password hash check | 
| F02 Search & filter | UC-03 | FR-04, FR-05; NFR-06, NFR-07; BR-14 | Search/filter by sport, area, amenities without login; P95 measurement | 
| F03 Court details & availability | UC-04 | FR-06, FR-07, FR-08; NFR-06, NFR-08; BR-03, BR-14 | Effective price per slot, 30-minute slot states (Available/Held/Booked/Unavailable) | 
| F04 Booking & booking management | UC-05, UC-06, UC-07, UC-08 | FR-02, FR-09–FR-16, FR-23, FR-25–FR-28, FR-30–FR-32; NFR-02, NFR-03, NFR-07, NFR-09; BR-01–BR-09, BR-14–BR-16 | Core risk area: 5-minute hold, atomicity, concurrency, expiry ≤ 5 s, F5 reload, heartbeat, cancellation ≥ 3 h, cancellation notifications | 
| F05 Facility owner schedule management | UC-09–UC-13 | FR-03, FR-10–FR-12, FR-17–FR-22, FR-27, FR-29, FR-30; NFR-04, NFR-08, NFR-09; BR-10–BR-13, BR-16 | Block/hours change/court deletion ≥ 24 h, waiting for holds, warning and matching `expectedBookingIds`, direct booking exempt from 60-minute cutoff | 

**Priority per PA2.** PA2 assigns `Must` in both the FR table (32/32 FRs) and the UC table (13/13 UCs), so all features F01–F05 and all use cases in the table above are Must. NFR, BR and AC have no separate priority column; they are included in the Must scope indirectly through the FRs/UCs that TCs trace to. The definition of "Must TC" used for the 100% execution exit criterion is given in 2.5.3.

### 2.1.3 Out-of-Scope and Rationale

| Item | Rationale for Exclusion | 
| ----- | ----- | 
| Online payment, deposits | Excluded by PA2 (BR-15); PA3 CON-05. No functionality to test | 
| Native iOS/Android apps | PA2 and PA3 require only a responsive web app (NFR-01, ASR-G8, CON-02) | 
| Reviews, chat, team matching, tournaments | Outside PA2 Must scope and PA3 CON-05 | 
| Email/SMS/phone notifications | NFR-09, BR-16: in-app notifications only; only verify that **no** external channel exists | 
| Unblocking or editing blocked ranges | Not in PA3 design (`DB-CON-08`: BLOCK stays active) | 
| Deep penetration testing, load > 50 users | No corresponding NFR; beyond course scope | 
| Execution results, pass/fail reports | Belongs to PA5; PA4 only designs tests and records no assumed results | 

## 2.2. Test Levels

This table describes the **strategy** (what is tested, who is responsible, methods/tools). Test implementation and actual execution belong to PA5, including at least two use cases with two automated scenarios per use case, statement/branch coverage reporting, and a CI build running unit tests. Assignments below follow the current division in Issue #46 (Trí: Account; Vĩ: Discovery) and Issue #48 (Khoa: System & Acceptance), updated on 03/12/2026. See 2.8 for PA5 execution.

| Level | Target | Responsible | Method / Tools | Implementation in PA5 | 
| ----- | ----- | ----- | ----- | ----- | 
| Unit | Pure business logic: price splitting by `effective_from`, 30-min/60-min/3-h/24-h/5-min boundaries, state machines STM-01–03, `validateSelection` | Owner of each TC group (Trí: Account 001–039 and Booking 101–199; Vĩ: Discovery 040–099 and Owner 201–299; Khoa: System & Acceptance 301–399) | Jest, mocked repositories, injectable clock (`now`) | Write unit tests (≥ 2 use cases with ≥ 2 automated scenarios each across PA5), run in CI build, report statement/branch coverage | 
| Integration | REST API `/api/v1/*`, JWT/RBAC middleware, `Idempotency-Key` (`api_request_result`), PostgreSQL transactions and row locks, GiST constraint (23P01), deadlock 40P01, `ReleaseJob`, heartbeat | Trí (Booking/Hold, Account, DB), Vĩ (Discovery, Owner/Schedule) | Jest + Supertest with real PostgreSQL 16 (`btree_gist`); `Promise.all` for concurrency | Provision test DB, seed fixtures, run in CI | 
| System | End-to-end flows on React + Express + PostgreSQL (UI-01–UI-15), responsive layout, performance | Khoa (TC-301–399) | Playwright (proposed, pending confirmation), manual testing; k6/Autocannon used for NFR-06 (TC-060/061 of Discovery group) | Run E2E, run load tests, store evidence | 
| Acceptance | 39 ACs (AC-01–AC-39) and first-time user experience (NFR-07) | Khoa (TC-301–399, Issue #48; verify AC mapping in traceability matrix `docs/test/traceability.md`) | Verify ACs against matrix; observe ≥ 3 external participants | Run acceptance session, record measurements | 

Tech stack baseline: React – Node.js/Express – PostgreSQL 16 (CON-01); Linux cloud environment for integration and demo (CON-02); CI: GitHub Actions (CI build runs unit tests and reports statement/branch coverage).

## 2.3. Test Types

| Type | Objective | Related Requirements / ACs | Execution Approach (Design) | Expected TC Group | 
| ----- | ----- | ----- | ----- | ----- | 
| Functional | Main, alternate and exception flows of the 13 UCs; standard PA3 error codes (table below) | FR-01–FR-32; AC-01–AC-39 | UC-based, EP, BVA, decision tables, state transitions | 001–299 | 
| Concurrency & atomicity | No double booking, no partial hold, no stuck deadlock | NFR-02; AC-17, AC-18, AC-37; DB-ATOM-03 | `Promise.all` ≥ 2 requests on same slot, repeated across 10 independent runs; overlapping multi-court selections | 1xx, 3xx | 
| Hold, recovery & presence | Reload preserves remaining time; heartbeat; early release; restart | NFR-03; FR-25, FR-26; AC-22, AC-23 | Call `GET /holds/active`, `POST /holds/:id/heartbeat`; simulate missing heartbeat and process restart | 1xx | 
| Idempotency | Safe replay, no duplicate creation | PA3 API-01; FR-10, FR-11 | Replay with same key, same key with different payload, two simultaneous requests | 1xx, 2xx | 
| Performance & timing | Search/schedule P95; hold release latency | NFR-03, NFR-06 | k6/Autocannon (100 requests/endpoint, 50 users, P95 calculated separately per endpoint); measure released_at − expires_at | 0xx (NFR-06), 1xx (NFR-03) | 
| Security & authorization | 401/403 rejection, password hashing | NFR-04, NFR-05; AC-06, AC-07, AC-36 | Call API with wrong-role/other-owner token; inspect `password_hash` | 0xx, 1xx, 2xx | 
| Compatibility & accessibility | Real Safari (version and device recorded) + Chrome; desktop 1440×900, mobile 390×844; contrast 4.5:1, keyboard | NFR-01; UI-ACC-01 | Real Safari version/device + Chrome; Playwright WebKit as supporting aid (mark Safari inconclusive if no real device runs it) | 3xx | 
| Usability | ≥ 3 first-time users finish within ≤ 3 min | NFR-07 | Observation and stopwatch from search start to confirmation (already logged in) | 3xx | 
| Data freshness & notifications | Owner changes appear on next load; in-app notifications only | NFR-08, NFR-09; AC-32 | Owner updates schedule → player reloads; verify no email/SMS channel exists | 1xx, 2xx | 
| Regression | Detect reintroduced defects | All automated TCs | Jest in GitHub Actions CI build; smoke test before each submission | All | 

### Standard PA3 Response Codes Used as Expected Results

| Response | Meaning | Primary TC Group | 
| ----- | ----- | ----- | 
| 422 `SELECTION_INVALID` | Invalid selection: facility, consecutiveness, opening hours, 60-min cutoff, inactive court | 1xx (UC-05) | 
| 409 `SLOT_CONFLICT` (with `conflictedSlots`) | Slot conflict or no longer valid; covers both 23P01 and deadlock 40P01 | 1xx | 
| 409 `HOLD_EXPIRED` | Confirm at or after `expiresAt`; no booking created | 1xx (UC-06) | 
| 404 `HOLD_NOT_FOUND`, 404 `BOOKING_NOT_FOUND` | Resource not found | 1xx | 
| 403 `NOT_OWNER` / `NOT_FACILITY_OWNER` | Resource belongs to another user/facility | 0xx, 1xx, 2xx | 
| 503 `RELEASE_FAILED` (EXPIRED/ReleaseFailed) | Release failed; UI-07 stays on screen | 1xx | 
| 422 `CANCEL_DEADLINE_PASSED` | Cancellation with < 3 hours remaining | 1xx (UC-08) | 
| 409 `BOOKING_INVALID_STATE` | Booking already cancelled or already used | 1xx | 
| 422 `IDEMPOTENCY_KEY_REUSED`, 409 `IDEMPOTENCY_IN_FLIGHT` | Key reused with different payload / request in flight | 1xx, 2xx | 

### Non-Functional Requirements (NFR) Verification

| NFR | Verification Method | Pass Criterion | TC Group | 
| ----- | ----- | ----- | ----- | 
| NFR-01 Compatibility | Run AC suite on real Safari (version and device recorded) + Chrome, desktop + mobile; WebKit used as supporting aid | All ACs pass across combinations; record **met** or **not met** per PA2 criterion, and mark **inconclusive for Safari** if no real Safari device runs it | 3xx | 
| NFR-02 Booking consistency | Concurrent requests on same slot, 10 runs | Each run: 1 hold succeeds, 0 duplicate bookings; record **met** or **not met** with evidence | 1xx | 
| NFR-03 Hold duration | Measure expiry and release (keeping heartbeat active until expiry); test F5 reload, confirm before expiry | Confirm rejected immediately on expiry; released ≤ 5.0 s; record **met** or **not met** with evidence | 1xx | 
| NFR-04 Authorization | Attempt owner actions as guest, player, other owner | 100% rejected; public info remains accessible; record **met** or **not met** with evidence | 0xx, 1xx, 2xx | 
| NFR-05 Passwords | Query database | Only hashed strings stored; record **met** or **not met** with evidence | 0xx | 
| NFR-06 Performance |100 requests per endpoint (search and availability), 50 concurrent users | P95 ≤ 2.0s separately per endpoint; record **met** or **not met** with evidence | 0xx (TC-060/061, Issue #46) | 
| NFR-07 Usability | ≥ 3 first-time users, already signed in | All finish ≤ 3 min without assistance; record **met** or **not met** with evidence | 3xx | 
| NFR-08 Data freshness | Owner updates → player reloads | Changes shown on next load; record **met** or **not met** with evidence | 2xx | 
| NFR-09 Notifications | Inspection and demo | In-app only; no email/SMS; record **met** or **not met** with evidence | 1xx, 2xx | 

## 2.4. Test Design Techniques

| Technique | Applied To | Rationale | Detailed Document | 
| ----- | ----- | ----- | ----- | 
| Requirements / UC-based | Every UC, each FR/AC has ≥ 1 TC | Ensures coverage and traceability | `docs/test/traceability.md` and group traceability matrices | 
| Equivalence Partitioning (EP) | Email/phone/password, filters, slot selection shapes (1/multiple courts, 1/multiple facilities), `Idempotency-Key`, roles | Large input domains grouped into equivalent behaviors | `test-design/booking.md` §3.1 | 
| Boundary Value Analysis (BVA) | 8 vs 7 chars; :00/:30 slots; 60 min; 5-min hold; 5-s release; 3-h cancellation; 24-h block | PA2 baseline states exact cutoffs ("exactly 3 hours allowed", "exactly 24 hours allowed") | `test-design/booking.md` §3.1 | 
| Decision Tables | Hold creation, confirmation, cancellation, hold release/reload/heartbeat/restart, idempotency | Multiple combined conditions; each feasible rule has ≥ 1 TC | `test-design/booking.md` §3.2 | 
| State Transitions | STM-01 (hold), STM-02 (slot), STM-03 (booking) | Detects invalid or illegal state transitions | `test-design/booking.md` §3.3 | 
| Unit Coverage | Price splitting, validation, time calculations | Proposed target ≥ 80% statement/branch coverage for core business modules (confirmed in PA5) | CI build / Jest coverage | 

### Technique-to-Feature Mapping

| Feature | EP | BVA | Decision Table | State Transition | Concurrency | 
| ----- | ----- | ----- | ----- | ----- | ----- | 
| F01 Accounts | ✔ | ✔ | ✔ | — | — | 
| F02 Search | ✔ | — | — | — | — | 
| F03 Availability | ✔ | — | — | ✔ | — | 
| F04 Booking | ✔ | ✔ | ✔ | ✔ | ✔ | 
| F05 Owner | ✔ | ✔ | ✔ | ✔ | ✔ | 

### Separating Business Criteria from Design Parameters

Principle: business criteria/NFRs are **pass/fail conditions**; PA3 design parameters are **target values to be confirmed by measurement**, not treated as business rules.

| Topic | Business Criterion / NFR (PA2) | Design Parameter (PA3) | Verification Method | 
| ----- | ----- | ----- | ----- | 
| Hold duration | Up to 5 minutes, no extension (BR-01, FR-31) | `expiresAt = createdAt + 5 min`; confirm valid only when `clock_timestamp() < expires_at` (DB-BV-02, DB-ATOM-04) | BVA 04:59.999 / 05:00.000 | 
| Release upon expiry | ≤ 5 seconds (NFR-03) | `ReleaseJob` polls ≤ 1 s (DB-BV-03); measured to confirm (heartbeat kept active until expiry) | Measure `released_at − expires_at`, 10 samples | 
| Early release on tab close / disconnect | Best-effort early detection, **not guaranteed** immediate (FR-26, AC-23) | Heartbeat every **10 s**; after **30 s** without heartbeat, `ReleaseJob` attempts early release (separated under FR-26); process restart falls back to initial 5-min expiry | Simulate missing heartbeat < 30 s (kept) and > 30 s (released); restart | 
| Reload (F5) | Preserves remaining time, does not reset (FR-25) | `GET /holds/active`, immediate heartbeat on recovery; `beforeunload/pagehide` do not release hold | Tolerance ≤ 2 s (proposed) | 
| Release state on UI | Reject confirm immediately at expiry, allow reselection once released (FR-14) | EXPIRED/Releasing → RELEASED/Released; EXPIRED/ReleaseFailed on error or > 5 s past expiry | Verify each state on UI-07 | 
| Per-user hold limit | PA2 specifies no hold count limit | `DB-CON-02`: one ACTIVE hold per user | Dedicated TC in Booking group; logged as open point since PA2 is silent | 

## 2.5. Test Environment and Sample Data

### 2.5.1 Environment (Pending Team Confirmation)

| Item | Proposal / Baseline | Status | 
| ----- | ----- | ----- | 
| Server / OS | Linux cloud for integration tests and demo (CON-02); Nginx serves the React build and proxies API requests to the Node.js process (C4-DEP). PA3 specifies no Linux distribution; Ubuntu LTS is proposed | Version pending confirmation | 
| Runtime | Node.js with a **single-process** Express server; `ReleaseJob` polls ≤ 1 s; presence map stored in process memory (PA3 API-HOLD). PA3 specifies no Node.js version; a supported LTS release is proposed | Version pending confirmation | 
| Database | PostgreSQL 16, `btree_gist` extension; `timestamptz` (UTC); opening hours interpreted in `Asia/Ho_Chi_Minh` | Per PA3 §5 (`API-01`, `DB-TBL-06`, `DB-CON-01`) | 
| Browsers | Chrome (latest), real Safari (record version and device); Playwright WebKit may be used as supporting aid, and Safari is marked **inconclusive** if no real Safari device runs it | Version and real device pending confirmation | 
| Devices / Viewports | Desktop 1440×900; mobile 390×844 | Per template / `UI-ACC-01` | 
| Tools | Jest, Supertest, Playwright (proposed), k6/Autocannon, GitHub Actions CI build (runs unit tests and reports statement/branch coverage) | Playwright/k6 pending confirmation | 
| Time Zone & Clock | API/DB use ISO-8601 UTC; opening hours/UI use `Asia/Ho_Chi_Minh`; boundary tests use injected clocks, hold expiry checked via `clock_timestamp()` (not `now()`); avoid real `sleep` except NFR-03 sampling | Mandatory | 
| Idempotency Table | `api_request_result` retains entries ≥ 24 hours; reset between TCs in fixture | Per PA3 API-01 | 

### 2.5.2 Accounts and Sample Data (Synthetic, No Real Data)

PA2 and PA3 do not define sample accounts or facility names. The table below is defined by the Test Plan for all TC groups to share. Only the pricing example (VND 100,000 → VND 120,000 from 18:30) is taken from PA3 DB-ATOM-06.

| Entity | Sample Value | Purpose | 
| ----- | ----- | ----- | 
| Facility Owner 1 | `owner1@test.courtconnect.local` — Facility #1 "CourtConnect Center" (Badminton, Thủ Đức, 06:00–22:00 `Asia/Ho_Chi_Minh`; parking, showers) | Facility owner flows | 
| Courts at Facility #1 | Court 1: VND 100,000/30 min before 18:30, VND 120,000/30 min from 18:30; Court 2: VND 100,000/30 min | Price splitting, multi-court | 
| Facility Owner 2 | `owner2@test.courtconnect.local` — Facility #2 "Eastside Arena" | Cross-owner 403 testing | 
| Players | `player1@test.courtconnect.local`, `player2@test.courtconnect.local` | Booking, contention | 
| Guest | Unauthenticated session (Guest) | Guest flows | 
| Passwords/Tokens | Generated in fixture; no real credentials committed | Security | 

### 2.5.3 Shared Conventions Across Test Case Groups (Summary Shared with Team)

| Item | Convention | 
| ----- | ----- | 
| TC ID | Project-wide unique; ranges by group: Account/Discovery 001–099 (Account 001–039 by Trí, Discovery 040–099 by Vĩ, integrated in Issue #46), Booking 101–199, Owner 201–299, System/Acceptance 301–399 (Issue #48); full range need not be exhausted | 
| Naming | `Verify <action> <function> <condition>` (Action + Function + Condition), in English for submitted documents | 
| TC List Columns | ID · Title · Req./UC · Technique · Priority · Automated? (planned) | 
| Detailed Cases | Add Preconditions · Test data · Test steps · Expected result · Postconditions; **Actual result filled in PA5 only** (15–20 detailed cases across the team per template; full list length is unrestricted) | 
| TC Priority | Critical (violates NFR-02/04/05, data loss) · High (core Must functionality) · Medium · Low. This is the test execution priority of each TC, **not** PA2 MoSCoW `Must` priority | 
| Must TC | Any TC whose Req./UC column traces to at least one FR or UC assigned `Must` by PA2. Because PA2 assigns `Must` to all FRs and all UCs, every TC tracing to an FR/UC is a Must TC. Each TC is counted **once** even if it traces to multiple FRs/UCs. Every TC should list at least one UC or FR to be counted | 
| Execution Statuses (PA5) | Pass · Fail · Blocked · Not run. **Executed** = Pass or Fail. Blocked and Not run are **never** counted as executed | 
| Data Reset | Each TC sets up its own fixture; `TRUNCATE`/rollback after each TC; fixed seed from 2.5.2 | 
| Dates & Times | Test date `D` is simulated; relative offsets (`D 18:00`, `now + 60m`); independent of actual run date | 
| Timing Measurement | Use DB clock `clock_timestamp()` and `expires_at`/`released_at`; millisecond precision; repeat 10 times, report max and P95 | 
| F5 Reload Tolerance | Remaining time after reload deviates by ≤ 2 seconds from expected server remaining time (proposed) | 
| Traceability & Review | Every TC records FR/NFR/BR/UC and AC; every feasible decision-table rule has ≥ 1 TC; use `docs/test/traceability.md` and `docs/test/review.md` per Issue #45, with `docs/design/traceability.md` (PA3 table) as input | 
| Open Points | Log in Issues and raise early; do not alter business rules or PA2 baseline independently | 

## 2.6. Entry and Exit Criteria

| Type | Criterion | Verification Method | 
| ----- | ----- | ----- | 
| Entry | Build deployed cleanly to test environment, including `/api/v1/*` APIs and UI-01–UI-15 | Smoke test passes | 
| Entry | Smoke test passes 100% | CI report | 
| Entry | Sample data (2.5.2) and clock control mechanism ready | Seed script repeatable | 
| Entry | Test cases approved by reviewer | PA4 review complete | 
| Exit | 100% of Must TCs executed. A Must TC is a TC tracing to an FR or UC assigned `Must` by PA2, counted once per TC (2.5.3). Executed = Pass or Fail; Blocked and Not run are excluded | PA5 report: numerator, denominator, and list of Blocked/Not run TCs | 
| Exit | Pass rate = Pass / total planned TCs in scope (including Blocked and Not run) ≥ 90% (template suggestion) | PA5 report (`Pass / total planned TCs in scope`) | 
| Exit | Zero open Critical/High defects | Issue tracker | 
| Exit | Exceptions: if the team approves an exception for any Blocked or Not run TC, record the decision and rationale; still report the actual execution rate and the verdict of the 100% execution criterion (met / not met) | Issue and PA5 report | 
| Exit | NFR-01–NFR-09 evaluated against PA2 criteria with corresponding evidence, recording **met** or **not met** (and **inconclusive for Safari** under NFR-01 if no real Safari device runs it) | Measurement logs, screenshots, test evidence | 
| Suspension | Smoke test fails, DB cannot be reset, or a Critical defect blocks multiple TCs | Khoa's decision | 
| Resumption | Blocking defect resolved and smoke test passes again | CI report | 

## 2.7. Defect Management

| Severity | Definition | Example | Target Resolution (Proposed) | 
| ----- | ----- | ----- | ----- | 
| Critical | System crash, data loss, **double booking** (NFR-02), plaintext password exposure (NFR-05), authorization bypass (NFR-04) | 2 bookings on the same slot | Immediate fix, blocks exit | 
| High | Core Must function broken with no easy workaround | Hold not created or not released within ≤ 5 s; 3-hour cancellation rule wrong | Before final regression | 
| Medium | Minor deviation with workaround | Unclear error message; countdown off by > 2 s after F5 reload | Before submission if time permits | 
| Low | Minor UI issue not affecting workflow | Typo, layout misalignment | As time allows | 

| Item | Convention | 
| ----- | ----- | 
| Tracking Location | GitHub Issues in repo `se-project-t04`, labels `defect` + severity | 
| Required Details | TC ID (TC-xxx), environment, payload/logs, reproduction steps, expected vs actual result | 
| Lifecycle | New → Confirmed → In progress → Fixed → Verified → Closed (or Rejected with rationale) | 
| Open Points / Baseline Conflicts | Log in a separate Issue; do not alter business rules independently | 

## 2.8. Schedule, Responsibilities and Tools

| Activity | Timeline | Responsible | Tools | Deliverable / Evidence | 
| ----- | ----- | ----- | ----- | ----- | 
| Share short convention summary (2.5.3) | 28/11/2026 | Trí (4.1.1) | GitHub Issue | Comment / Issue | 
| Joint progress review | 30/11/2026 | Whole team | Issue #45 | Drafts, evidence links, gaps, finalize PA5 assignments | 
| Finalize Test Plan (PR) | Before 23:00 02/12/2026 | Trí; reviewer Khoa | Markdown, GitHub PR | `docs/test/test-plan.md` | 
| Design + TC lists per group (separate PR per owner) | Before 23:00 02/12/2026 | Trí (#46 Account: `001–039`; 4.1.2 Booking: `101–199`), Vĩ (#46 Discovery: `040–099`; 4.1.5 Owner: `201–299`), Khoa (#48 System & Acceptance: `301–399`) | Markdown, GitHub PR | `docs/test/test-design/*.md`, `docs/test/test-cases/*.md` (filenames per issue; Booking: `booking.md`) | 
| Traceability & review artifacts per Issue #45 | Once TC groups stabilize | Khoa (4.1.3), each TC group owner supplies TC IDs; input from `docs/design/traceability.md` | Markdown | `docs/test/traceability.md`, `docs/test/review.md` | 
| Revise per review, compile DOCX/PDF | 03–07/12/2026 | Khoa (4.2.1 Integration & Submission) | Word, GitHub | Submission package | 
| PA4 submission deadline | 08/12/2026 | Khoa (4.2.1) | Moodle | Submitted package | 
| PA5 test execution (at least 2 use cases with 2 automated scenarios each, CI unit test build, statement/branch coverage) | Not yet scheduled in this document; record once agreed by team (Issue #45) | Each TC group owner for their group (Trí, Vĩ, Khoa) | Jest, Supertest, Playwright, k6, GitHub Actions CI | Actual results, coverage report, logs, defect Issues | 

Note: PA5 execution dates are not present in source documents and are not guessed here. Effort estimates serve only as workload references, not contribution ratios. Actual member execution scopes in PA5 will be finalized and recorded in Issues per the Working Agreement.

## 2.9. Test Risks and Mitigation

| ID | Risk | Likelihood | Impact | Mitigation | Owner | 
| ----- | ----- | ----- | ----- | ----- | ----- | 
| R1 | Long time boundaries (5 min, 3 h, 24 h) slow down CI | High | Medium | Inject mock clock at Service layer; use relative offsets `now ± delta`; use real wall-clock time only for NFR-03 sampling (keeping heartbeat active until expiry) | Trí | 
| R2 | Race conditions and deadlocks are hard to reproduce | Medium | High | `Promise.all` with 10–20 requests on real DB, 10 runs; add synchronization barrier; use overlapping multi-court selections to trigger 23P01/40P01; verify with SQL queries | Trí | 
| R3 | ≤ 5.0 s measurement may be flaky on low-spec hardware | Medium | Medium | Measure via `clock_timestamp()` and `released_at − expires_at`; report max/P95 from 10 samples; run on a fixed demo environment | Trí, Khoa | 
| R4 | Lack of real Safari test devices | Medium | High | Record real Safari version and device; Playwright WebKit may be used as supporting aid, and Safari is marked **inconclusive** if no real Safari device runs it | Khoa | 
| R5 | Conflating PA3 design parameters (10 s/30 s, ≤ 1 s) with business criteria/NFRs (5 min, ≤ 5 s) | Medium | Medium | Use the separation table in 2.4; log open points in Issues; do not alter baseline | Trí | 
| R6 | Actual available staffing lower than planned | Medium | High | Prioritize automating core flows (hold, confirm, cancel); focus E2E on mandatory ACs | Khoa | 
| R7 | TC groups diverge in IDs or sample data; `docs/test/traceability.md` or `docs/test/review.md` incomplete | High | Medium | Enforce TC ID conventions; update `docs/test/traceability.md` (using `docs/design/traceability.md` as input) and `docs/test/review.md` per Issue #45 | Khoa, Trí | 
| R8 | Fewer than 3 external participants recruited for NFR-07 | Low | Medium | Recruit early; maintain backup participants | Khoa | 
| R9 | Secrets or real data leaked into repository | Low | High | Use synthetic data only; inspect before commit; never commit `.env` | All | 
| R10 | Release failure (`RELEASE_FAILED`) is difficult to simulate (NFR-03 error handling) | Medium | Medium | Inject failure via mock/fault injection at repository layer | Trí | 
| R11 | Presence map resides in single-process memory: restart clears it, and missing-heartbeat behavior is hard to repeat | Medium | Medium | Test both scenarios separately (missing heartbeat under FR-26; restart ⇒ falls back to 5-min expiry) using mock clock and test-process restart | Trí | 

## Self-Check Against Completion Criteria

| Criterion | Status | 
| ----- | ----- | 
| All 9 subsections 2.1–2.9 complete | Done | 
| Measurable criteria, scope rationale, responsibilities, risks included | Done | 
| Consistent with NFRs, PA3 and PA5 plan | Done (PA5 dates explicitly marked TBD) | 
| PA2/PA3 reference IDs (§ sections, ADR, DB-*, API-*, UI-ACC-01) | Verified against submitted PA2/PA3 | 
| Conventions ready to share with team | Yes (2.5.3) | 
| No unverified/assumed results | Done | 

### Open Points Requiring Confirmation

| \# | Open Point | Confirm With | 
| ----- | ----- | ----- | 
| 1 | Exit threshold: keep ≥ 90% overall pass rate (`Pass / total planned TCs in scope`) + execution/exception rules (2.6), and confirm separate proposal for `100% of Critical TCs pass` | Khoa | 
| 2 | PA5 execution dates and actual member execution scope (including ≥ 2 use cases with ≥ 2 automated scenarios each, statement/branch coverage, and CI unit test build) | Whole team (30/11 — Issue #45) | 
| 3 | Confirm Playwright and k6 as official test tools | Khoa | 
| 4 | F5 reload tolerance ≤ 2 s and ≥ 80% statement/branch coverage target (proposed by Trí) | Reviewer | 
| 5 | Sample accounts and facility names in 2.5.2 are defined by Test Plan (not specified in PA2/PA3); TC groups must share and confirm | Whole team | 
| 6 | `DB-CON-02` (one ACTIVE hold per user) is not in PA2; documented for testing and confirmation of non-conflict with baseline | Khoa, Vĩ | 
| 7 | Deliverable convention specifies English; Vietnamese draft prepared on request—confirm final submission language | Khoa | 
| 8 | If the team approves an exception for Blocked or Not run TCs under the 100% criterion (2.6), record decision and rationale in Issue/PA5 report | Khoa | 
