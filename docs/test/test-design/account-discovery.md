# Test Design — Account & Facility Discovery (Task 4.1.4)

- **Issue:** [#46](https://github.com/buikhoa130406/se-project-t04/issues/46) · WBS 4.1.4 · PA4
- **Integrating owner & Facility Discovery author:** Lý Sĩ Vĩ (`@Lysivi2005`) — `UC-03`, `UC-04`, `NFR-06` (`TC-040–099`, 2 detailed cases)
- **Account author (pending integration):** Nguyễn Minh Trí (`@nmt1206`) — `UC-01`, `UC-02`, `AC-03`, `NFR-05` (`TC-001–039`, 2 detailed cases)
- **Reviewers:** Trí reviews Facility Discovery (`TC-040–099`); Vĩ reviews Account (`TC-001–039`); Khoa checks traceability (`#45`) and integration consistency.
- **Test case range:** `TC-001–099` (`TC-001–039` reserved for Account; `TC-040–099` for Facility Discovery). The list and detailed specifications are in [`../test-cases/account-discovery.md`](../test-cases/account-discovery.md).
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
| Slot selection, 5-minute hold, confirm, player cancel, NFR-02/03 | 4.1.2 Booking & Hold (`TC-101–199`, `#44`) | Not repeated. Guest `Proceed to booking` (`AC-02`, `AC-03`) coordinates between Account (`TC-001–039`) and Booking (`TC-114`). |
| Owner creating/editing facilities, courts, prices, hours and blocks | 4.1.5 Owner Management (`TC-201–299`, `#47`) | Not repeated. Discovery tests read pre-seeded facilities, courts, prices and schedules. |
| End-to-end multi-feature journeys, NFR-01 compatibility, NFR-07 usability | 4.1.6 System & Acceptance (`TC-301–399`, `#48`) | Not repeated. |

### 1.3 Shared test data and environment (aligned with Test Plan §2.5.2–2.5.3)

- **Synthetic accounts:** `player1@test.courtconnect.local` (`P1`), `owner1@test.courtconnect.local` (`O1`), and an unauthenticated guest session.
- **Seeded facilities:**
  - `F1` (`"CourtConnect Center"`, `sport`: Badminton, `district`: `"Thủ Đức"`, `operatingHours`: 06:00–22:00 `Asia/Ho_Chi_Minh`, `amenities`: `["Parking", "Showers"]`; `C1` VND 100,000 before 18:30 and VND 120,000 from 18:30; `C2` VND 100,000).
  - `F2` (`"Eastside Arena"`, `sport`: Football, `district`: `"Quận 7"`, `amenities`: `["Parking"]`).
  - `F3` (`"North Badminton Club"`, `sport`: Badminton, `district`: `"Thủ Đức"`, `amenities`: `["Water"]`).
- **Pre-seeded schedule on date `D` for `F1` (`UC-04`, `AC-11`):** `C1` has `08:00` `AVAILABLE`, `09:00` `HELD`, `10:00` `BOOKED`, `11:00` `BLOCKED` (shown as `Unavailable` on `UI-06`); `C2` has `08:00` `AVAILABLE`.
- **Priority & automation:** Priority uses `Critical` (security/NFR-05), `High` (core Must flows and NFR-06), `Medium`, `Low`. `Automated?` uses `API`, `E2E`, or `Manual` (Load tool for `NFR-06` is marked `API`).

## 2. Requirement Map (UC → FR/BR/AC → Test Conditions)

### 2.1 Account (`UC-01`, `UC-02` — Trí `TC-001–039`, placeholder for integration)

| UC | Requirements | Acceptance criteria | Planned scope (to be filled from Trí's contribution) |
| --- | --- | --- | --- |
| UC-01 Register an account | FR-01, FR-24, BR-14, NFR-05 | AC-04 | Valid registration (`PLAYER` / `FACILITY_OWNER`), return to login (`AC-04`), cancel registration (`A1`), invalid/missing fields & duplicate email/phone (`E1`), password stored as hash (`NFR-05`). |
| UC-02 Sign in | FR-01, FR-23, FR-24, BR-14, NFR-04, NFR-05 | AC-02, AC-03 | Valid login returns to Home (`UC-02`), guest `Proceed to booking` requires login with no hold (`AC-02`), post-login returns to Home to reselect (`AC-03`), invalid credentials (`E1`). |

### 2.2 Facility Discovery (`UC-03`, `UC-04` — Vĩ `TC-040–099`)

| UC | Requirements | Acceptance criteria | Test conditions (TCOND) |
| --- | --- | --- | --- |
| UC-03 Search and filter facilities | FR-04, FR-05, BR-14, NFR-06 | AC-01, AC-09, AC-10 | TCOND-01 guest searches by sport and location without login (`AC-01`, `AC-09`); TCOND-02 optional amenity filter omitted (`UC-03 A1`); TCOND-03 single/multiple amenity filter narrows results (`AC-10`); TCOND-04 keyword search & pagination; TCOND-05 no matching results message (`UC-03 E1`); TCOND-06 change criteria and re-search (`UC-03 A2`); TCOND-07 invalid query parameters rejected (`400 VALIDATION_ERROR`). |
| UC-04 View facility details and court availability | FR-06, FR-07, FR-08, BR-03, BR-14, NFR-06 | AC-01, AC-11 | TCOND-08 guest or player opens facility details (`F1`), sees multiple active courts with IDs/names and excludes deleted courts (`AC-01`, `AC-11`); TCOND-09 selects date `D`, sees 30-min slots within opening hours with `AVAILABLE`, `HELD`, `BOOKED`, `BLOCKED`/`Unavailable` (`AC-11`); TCOND-10 per-slot price reflects `court_price.effective_from ≤ slot.startTime` (`FR-07`); TCOND-11 switches date (`UC-04`) or browses and leaves without creating a hold (`UC-04 A1`); TCOND-12 date with no selectable slots / closed weekday displays status (`UC-04 E1`); TCOND-13 unknown facility (`404`) or invalid date (`400`). |
| Cross-cutting | NFR-06 | — | TCOND-14 load test 100 search/availability requests across 50 concurrent users in demo environment, P95 ≤ 2.0 s. |

## 3. Equivalence Partitioning and Boundary Value Analysis (Facility Discovery)

Only constraints stated in PA2 or PA3 (`API-FAC`, `DB-TBL-02`–`08`) are tested; unstated limits (such as max keyword length or max page size) are listed in Section 6.

### 3.1 Search & filter inputs (`GET /facilities`, `UC-03`)

| Parameter | Valid partitions | Invalid partitions | Boundary / Special cases | Source | TC |
| --- | --- | --- | --- | --- | --- |
| Auth state | Guest (no token); `PLAYER`; `FACILITY_OWNER` | — | Guest without token must succeed (`200`) | FR-04, BR-14, AC-01 | TC-040, TC-041 |
| `sportId` | Existing sport ID; omitted | Non-existent numeric ID; non-numeric string | `sportId` matching only `F1` & `F3` (Badminton) vs `F2` (Football) | FR-04, AC-09, API-FAC | TC-040, TC-047 |
| `district` | Existing district (`"Thủ Đức"`); omitted | District with zero facilities (`"Quận 12"`) → empty list `200` | Case/trim handling not invented; exact seeded district used | FR-04, AC-09, UC-03 E1 | TC-040, TC-045 |
| `amenityIds` | Omitted (`UC-03 A1`); 1 amenity; multiple amenities | Unknown amenity ID (`400` or empty) | Facility must have all selected amenities (`F1` has Parking+Showers, `F3` has Water only) | FR-05, AC-10, UC-03 A1 | TC-042, TC-043, TC-044, TC-048 |
| `keyword` | Substring matching facility name (`"CourtConnect"`); omitted | Non-matching string → empty list `200` | — | API-FAC, UC-03 E1 | TC-045, TC-049 |
| `page`, `limit` | Positive integers (`page ≥ 1`, `limit ≥ 1`); omitted | `page ≤ 0`, `limit ≤ 0`, non-integer (`400 VALIDATION_ERROR`) | `page = 1, limit = 1` (boundary) | API-FAC | TC-049, TC-047 |

### 3.2 Facility details & schedule inputs (`GET /facilities/:facilityId`, `GET /facilities/:facilityId/schedule`, `UC-04`)

| Parameter / Output | Valid partitions | Invalid partitions | Boundary values | Source | TC |
| --- | --- | --- | --- | --- | --- |
| `facilityId` | Existing facility ID (`F1` with `≥ 2` active courts) | Non-existent ID (`"99999"`) → `404 FACILITY_NOT_FOUND`; malformed ID → `400` | Facility with soft-deleted court `C3` (`DELETED` excluded from schedule) | FR-06, AC-11, API-FAC, DB-TBL-07 | TC-050, TC-055, TC-056 |
| `date` | Valid `YYYY-MM-DD` (open weekday vs closed weekday `UC-04 E1`) | Missing `date`; malformed (`"2026-13-40"`, `"abc"`) → `400 INVALID_DATE` | Open weekday shows 06:00–22:00 (32 slots of 30 min); closed weekday shows 0 selectable slots | FR-08, API-FAC, DB-TBL-06, UC-04 E1 | TC-050, TC-054, TC-057 |
| Slot alignment & statuses | 30-min intervals (`:00`, `:30`) with `AVAILABLE`, `HELD`, `BOOKED`, `BLOCKED` (UI `Unavailable`) | — | Opening slot `06:00–06:30`, closing slot `21:30–22:00`; all 4 statuses visible on `D` | FR-08, AC-11, BR-03 | TC-050, TC-051, TC-052 |
| Displayed slot price | Latest `court_price.effective_from ≤ slot.startTime` | — | `C1` at `18:00` shows `100000`; `C1` at `18:30` shows `120000` (exact boundary) | FR-07, API-FAC, DB-TBL-08 | TC-053 |

## 4. Decision Table — Search & Filter Combinations (`DT-01`, `GET /facilities`)

| Condition / Action | R1 | R2 | R3 | R4 | R5 | R6 |
| --- | --- | --- | --- | --- | --- | --- |
| C1 Caller is Guest (no token) or signed-in User | Guest/User | Guest/User | Guest/User | Guest/User | Guest/User | Guest/User |
| C2 Query parameters syntactically valid (`page ≥ 1`, `limit ≥ 1`, valid IDs) | N | Y | Y | Y | Y | Y |
| C3 `sportId` & `district` filters supplied | — | N | Y | Y | Y | Y |
| C4 `amenityIds` filter supplied | — | — | N | Y | Y | Y |
| C5 At least one facility matches all supplied criteria | — | Y | Y | Y | N | Y (changed) |
| **A1** `400 VALIDATION_ERROR` | X | | | | | |
| **A2** `200` returning all matching facilities (`UC-03 A1` when no amenity) | | X | X | | | |
| **A3** `200` returning only facilities matching sport, location AND all selected amenities (`AC-09`, `AC-10`) | | | | X | | |
| **A4** `200` empty `items: []`, `total: 0`; UI prompts user to adjust criteria (`UC-03 E1`) | | | | | X | |
| **A5** User updates criteria and re-runs search (`UC-03 A2`), list refreshes | | | | | | X |
| **Test cases** | TC-047 | TC-042, TC-049 | TC-040, TC-041 | TC-043, TC-044 | TC-045 | TC-046 |

## 5. Non-Functional Verification (`NFR-05` & `NFR-06`)

| NFR | Scope & Design | Pass Threshold | TC |
| --- | --- | --- | --- |
| **NFR-05** Password security *(Account — Trí)* | Register accounts via `POST /auth/register`, then inspect `app_user.password_hash` in PostgreSQL. | No plain-text password stored; only bcrypt/Argon2 hash strings appear. | `TC-001–039` *(pending Trí)* |
| **NFR-06** Search & availability performance *(Discovery — Vĩ)* | In the demo environment (Test Plan §2.5.1), seed synthetic facilities/courts/schedule entries (`DB-Q01`–`DB-Q03` indexes active). Run a load test of **100 requests** (split across `GET /facilities?...` and `GET /facilities/:id/schedule?date=D`) under **50 concurrent users** using `k6` or `Autocannon`. | **P95 response time ≤ 2.0 seconds**, zero 5xx errors, all responses return valid JSON payloads. Design-level only; not yet executed. | TC-060, TC-061 |

## 6. Open Points for Reviewer and Integration

| # | Point | Proposed handling |
| --- | --- | --- |
| OP-1 | Account part (`UC-01`, `UC-02`, `NFR-05`, `TC-001–039`, 2 detailed TCs) is assigned to `@nmt1206` per Issue #46 reassignment and not yet pushed. | Section 2.1 reserves `TC-001–039` cleanly; integrate Trí's commit into this PR once ready without renumbering `TC-040–099`. |
| OP-2 | `API-FAC` does not state whether multiple `amenityIds` use AND (must have all) or OR semantics, nor max `limit` / max `keyword` length. | `TC-044` assumes AND semantics (narrowing filter per `AC-10`); no arbitrary length/limit boundary invented. Confirm with team before PA5. |
| OP-3 | `API-FAC` does not state whether an unknown `amenityId` returns `400` or `200` empty list. | `TC-048` checks deterministic non-5xx handling (`400` or empty `200`); confirm exact behavior before PA5. |
| OP-4 | Demo server hardware specs for `NFR-06` (`50` concurrent users, `100` requests) await Test Plan §2.5.1 confirmation. | Record exact host CPU/RAM/OS when running `TC-060`/`TC-061` in PA5. |
