# Test Cases — Account & Facility Discovery (Task 4.1.4)

- **Issue:** [#46](https://github.com/buikhoa130406/se-project-t04/issues/46) · Range `TC-001` to `TC-099`
- **Design:** [`../test-design/account-discovery.md`](../test-design/account-discovery.md) (shared fixture aligned with Test Plan §2.5.2–2.5.3 in Section 1.3)
- **Status:** Designed only (design-level specifications). Actual results are recorded in PA5.
- **Ownership:** `TC-001–022` (Account: `UC-01`, `UC-02`, `NFR-05`) authored by `@nmt1206` (integrated from [PR #59](https://github.com/buikhoa130406/se-project-t04/pull/59) commit `6d0c1d9`). `TC-040–061` (Facility Discovery: `UC-03`, `UC-04`, `NFR-06`) authored by `@Lysivi2005`.

## 1. Account Test Case List (`TC-001–039` — `@nmt1206`)

### 1.1 Register an account (`UC-01`)

| ID | Title | Req. / UC | Technique | Priority | Automated? |
| --- | --- | --- | --- | --- | --- |
| TC-001 | Verify new player registration succeeds and returns the guest to the login page | UC-01, FR-01, FR-24, BR-14, AC-04 | UC, EP, DT-02 R7 | High | E2E |
| TC-002 | Verify facility owner registration succeeds with role FACILITY_OWNER | UC-01, FR-01, FR-24 | EP, DT-02 R7 | Medium | API |
| TC-003 | Verify registration succeeds when password and phone have exactly 8 characters | UC-01, FR-24, API-AUTH | BVA, DT-02 R7 | High | API |
| TC-004 | Verify registration fails when the password has 7 characters | UC-01 E1, FR-24, API-AUTH | BVA, DT-02 R2 | High | API |
| TC-005 | Verify registration fails when the phone number has 7 characters | UC-01 E1, FR-24, API-AUTH | BVA, DT-02 R3 | High | API |
| TC-006 | Verify registration fails when a required field is missing or blank | UC-01 E1, FR-24, DB-TBL-01 | EP, DT-02 R1 | High | API |
| TC-007 | Verify registration fails when the email is already registered | UC-01 E1, FR-24, DB-TBL-01 | EP, DT-02 R5 | High | API |
| TC-008 | Verify registration fails when the phone number is already registered with another email | UC-01 E1, FR-24, DB-TBL-01 | EP, DT-02 R6 | High | API |
| TC-009 | Verify registration fails when the role is not PLAYER or FACILITY_OWNER | UC-01 E1, FR-01, API-AUTH | EP, DT-02 R4 | Medium | API |
| TC-010 | Verify the guest can return from the registration form to login without creating an account | UC-01 A1, FR-24 | UC | Medium | E2E |
| TC-011 | Verify passwords are stored only as bcrypt or Argon2 hashes after registration | UC-01, UC-02, FR-24, NFR-05, DB-TBL-01 | Requirement-based (NFR) | Critical | API |

### 1.2 Sign in (`UC-02`)

| ID | Title | Req. / UC | Technique | Priority | Automated? |
| --- | --- | --- | --- | --- | --- |
| TC-012 | Verify a player signs in with valid credentials and lands on the Home page | UC-02, FR-01, FR-24, DT-03 R4 | UC, EP | High | E2E |
| TC-013 | Verify a facility owner signs in and receives the FACILITY_OWNER role | UC-02, FR-01, NFR-04, DT-03 R4 | EP | Medium | API |
| TC-014 | Verify login fails with a wrong password, an error is shown and another attempt is allowed | UC-02 E1, FR-24, DT-03 R2 | EP | High | E2E |
| TC-015 | Verify login fails for an unregistered email with the same status and code as a wrong password | UC-02 E1, API-AUTH | EP | Medium | API |
| TC-016 | Verify login is rejected when the email or the password is blank | UC-02 E1, API-AUTH | EP | Medium | API |
| TC-017 | Verify GET /auth/me returns the signed-in user's role with a valid token and 401 without a token | UC-02, FR-01, NFR-04, API-AUTH | EP | Medium | API |
| TC-018 | Verify a guest who selects Proceed to booking must sign in, no hold is created, and after login the Home page is shown with no hold | UC-02, UC-05, FR-23, BR-14, AC-02, AC-03 | UC, DT-03 R3 | High | E2E |
| TC-019 | Verify a failed login after Proceed to booking keeps the guest signed out and creates no hold | UC-02 E1, FR-23, AC-02, DT-03 R1 | DT-03 R1 | High | E2E |
| TC-020 | Verify a newly registered user can sign in with the same email and password | UC-01, UC-02, FR-24, AC-04, NFR-05 | UC | High | API |
| TC-021 | Verify a guest without an account can open registration from login and returns to login after registering | UC-02 A1, UC-01, FR-24, AC-04 | UC | Medium | E2E |
| TC-022 | Verify registration and login responses never include the password or its hash | UC-01, UC-02, NFR-05, API-AUTH | EP | Medium | API |

**Coverage summary (Account):** 22 test cases (`TC-001`–`TC-022`). Every rule of `DT-02` (R1–R7) and `DT-03` (R1–R4) is covered by at least one test case.

## 2. Facility Discovery Test Case List (`TC-040–099` — `@Lysivi2005`)

### 2.1 Search and filter facilities (`UC-03`)

| ID | Title | Req. / UC | Technique | Priority | Automated? |
| --- | --- | --- | --- | --- | --- |
| TC-040 | Search facilities by sport and district as guest without login | UC-03, FR-04, BR-14, AC-01, AC-09 | UC, DT-01 R3 | High | API |
| TC-041 | Search facilities by sport and district as signed-in player | UC-03, FR-04, AC-09 | UC, DT-01 R3 | Medium | API |
| TC-042 | Search facilities with sport and district and no amenity filter | UC-03 A1, FR-04 | EP, DT-01 R3 | Medium | API |
| TC-043 | Filter search results by single amenity | UC-03, FR-05, AC-01, AC-10 | EP, DT-01 R4 | High | API |
| TC-044 | Filter search results by multiple amenities using AND semantics (excluding partial-match F4) | UC-03, FR-05, AC-10 | EP, DT-01 R4 | Medium | API |
| TC-045 | Search facilities with non-matching district or keyword returning empty list | UC-03 E1, FR-04 | EP, DT-01 R5 | High | E2E |
| TC-046 | Update search and filter criteria after viewing results | UC-03 A2, FR-04, FR-05 | UC, DT-01 R6 | Medium | E2E |
| TC-047 | Reject facility search with invalid pagination or non-numeric sportId | UC-03, API-FAC | BVA, DT-01 R1 | Medium | API |
| TC-048 | Search facilities with unknown amenityId handled without server error | UC-03, API-FAC | EP | Low | API |
| TC-049 | Search facilities by keyword without sport or district using pagination limit equals 1 | UC-03, API-FAC | BVA, DT-01 R2 | Medium | API |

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

**Coverage summary (Integrated):** 44 test cases (`TC-001`–`TC-022` Account + `TC-040`–`TC-061` Facility Discovery). Every rule in `DT-01` (R1–R6), `DT-02` (R1–R7), and `DT-03` (R1–R4) has at least one test case. Four detailed specifications follow (2 Account + 2 Discovery).

## 3. Detailed Test Case Specifications (4 Cases)

Common fixture: Section 1.3 of [`../test-design/account-discovery.md`](../test-design/account-discovery.md) (`P1` `player1@test.courtconnect.local` / `0900000001`, `O1` `owner1@test.courtconnect.local` / `0900000002`, `makePassword(n)`; `F1` `"CourtConnect Center"` Badminton / Thủ Đức / Parking+Showers / 06:00–22:00, `C1` VND 100,000 before 18:30 and VND 120,000 from 18:30, `C2` VND 100,000; `F2` `"Eastside Arena"` Football / Quận 7 / Parking; `F3` `"North Badminton Club"` Badminton / Thủ Đức / Water).

### TC-011 — Verify passwords are stored only as bcrypt or Argon2 hashes after registration

| Field | Content |
| --- | --- |
| Requirement / UC | UC-01, UC-02, FR-24, NFR-05; `API-AUTH`, `DB-TBL-01` |
| Technique | Requirement-based verification of a non-functional requirement |
| Priority | Critical |
| Preconditions | Demo or integration environment with PostgreSQL 16 and a direct read connection to `app_user` for the tester. The emails `hashcheck1@test.courtconnect.local` and `hashcheck2@test.courtconnect.local` and the phones `0900000101` and `0900000102` do not exist. The back end uses bcrypt or Argon2 as stated in `API-AUTH`. |
| Test data | Users `U1` (name `Hash Check One`, email `hashcheck1@test.courtconnect.local`, phone `0900000101`) and `U2` (name `Hash Check Two`, email `hashcheck2@test.courtconnect.local`, phone `0900000102`). Both have role `PLAYER` and the **same** password `PW`, produced by `makePassword(12)`, so that two identical passwords can be compared. |
| Test steps | 1. Send `POST /auth/register` for `U1` with `PW`. 2. Send `POST /auth/register` for `U2` with the same `PW`. 3. Run `SELECT email, password_hash FROM app_user WHERE email IN ('hashcheck1@test.courtconnect.local','hashcheck2@test.courtconnect.local');`. 4. Compare each `password_hash` with `PW`, check its prefix and length. 5. Run `SELECT count(*) FROM app_user WHERE password_hash = '<PW>';`. 6. Send `POST /auth/login` for `U1` with `PW`. 7. Send `POST /auth/login` for `U1` using the stored `password_hash` string of `U1` as the password. |
| Expected result | Steps 1–2: `201` each, body `user { id, name, email, phone, role }` with no `password` or `password_hash` field. Step 3: exactly two rows. Step 4: each `password_hash` is non-empty, differs from `PW`, is longer than `PW`, and starts with a bcrypt prefix (`$2a$`, `$2b$` or `$2y$`) or Argon2 prefix (`$argon2`); the hash of `U1` and `U2` differ even though the passwords match (per-user salt). Step 5: count is `0`. Step 6: `200` with `accessToken` and `user`. Step 7: `401 INVALID_CREDENTIALS`, so the stored hash cannot be used as the password. |
| Postconditions | The two test accounts are removed by fixture teardown (Test Plan §2.5.3). No other data is changed. |

### TC-018 — Verify a guest who selects Proceed to booking must sign in, no hold is created, and after login the Home page is shown with no hold

| Field | Content |
| --- | --- |
| Requirement / UC | UC-02, UC-05, FR-23, FR-01, BR-14, AC-02, AC-03; `UI-03`, `UI-06`; `DT-03` R3 |
| Technique | Use-case based, decision table (`DT-03` R3) |
| Priority | High |
| Preconditions | Unauthenticated guest session (no token). `P1` (`player1@test.courtconnect.local`, phone `0900000001`) is registered. `F1` has the schedule of Section 1.3 on date `D` (at least two days ahead): `C1` `08:00` and `C2` `08:00` are `AVAILABLE`. The number of rows in `hold` is recorded as `H0` before the test. |
| Test data | Selection of `C1` `08:00–08:30` and `C2` `08:00–08:30` on date `D` at `F1`. Credentials of `P1` from the fixture. |
| Test steps | 1. As a guest open the availability screen of `F1` (`UI-06`) for date `D` and select the two slots without logging in (`TC-114` covers the booking-side hold guard). 2. Select **Proceed to booking**. 3. Count the rows in `hold` and compare with `H0`. 4. On `UI-03` enter valid credentials of `P1` and submit. 5. Observe the displayed page and selection area. 6. Count the rows in `hold` again and call `GET /facilities/<F1>/schedule?date=D` as another guest. 7. From the Home page (`UI-01`), reopen facility `F1` (`UI-05`) and its availability schedule (`UI-06`) for date `D`, select the two slots again, and select **Proceed to booking** (hold creation after sign-in and reselection is verified by Booking `TC-101` or System `TC-301`). |
| Expected result | Step 2: login screen (`UI-03`) is shown; no hold is created (`TC-114`). Step 3: `hold` row count is still `H0`. Step 4: `POST /auth/login` returns `200` with `accessToken` and `user.role = PLAYER`. Step 5: the **Home page** (`UI-01`) is shown, not the hold screen; no slot is carried over as selected, so the user must reopen `F1` and select again (`AC-03`). Step 6: `hold` row count is still `H0`; `C1` `08:00` and `C2` `08:00` remain `AVAILABLE`. Step 7: after reopening `F1` and reselecting, the booking flow starts for signed-in `P1` (`TC-101` / `TC-301`). |
| Postconditions | No hold and no booking exist for `P1` after step 6. If step 7 is executed, any created hold is released by teardown. |

### TC-040 — Search facilities by sport and district as guest without login

| Field | Content |
| --- | --- |
| Requirement / UC | UC-03, FR-04, BR-14, AC-01, AC-09; `API-FAC`; `DT-01` R3 |
| Technique | Use-case based, decision table (`DT-01` R3) |
| Priority | High |
| Preconditions | Unauthenticated guest session (no `Authorization` header). Seeded facilities `F1`, `F2`, `F3` exist in PostgreSQL (`DB-Q01` index active). |
| Test data | `GET /api/v1/facilities?sportId=<BadmintonId>&district=Th%E1%BB%A7%20%C4%90%E1%BB%A9c` (and equivalent UI-01/UI-02 search inputs: Sport = Badminton, Location = Thủ Đức, no amenity filter selected). |
| Test steps | 1. Send the `GET /facilities` request without an authentication token. 2. Inspect HTTP status and JSON `items` / `total`. 3. Optionally compare with `TC-043`/`TC-044` when amenity filters are added. |
| Expected result | Step 1–2: `200 OK` without requiring login; `items` contains both `F1` (`"CourtConnect Center"`) and `F3` (`"North Badminton Club"`), and excludes `F2` (different sport and district). No matching Badminton facility in Thủ Đức is omitted (`AC-09`). Each item includes `id` (string), `name`, `address`, `district`, `sportId`, `minPrice`, `openTime`, `closeTime`. No hold or session record is created. |
| Postconditions | Database unchanged (read-only query). |

### TC-050 — View facility details, courts, prices and 30-min slots on open date as guest

| Field | Content |
| --- | --- |
| Requirement / UC | UC-04, FR-06, FR-07, FR-08, BR-03, BR-14, AC-01, AC-11; `API-FAC`, `DB-Q03` |
| Technique | Use-case based, equivalence partitioning |
| Priority | High |
| Preconditions | Unauthenticated guest session (no token). `F1` (`"CourtConnect Center"`) has active courts `C1` and `C2` (`06:00–22:00` `Asia/Ho_Chi_Minh`). On open date `D`: `C1` `08:00` is free, `09:00` has an active hold, `10:00` has a confirmed booking, `11:00` has an owner block; `C2` `08:00` is free. |
| Test data | `GET /api/v1/facilities/<F1>` and `GET /api/v1/facilities/<F1>/schedule?date=D` (`UI-05` / `UI-06`). |
| Test steps | 1. Call `GET /facilities/<F1>` as guest. 2. Call `GET /facilities/<F1>/schedule?date=D` as guest. 3. Open `UI-05`/`UI-06` for `F1` on date `D` without logging in, then inspect slots and leave without clicking `Proceed to booking`. |
| Expected result | Step 1: `200 OK`; returns `F1` details, amenities (`Parking`, `Showers`), `operatingHours`, and both active courts (`C1`, `C2`) with their IDs, names and `currentPricePerSlot`. Step 2: `200 OK`; returns `date = D`, `serverNow`, and 32 consecutive 30-minute slots (`06:00`–`22:00`) per court. On `C1`, `08:00` is `AVAILABLE` (`100000`), `09:00` is `HELD`, `10:00` is `BOOKED`, `11:00` is `BLOCKED`, `18:30` is `AVAILABLE` (`120000`); on `C2`, `08:00` is `AVAILABLE` (`100000`). Step 3: `UI-06` displays all four statuses (`BLOCKED` shown as `Unavailable`) without login, and no hold is created. |
| Postconditions | Database unchanged (no hold created). |

## 4. Self-Check

- [x] Covers `UC-01`–`UC-04`, `AC-01`–`AC-04`, `AC-09`–`AC-11`, `BR-14`, `NFR-05` (Account `TC-001–022` from PR `#59` `6d0c1d9`) and `NFR-06` (Discovery `TC-040–061`, unified 100 requests per endpoint at 50 concurrent users, P95 ≤ 2.0 s).
- [x] Every rule in `DT-01` (R1–R6), `DT-02` (R1–R7) and `DT-03` (R1–R4) maps to at least one test case.
- [x] No ID collisions (`TC-001–022` + `TC-040–061`); 44 total TCs and 4 detailed specifications (`TC-011`, `TC-018`, `TC-040`, `TC-050`).
- [x] Design-level only; no actual results or execution claims recorded.
