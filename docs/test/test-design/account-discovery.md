# Test Design — Account & Facility Discovery (Task 4.1.4)

- **Issue:** [#46](https://github.com/buikhoa130406/se-project-t04/issues/46) · WBS 4.1.4 · PA4
- **Integrating owner & Facility Discovery author:** Lý Sĩ Vĩ (`@Lysivi2005`) — `UC-03`, `UC-04`, `NFR-06` (`TC-040–099`, used `TC-040–061`, 2 detailed cases)
- **Account author:** Nguyễn Minh Trí (`@nmt1206`) — `UC-01`, `UC-02`, `AC-02`/`AC-03`/`AC-04`, `NFR-05` (`TC-001–039`, used `TC-001–022`, 2 detailed cases; integrated from [PR #59](https://github.com/buikhoa130406/se-project-t04/pull/59) commit `6d0c1d9`)
- **Reviewers:** Trí reviews Facility Discovery (`TC-040–061`); Vĩ reviews Account (`TC-001–022`); Khoa checks traceability (`#45`) and integration consistency.
- **Test case range:** `TC-001–099` (`TC-001–039` for Account; `TC-040–099` for Facility Discovery). The list and 4 detailed specifications are in [`../test-cases/account-discovery.md`](../test-cases/account-discovery.md).
- **Status:** Test design only. No test in this document has been executed; actual results belong to PA5.

## 1. Inputs and Boundaries

### 1.1 Baseline and design inputs

| Input | Used for |
| --- | --- |
| [PA2 SRS](../../../pa/PA2/T04-PA2-SoftwareRequirementsSpecification.docx) — UC-01 to UC-04, FR-01, FR-04 to FR-08, FR-23, FR-24, BR-14, NFR-05, NFR-06, AC-01 to AC-04, AC-09 to AC-11 | Flows, rules, acceptance criteria and NFR thresholds. PA2 is the requirements baseline. |
| [PA3 design](../../../pa/PA3/T04-PA3-SoftwareDesign.docx) and [`traceability.md`](../../design/traceability.md) | Design element IDs (`API-AUTH`, `API-FAC`, `UI-01`–`UI-06`, `DB-TBL-01`–`08`, `DB-Q01`–`03`). |
| [`api-contract.md`](../../design/interfaces/api-contract.md) — `API-AUTH`, `API-FAC` | Endpoints, query parameters, string IDs, response fields and error codes. |
| [`data-dictionary.md`](../../design/data/data-dictionary.md) — `DB-TBL-01` to `DB-TBL-08`, `DB-Q01` to `DB-Q03` | `app_user` (`email`, `phone`, `password_hash`, `role`), `facility`, `facility_amenity`, `operating_hours`, `court` (`ACTIVE`/`DELETED`), `court_price`. |
| [`ui-design-specification.md`](../../design/ui/ui-design-specification.md) — `UI-01` to `UI-06` | Home/search, facility list, login/register, facility details and slot availability matrix. |
| Test Plan ([PR #54](https://github.com/buikhoa130406/se-project-t04/pull/54)) §2.5.2–2.5.3, §2.7 | Shared synthetic fixture, `Asia/Ho_Chi_Minh` / UTC rule, priority and `Automated?` conventions. |

### 1.2 Boundaries with other PA4 test sets

| Topic | Owning test set | Treatment here |
| --- | --- | --- |
| Slot selection, 5-minute hold, confirm, player cancel, NFR-02/03 | 4.1.2 Booking & Hold (`TC-101–199`, `#44`) | Not repeated. Guest `Proceed to booking` (`AC-02`, `AC-03`) coordinates between Account (`TC-018`, `TC-019`) and Booking (`TC-114`). |
| Owner creating/editing facilities, courts, prices, hours and blocks | 4.1.5 Owner Management (`TC-201–299`, `#47`) | Not repeated. Discovery tests read pre-seeded facilities, courts, prices and schedules. Role-based denial of owner functions (`AC-06`) belongs to Owner (`TC-201–299`). |
| End-to-end multi-feature journeys, NFR-01 compatibility, NFR-07 usability | 4.1.6 System & Acceptance (`TC-301–399`, `#48`) | Not repeated. |

### 1.3 Shared test data and environment (aligned with Test Plan §2.5.2–2.5.3)

- **Synthetic accounts & phone numbers:** `player1@test.courtconnect.local` (`P1`, phone `0900000001`), `owner1@test.courtconnect.local` (`O1`, phone `0900000002`), and an unauthenticated guest session. Seeded passwords come from the fixture (never committed).
- **Accounts created by registration tests (not seeded):** `newplayer1@test.courtconnect.local` / phone `0900000011`, `newowner1@test.courtconnect.local` / phone `0900000012`, `hashcheck1@test.courtconnect.local` / `0900000101`, `hashcheck2@test.courtconnect.local` / `0900000102`. All synthetic; every test that registers removes its rows in teardown (`TRUNCATE`/rollback, Test Plan §2.5.3).
- **Password helper for boundary tests:** fixture helper `makePassword(n)` returns a synthetic string of exactly `n` characters (`n = 7` invalid, `n = 8` valid). No real password is committed.
- **Seeded facilities:**
  - `F1` (`"CourtConnect Center"`, `sport`: Badminton, `district`: `"Thủ Đức"`, `operatingHours`: 06:00–22:00 `Asia/Ho_Chi_Minh`, `amenities`: `["Parking", "Showers"]`; `C1` VND 100,000 before 18:30 and VND 120,000 from 18:30; `C2` VND 100,000).
  - `F2` (`"Eastside Arena"`, `sport`: Football, `district`: `"Quận 7"`, `amenities`: `["Parking"]`).
  - `F3` (`"North Badminton Club"`, `sport`: Badminton, `district`: `"Thủ Đức"`, `amenities`: `["Water"]`).
  - `F4` *(TC-044 variant only)* (`"South Badminton Hub"`, `sport`: Badminton, `district`: `"Thủ Đức"`, `amenities`: `["Parking"]` — shares sport and district with `F1` and has only one of the two queried amenities `Parking` + `Showers`, distinguishing `AND` from `OR`).
- **Pre-seeded schedule on date `D` for `F1` (`UC-04`, `AC-11`, `AC-02`/`AC-03`):** `D` is a simulated date at least two days ahead (so the 60-minute rule of `UC-05` does not interfere with `AC-02`/`AC-03`). `C1` has `08:00` `AVAILABLE`, `09:00` `HELD`, `10:00` `BOOKED`, `11:00` `BLOCKED` (shown as `Unavailable` on `UI-06`); `C2` has `08:00` `AVAILABLE`.
- **Priority & automation:** Priority uses `Critical` (security/NFR-05), `High` (core Must flows and NFR-06), `Medium`, `Low`. `Automated?` uses `API`, `E2E`, or `Manual` (`NFR-06` load tests use `API`).

## 2. Requirement Map (UC → FR/BR/AC → Test Conditions)

### 2.1 Account (`UC-01`, `UC-02` — Trí `TC-001–022`)

| UC | Requirements | Acceptance criteria | Test conditions (TCOND) |
| --- | --- | --- | --- |
| UC-01 Register an account | FR-01, FR-24, BR-14, NFR-05 | AC-04 | TCOND-A01 valid `PLAYER` registration, return to login (`AC-04`) → TC-001; TCOND-A02 valid `FACILITY_OWNER` registration → TC-002; TCOND-A03 password and phone length boundary 7 / 8 → TC-003, TC-004, TC-005; TCOND-A04 missing or blank required field (`E1`) → TC-006; TCOND-A05 duplicate email or phone (`E1`) → TC-007, TC-008; TCOND-A06 role outside `PLAYER`/`FACILITY_OWNER` (`E1`) → TC-009; TCOND-A07 guest leaves the form and returns to login, no account created (`A1`) → TC-010; TCOND-A08 passwords stored only as hashes (`NFR-05`) → TC-011, TC-022. |
| UC-02 Sign in | FR-01, FR-23, FR-24, BR-14, NFR-04, NFR-05 | AC-02, AC-03, AC-04 | TCOND-A09 valid login of `PLAYER` / `FACILITY_OWNER`, returns to Home → TC-012, TC-013; TCOND-A10 invalid credentials, error shown and retry allowed (`E1`) → TC-014, TC-015; TCOND-A11 blank login fields → TC-016; TCOND-A12 `GET /auth/me` with and without token → TC-017; TCOND-A13 guest `Proceed to booking` requires login with no hold (`AC-02`), login returns to Home with no hold and the user must select again (`AC-03`) → TC-018, TC-019; TCOND-A14 a newly registered account can log in (`AC-04` → login) → TC-020; TCOND-A15 guest without an account goes to registration and returns to login (`A1`) → TC-021. |

### 2.2 Facility Discovery (`UC-03`, `UC-04` — Vĩ `TC-040–061`)

| UC | Requirements | Acceptance criteria | Test conditions (TCOND) |
| --- | --- | --- | --- |
| UC-03 Search and filter facilities | FR-04, FR-05, BR-14, NFR-06 | AC-01, AC-09, AC-10 | TCOND-01 guest searches by sport and location without login (`AC-01`, `AC-09`); TCOND-02 optional amenity filter omitted (`UC-03 A1`); TCOND-03 single/multiple amenity filter narrows results (`AC-10`); TCOND-04 keyword search & pagination; TCOND-05 no matching results message (`UC-03 E1`); TCOND-06 change criteria and re-search (`UC-03 A2`); TCOND-07 invalid query parameters rejected (`400 VALIDATION_ERROR`). |
| UC-04 View facility details and court availability | FR-06, FR-07, FR-08, BR-03, BR-14, NFR-06 | AC-01, AC-11 | TCOND-08 guest or player opens facility details (`F1`), sees multiple active courts with IDs/names and excludes deleted courts (`AC-01`, `AC-11`); TCOND-09 selects date `D`, sees 30-min slots within opening hours with `AVAILABLE`, `HELD`, `BOOKED`, `BLOCKED`/`Unavailable` (`AC-11`); TCOND-10 per-slot price reflects `court_price.effective_from ≤ slot.startTime` (`FR-07`); TCOND-11 switches date (`UC-04`) or browses and leaves without creating a hold (`UC-04 A1`); TCOND-12 date with no selectable slots / closed weekday displays status (`UC-04 E1`); TCOND-13 unknown facility (`404`) or invalid date (`400`). |
| Cross-cutting | NFR-06 | — | TCOND-14 load test 100 requests per endpoint (search and availability) across 50 concurrent users in demo environment, P95 ≤ 2.0 s per endpoint. |

## 3. Equivalence Partitioning and Boundary Value Analysis

Only constraints stated in PA2 or PA3 (`API-AUTH`, `API-FAC`, `DB-TBL-01`–`08`) are tested; unstated limits are listed in Section 6.

### 3.1 Search & filter inputs (`GET /facilities`, `UC-03`)

| Parameter | Valid partitions | Invalid partitions | Boundary / Special cases | Source | TC |
| --- | --- | --- | --- | --- | --- |
| Auth state | Guest (no token); `PLAYER`; `FACILITY_OWNER` | — | Guest without token must succeed (`200`) | FR-04, BR-14, AC-01 | TC-040, TC-041 |
| `sportId` | Existing sport ID; omitted | Non-existent numeric ID; non-numeric string | `sportId` matching only `F1` & `F3` (Badminton) vs `F2` (Football) | FR-04, AC-09, API-FAC | TC-040, TC-047 |
| `district` | Existing district (`"Thủ Đức"`); omitted | District with zero facilities (`"Quận 12"`) → empty list `200` | Exact seeded district used (`OP` if case/trim rules added) | FR-04, AC-09, UC-03 E1 | TC-040, TC-045 |
| `amenityIds` | Omitted (`UC-03 A1`); 1 amenity; multiple amenities (`AND` semantics — facility must have all selected amenities) | Unknown amenity ID (`400` or empty, `OP-3`) | `F1` (`Parking`+`Showers`) vs `F4` (`Parking` only) vs `F3` (`Water` only) under Badminton + Thủ Đức | FR-05, AC-10, UC-03 A1 | TC-042, TC-043, TC-044, TC-048 |
| `keyword` | Substring matching facility name (`"CourtConnect"`); omitted | Non-matching string → empty list `200` | — | API-FAC, UC-03 E1 | TC-045, TC-049 |
| `page`, `limit` | Positive integers (`page ≥ 1`, `limit ≥ 1`); omitted | `page ≤ 0`, `limit ≤ 0`, non-integer (`400 VALIDATION_ERROR`) | `page = 1, limit = 1` (boundary) | API-FAC | TC-049, TC-047 |

### 3.2 Facility details & schedule inputs (`GET /facilities/:facilityId`, `GET /facilities/:facilityId/schedule`, `UC-04`)

| Parameter / Output | Valid partitions | Invalid partitions | Boundary values | Source | TC |
| --- | --- | --- | --- | --- | --- |
| `facilityId` | Existing facility ID (`F1` with `≥ 2` active courts) | Non-existent ID (`"99999"`) → `404 FACILITY_NOT_FOUND`; malformed ID → `400` | Facility with soft-deleted court `C3` (`DELETED` excluded from schedule) | FR-06, AC-11, API-FAC, DB-TBL-07 | TC-050, TC-055, TC-056 |
| `date` | Valid `YYYY-MM-DD` (open weekday vs closed weekday `UC-04 E1`) | Missing `date`; malformed (`"2026-13-40"`, `"abc"`) → `400 INVALID_DATE` | Open weekday shows 06:00–22:00 (32 slots of 30 min); closed weekday shows 0 selectable slots | FR-08, API-FAC, DB-TBL-06, UC-04 E1 | TC-050, TC-054, TC-057 |
| Slot alignment & statuses | 30-min intervals (`:00`, `:30`) with `AVAILABLE`, `HELD`, `BOOKED`, `BLOCKED` (UI `Unavailable`) | — | Opening slot `06:00–06:30`, closing slot `21:30–22:00`; all 4 statuses visible on `D` | FR-08, AC-11, BR-03 | TC-050, TC-051, TC-052 |
| Displayed slot price | Latest `court_price.effective_from ≤ slot.startTime` | — | `C1` at `18:00` shows `100000`; `C1` at `18:30` shows `120000` (exact boundary) | FR-07, API-FAC, DB-TBL-08 | TC-053 |

### 3.3 Account inputs (`POST /auth/register`, `POST /auth/login`, `GET /auth/me` — Trí)

| Parameter | Valid partitions | Invalid partitions | Boundary / special cases | Source | TC |
| --- | --- | --- | --- | --- | --- |
| `name` (register) | Non-blank text | Missing, empty, blank | — | API-AUTH, DB-TBL-01 | TC-006 |
| `email` (register) | New, unique email | Missing or blank; already registered → `409 EMAIL_OR_PHONE_EXISTS` | Format, case and whitespace rules are not stated (`OP-6`) | API-AUTH, DB-TBL-01 | TC-001, TC-006, TC-007 |
| `phone` (register) | ≥ 8 characters, not yet registered | 1–7 characters; missing or blank; already registered → `409` | 7 (invalid), 8 (valid) | API-AUTH, DB-TBL-01 | TC-003, TC-005, TC-006, TC-008 |
| `password` (register) | ≥ 8 characters | 1–7 characters; missing or blank | 7 (invalid), 8 (valid); no maximum stated (`OP-5`) | API-AUTH, NFR-05 | TC-001, TC-003, TC-004, TC-006 |
| `role` (register) | `PLAYER`; `FACILITY_OWNER` | Any other value (for example `ADMIN`); missing | — | API-AUTH, DB-TBL-01 | TC-001, TC-002, TC-009 |
| `email`, `password` (login) | Registered email with matching password | Wrong password; unregistered email → `401 INVALID_CREDENTIALS`; blank fields | — | API-AUTH, UC-02 E1 | TC-012, TC-014, TC-015, TC-016 |
| `Authorization` header (`GET /auth/me`) | Valid Bearer token | Missing; malformed or invalid token → `401 UNAUTHORIZED` | — | API-AUTH | TC-017 |
| Entry point to login | Direct from UI-03; from `Proceed to booking` as guest | — | Valid and invalid credentials on both entry points (`DT-03`) | FR-23, AC-02, AC-03 | TC-012, TC-014, TC-018, TC-019 |

## 4. Decision Tables

### 4.1 `DT-01` — Facility Search & Filter Combinations (`GET /facilities`, `UC-03`)

| Condition / Action | R1 | R2 | R3 | R4 | R5 | R6 |
| --- | --- | --- | --- | --- | --- | --- |
| C1 Caller is Guest (no token) or signed-in User | Guest/User | Guest/User | Guest/User | Guest/User | Guest/User | Guest/User |
| C2 Query parameters syntactically valid (`page ≥ 1`, `limit ≥ 1`, valid IDs) | N | Y | Y | Y | Y | Y |
| C3 `sportId` & `district` filters supplied | — | N | Y | Y | Y | Y |
| C4 `amenityIds` filter supplied | — | — | N | Y | Y | Y |
| C5 At least one facility matches all supplied criteria | — | Y | Y | Y | N | Y (changed) |
| **A1** `400 VALIDATION_ERROR` | X | | | | | |
| **A2** `200` returning all matching facilities (`UC-03 A1` when `sportId`/`district` supplied and no amenity; unfiltered/keyword when omitted) | | X | X | | | |
| **A3** `200` returning facilities matching sport, location and selected amenities (`AC-09`, `AC-10`) | | | | X | | |
| **A4** `200` empty `items: []`, `total: 0`; UI prompts user to adjust criteria (`UC-03 E1`) | | | | | X | |
| **A5** User updates criteria and re-runs search (`UC-03 A2`), list refreshes | | | | | | X |
| **Test cases** | TC-047 | TC-049 | TC-040, TC-041, TC-042 | TC-043, TC-044 | TC-045 | TC-046 |

### 4.2 `DT-02` & `DT-03` — Account Registration and Sign-in (`UC-01`, `UC-02` — Trí)

#### `DT-02` Registration (`POST /auth/register`)

Each test case violates exactly one condition, because `API-AUTH` does not say whether validation (`400`) or uniqueness (`409`) is checked first (`OP-9`).

| Condition / Action | R1 | R2 | R3 | R4 | R5 | R6 | R7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C1 All required fields present and non-blank (`name`, `email`, `phone`, `password`, `role`) | N | Y | Y | Y | Y | Y | Y |
| C2 Password has ≥ 8 characters | — | N | Y | Y | Y | Y | Y |
| C3 Phone has ≥ 8 characters | — | — | N | Y | Y | Y | Y |
| C4 Role is `PLAYER` or `FACILITY_OWNER` | — | — | — | N | Y | Y | Y |
| C5 Email is not yet registered | — | — | — | — | N | Y | Y |
| C6 Phone is not yet registered | — | — | — | — | — | N | Y |
| **A1** `400 VALIDATION_ERROR`, no account created | X | X | X | X | | | |
| **A2** `409 EMAIL_OR_PHONE_EXISTS`, no second account, existing account unchanged | | | | | X | X | |
| **A3** `201` with `user { id, name, email, phone, role }`, hash stored (`NFR-05`), guest returns to login (`AC-04`) | | | | | | | X |
| **Test cases** | TC-006 | TC-004 | TC-005 | TC-009 | TC-007 | TC-008 | TC-001, TC-002, TC-003 |

*(In `DT-02` R7: API cases `TC-002`, `TC-003` verify HTTP `201` and JSON `user { id, name, email, phone, role }` without password fields; E2E case `TC-001` verifies browser navigation back to the Sign in page per `AC-04`.)*

#### `DT-03` Sign in and `Proceed to booking` (`UC-02`, `FR-23`, `AC-02`, `AC-03`)

| Condition / Action | R1 | R2 | R3 | R4 |
| --- | --- | --- | --- | --- |
| C1 Login started from `Proceed to booking` as a guest with slots selected | Y | N | Y | N |
| C2 Credentials are valid | N | N | Y | Y |
| **A1** `401 INVALID_CREDENTIALS`, error shown, user stays logged out, retry allowed; **no hold is created** | X | X | | |
| **A2** `200` with `accessToken` and `user`; user lands on the **Home page** with **no hold** and **no slots carried over**; the user must select again (`AC-03`) | | | X | |
| **A3** `200` with `accessToken` and `user`; user lands on the Home page with functions enabled for the role | | | | X |
| **Test cases** | TC-019 | TC-014 | TC-018 | TC-012, TC-013 |

*(In `DT-03` R4: API case `TC-013` verifies HTTP `200`, `accessToken`, and `user.role = FACILITY_OWNER`; E2E case `TC-012` verifies browser navigation to the Home page `UI-01`.)*

## 5. Non-Functional Verification (`NFR-05` & `NFR-06`)

| NFR | Scope & Design | Pass Threshold | TC |
| --- | --- | --- | --- |
| **NFR-05** Password security *(Account — Trí)* | Register two accounts with the **same** password through `POST /auth/register`. Read `app_user.password_hash` in PostgreSQL. Check: hash differs from plain text, uses the PA3 algorithm prefix (bcrypt `$2a$`/`$2b$`/`$2y$` or Argon2 `$argon2`), the two hashes differ (per-user salt), no row stores plain text, login works with plain password and fails with the hash string. Verify register/login responses contain no password fields. | Only password hashes are stored (PA2 `NFR-05`); no plain-text password in `app_user`; responses never contain `password` or `password_hash`. Design-level only; not yet executed. | TC-011, TC-022 |
| **NFR-06** Search & availability performance *(Discovery — Vĩ)* | In the demo environment (Test Plan §2.5.1), seed synthetic facilities/courts/schedule entries (`DB-Q01`–`DB-Q03` indexes active). Run two separate 50-concurrent-user load runs (`k6` or `Autocannon`): **100 requests** to `GET /facilities?...` (`TC-060`) and **100 requests** to `GET /facilities/:id/schedule?date=D` (`TC-061`). Compute the 95th-percentile latency (`P95`) independently for each endpoint from the 100 measured response durations. | **P95 ≤ 2.0 seconds** for search (`TC-060`) AND **P95 ≤ 2.0 seconds** for availability (`TC-061`), zero 5xx errors, valid JSON payloads. Design-level only; not yet executed. | TC-060, TC-061 |

## 6. Open Points for Reviewer and Integration

| # | Point | Proposed handling |
| --- | --- | --- |
| OP-1 | Account part (`TC-001–022`, 2 detailed specs) from `@nmt1206` ([PR #59](https://github.com/buikhoa130406/se-project-t04/pull/59) `6d0c1d9`) is now integrated. | Vĩ reviews Account (`TC-001–022`); Trí reviews Facility Discovery (`TC-040–061`). |
| OP-2 | Multiple `amenityIds` semantics (`AND` vs `OR`) and unstated `limit`/`keyword` max bounds in `API-FAC`. | **Confirmed with API owner (`#12`):** `amenityIds` uses **`AND`** semantics (narrowing filter: facility must have all selected amenities per `AC-10`; verified by `F1` vs `F4` in `TC-044`). No arbitrary max `limit`/`keyword` boundary invented. |
| OP-3 | `API-FAC` does not state whether an unknown `amenityId` returns `400` or `200` empty list. | `TC-048` checks deterministic non-5xx handling (`400` or empty `200`); confirm before PA5. |
| OP-4 | Demo server hardware specs for `NFR-06` (`50` concurrent users, `100` requests per endpoint) await Test Plan §2.5.1 confirmation. | Record exact host CPU/RAM/OS when running `TC-060`/`TC-061` in PA5. |
| OP-5 | `API-AUTH` states minimum lengths (`password ≥ 8`, `phone ≥ 8`) but no maximum for any field. | Only the `7` / `8` boundary is tested. No maximum is invented. |
| OP-6 | Email format, letter case and whitespace trimming (does `A@x.com` equal `a@x.com` for uniqueness?) are not stated. | Not tested. Uniqueness is tested with an identical email. Confirm before PA5. |
| OP-7 | Phone format beyond `"≥ 8 characters"` (digits only, leading `+`) is not stated. | Synthetic 10-digit numbers are used. No format rule is tested. |
| OP-8 | `API-AUTH` lists only `400`/`409` for register and `401` for login. The result for an invalid `role` (`TC-009`) and blank login fields (`TC-016`) is not stated. | `TC-009` expects `400 VALIDATION_ERROR`. `TC-016` expects a non-`5xx` rejection (`400` or `401`) and no token. Confirm before PA5. |
| OP-9 | The order of validation (`400`) and uniqueness (`409`) checks is not stated. | Every registration test violates one condition only (`DT-02`). |
| OP-10 | Token expiry, logout, lockout after failed attempts and rate limiting are not stated in PA2 or PA3. | Out of scope for PA4 design; no test is written for them. |
| OP-11 | After login from `Proceed to booking`, PA2 `AC-03` says the user "must select again". It does not say whether the screen keeps the old selection visually. | `TC-018` expects no hold and no slots carried over. Align wording with Booking `TC-114` (4.1.2). |
