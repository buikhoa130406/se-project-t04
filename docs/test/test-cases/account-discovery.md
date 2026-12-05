# Test Cases — Account & Facility Discovery (Task 4.1.4)

- **Issue:** [#46](https://github.com/buikhoa130406/se-project-t04/issues/46) · Range `TC-001` to `TC-099`
- **Design:** [`../test-design/account-discovery.md`](../test-design/account-discovery.md) (shared fixture aligned with Test Plan §2.5.2–2.5.3 in Section 1.3)
- **Status:** Designed only (design-level specifications). Actual results are recorded in PA5.
- **Ownership note:** `TC-001–039` (Account: `UC-01`, `UC-02`, `NFR-05`) are reserved for `@nmt1206` per Issue #46 reassignment. `TC-040–099` (Facility Discovery: `UC-03`, `UC-04`, `NFR-06`) are authored by `@Lysivi2005`.

## 1. Account Test Cases (`TC-001–039` — Reserved for `@nmt1206`)

*Pending integration of Trí's `UC-01`, `UC-02`, `AC-02`/`AC-03`/`AC-04`, and `NFR-05` test cases (`TC-001–039` and 2 detailed specifications).*

## 2. Facility Discovery Test Case List (`TC-040–099` — `@Lysivi2005`)

### 2.1 Search and filter facilities (`UC-03`)

| ID | Title | Req. / UC | Technique | Priority | Automated? |
| --- | --- | --- | --- | --- | --- |
| TC-040 | Search facilities by sport and district as guest without login | UC-03, FR-04, BR-14, AC-01, AC-09 | UC, DT R3 | High | API |
| TC-041 | Search facilities by sport and district as signed-in player | UC-03, FR-04, AC-09 | UC, DT R3 | Medium | API |
| TC-042 | Search facilities without amenity filter | UC-03 A1, FR-04 | EP, DT R2 | Medium | API |
| TC-043 | Filter search results by single amenity | UC-03, FR-05, AC-01, AC-10 | EP, DT R4 | High | API |
| TC-044 | Filter search results by multiple amenities | UC-03, FR-05, AC-10 | EP, DT R4 | Medium | API |
| TC-045 | Search facilities with non-matching district or keyword returning empty list | UC-03 E1, FR-04 | EP, DT R5 | High | E2E |
| TC-046 | Update search and filter criteria after viewing results | UC-03 A2, FR-04, FR-05 | UC, DT R6 | Medium | E2E |
| TC-047 | Reject facility search with invalid pagination or non-numeric sportId | UC-03, API-FAC | BVA, DT R1 | Medium | API |
| TC-048 | Search facilities with unknown amenityId handled without server error | UC-03, API-FAC | EP | Low | API |
| TC-049 | Search facilities by keyword with boundary pagination limit equals 1 | UC-03, API-FAC | BVA, DT R2 | Medium | API |

### 2.2 Facility details and court availability (`UC-04`)

| ID | Title | Req. / UC | Technique | Priority | Automated? |
| --- | --- | --- | --- | --- | --- |
| TC-050 | View facility details, courts, prices and 30-min slots on open date as guest | UC-04, FR-06, FR-07, FR-08, BR-14, AC-01, AC-11 | UC, EP | High | API |
| TC-051 | Display all four slot statuses across multiple courts on UI-06 | UC-04, FR-08, AC-11 | EP | High | E2E |
| TC-052 | Switch selected date on facility availability screen | UC-04, FR-08 | UC | Medium | E2E |
| TC-053 | Display effective-dated slot prices across 18:30 boundary on Court 1 | UC-04, FR-07, AC-11, DB-TBL-08 | BVA | High | API |
| TC-054 | View availability on closed weekday with no selectable slots | UC-04 E1, FR-08, DB-TBL-06 | EP | Medium | E2E |
| TC-055 | Exclude soft-deleted courts from facility availability schedule | UC-04, FR-06, DB-TBL-07 | EP | Medium | API |
| TC-056 | Return 404 when requesting details or schedule for non-existent facility | UC-04, API-FAC | EP | Medium | API |
| TC-057 | Return 400 INVALID_DATE when requesting schedule with missing or malformed date | UC-04, API-FAC | EP | Medium | API |
| TC-058 | Browse facility details and leave without creating any hold | UC-04 A1, BR-14 | UC | Medium | E2E |
| TC-059 | Verify separate branches of same owner appear with distinct facility IDs and schedules | UC-04, BR-03, BR-10 | EP | Low | API |

### 2.3 Performance verification (`NFR-06`)

| ID | Title | Req. / UC | Technique | Priority | Automated? |
| --- | --- | --- | --- | --- | --- |
| TC-060 | Measure facility search P95 response time across 100 requests with 50 concurrent users | NFR-06, UC-03, FR-04 | Performance / Load | High | API |
| TC-061 | Measure facility availability P95 response time across 100 requests with 50 concurrent users | NFR-06, UC-04, FR-08 | Performance / Load | High | API |

**Coverage summary (Facility Discovery):** 22 test cases (`TC-040`–`TC-061`). Every rule in `DT-01` (R1–R6) and all `UC-03`/`UC-04` flows (`AC-01`, `AC-09`, `AC-10`, `AC-11`, `NFR-06`) are covered. Two detailed specifications are provided below per Issue #46.

## 3. Detailed Test Case Specifications (Facility Discovery — 2 Cases)

Common fixture: Section 1.3 of [`../test-design/account-discovery.md`](../test-design/account-discovery.md) (`F1` `"CourtConnect Center"` Badminton / Thủ Đức / Parking+Showers / 06:00–22:00, `C1` VND 100,000 before 18:30 and VND 120,000 from 18:30, `C2` VND 100,000; `F2` `"Eastside Arena"` Football / Quận 7 / Parking; `F3` `"North Badminton Club"` Badminton / Thủ Đức / Water).

### TC-040 — Search facilities by sport and district as guest without login

| Field | Content |
| --- | --- |
| Requirement / UC | UC-03, FR-04, BR-14, AC-01, AC-09; `API-FAC`; `DT-01` R3 |
| Technique | Use-case based, decision table (`DT-01` R3) |
| Priority | High |
| Preconditions | Unauthenticated guest session (no `Authorization` header). Seeded facilities `F1`, `F2`, `F3` exist in PostgreSQL (`DB-Q01` index active). |
| Test data | `GET /api/v1/facilities?sportId=<BadmintonId>&district=Th%E1%BB%A7%20%C4%90%E1%BB%A9c` (and equivalent UI-01/UI-02 search inputs: Sport = Badminton, Location = Thủ Đức, no amenity filter selected). |
| Test steps | 1. Send the `GET /facilities` request without an authentication token. 2. Inspect HTTP status and JSON `items` / `total`. 3. Optionally apply `amenityIds` for `"Parking"` + `"Showers"` (`TC-043`/`TC-044` follow-on) or compare against seeded facilities. |
| Expected result | Step 1–2: `200 OK` without requiring login; `items` contains both `F1` (`"CourtConnect Center"`) and `F3` (`"North Badminton Club"`), and excludes `F2` (different sport and district). No matching Badminton facility in Thủ Đức is omitted (`AC-09`). Each item includes `id` (string), `name`, `address`, `district`, `sportId`, `minPrice`, `openTime`, `closeTime`. No hold or session record is created. |
| Postconditions | Database unchanged (read-only query). |

### TC-050 — View facility details, courts, prices and 30-min slots on open date as guest

| Field | Content |
| --- | --- |
| Requirement / UC | UC-04, FR-06, FR-07, FR-08, BR-03, BR-14, AC-01, AC-11; `API-FAC`, `DB-Q03` |
| Technique | Use-case based, equivalence partitioning |
| Priority | High |
| Preconditions | Unauthenticated guest session (no token). `F1` (`"CourtConnect Center"`) has active courts `C1` and `C2` (`06:00–22:00` `Asia/Ho_Chi_Minh`). On open date `D`: `C1` `08:00` is free, `09:00` has an active hold, `10:00` has a confirmed booking, `11:00` has an owner block; `C2` `08:00` is free. |
| Test data | `GET /api/v1/facilities/<F1>` and `GET /api/v1/facilities/<F1>/schedule?date=D` (UI-05 / UI-06). |
| Test steps | 1. Call `GET /facilities/<F1>` as guest. 2. Call `GET /facilities/<F1>/schedule?date=D` as guest. 3. Open `UI-05`/`UI-06` for `F1` on date `D` without logging in, then inspect slots and leave without clicking `Proceed to booking`. |
| Expected result | Step 1: `200 OK`; returns `F1` details, amenities (`Parking`, `Showers`), `operatingHours`, and both active courts (`C1`, `C2`) with their IDs, names and `currentPricePerSlot`. Step 2: `200 OK`; returns `date = D`, `serverNow`, and 32 consecutive 30-minute slots (`06:00`–`22:00`) per court. On `C1`, `08:00` is `AVAILABLE` (`100000`), `09:00` is `HELD`, `10:00` is `BOOKED`, `11:00` is `BLOCKED`, `18:30` is `AVAILABLE` (`120000`); on `C2`, `08:00` is `AVAILABLE` (`100000`). Step 3: `UI-06` displays all four statuses (`BLOCKED` shown as `Unavailable`) without login, and no hold is created. |
| Postconditions | Database unchanged (no hold created). |

## 4. Self-Check (Facility Discovery Portion)

- [x] Covers `UC-03`, `UC-04`, guest access (`BR-14`, `AC-01`), search/filter (`AC-09`, `AC-10`), multi-court 30-minute slots & effective-dated prices (`AC-11`), empty results (`UC-03 E1`), closed day (`UC-04 E1`), and `NFR-06` (100 requests, 50 concurrent users, P95 ≤ 2.0 s).
- [x] Every rule in `DT-01` (R1–R6) maps to at least one test case.
- [x] IDs stay strictly in `TC-040–061` (within `TC-040–099` assigned to `@Lysivi2005`), leaving `TC-001–039` free for `@nmt1206` (Account) without collision.
- [x] Design-level only; no actual results or execution claims recorded.
