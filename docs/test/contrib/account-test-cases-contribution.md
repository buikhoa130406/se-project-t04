# Test Cases — Account part (Task 4.1.4 · contribution of `@nmt1206`)

- **Issue:** [#46](https://github.com/buikhoa130406/se-project-t04/issues/46) · Range `TC-001` to `TC-039` (used: `TC-001`–`TC-022`)
- **Design:** [`../test-design/account-discovery.md`](../test-design/account-discovery.md) — Section 1.3 (fixture), 2.1 (requirement map), 3.3 (EP/BVA), 4.2 (`DT-02`, `DT-03`), 5 (`NFR-05`)
- **Status:** Designed only (design-level specifications). Actual results are recorded in PA5.
- **Integration:** this file replaces Section 1 of [`account-discovery.md`](account-discovery.md) (test cases). Sections 2–4 of that file stay as they are.

## 1. Account Test Cases (`TC-001–039` — `@nmt1206`)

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

**Coverage summary (Account):** 22 test cases (`TC-001`–`TC-022`). Every rule of `DT-02` (R1–R7) and `DT-03` (R1–R4) is covered by at least one test case. `UC-01` and `UC-02` main, alternative (`A1`) and exception (`E1`) flows are covered. `AC-02`, `AC-03`, `AC-04` and `NFR-05` are covered. The hold side of the guest `Proceed to booking` stays in the Booking set: `TC-114` (4.1.2) confirms that a guest must sign in and that no hold is created; `TC-101` (4.1.2) and `TC-301` (4.1.6) cover the hold created after login and reselection. Two detailed specifications follow, as required by Issue #46.

**Test level convention for `DT-02` R7 and `DT-03` R4.** API cases confirm the HTTP status code and the returned data: `TC-002` and `TC-003` expect `201` with `user { id, name, email, phone, role }` and no password field; `TC-013` expects `200` with `accessToken` and `user.role`. E2E cases confirm the navigation: `TC-001` expects the Sign in page after registration; `TC-012` expects the Home page after login.

## 2. Detailed Test Case Specifications (Account — 2 Cases)

Common fixture: Section 1.3 of [`../test-design/account-discovery.md`](../test-design/account-discovery.md) including the Account additions (fixed phone numbers for `P1`/`O1`, registration accounts, `makePassword(n)` helper).

### TC-011 — Verify passwords are stored only as bcrypt or Argon2 hashes after registration

| Field | Content |
| --- | --- |
| Requirement / UC | UC-01, UC-02, FR-24, NFR-05; `API-AUTH`, `DB-TBL-01` |
| Technique | Requirement-based verification of a non-functional requirement |
| Priority | Critical |
| Preconditions | Demo or integration environment with PostgreSQL 16 and a direct read connection to `app_user` for the tester. The emails `hashcheck1@test.courtconnect.local` and `hashcheck2@test.courtconnect.local` and the phones `0900000101` and `0900000102` do not exist. The back end uses bcrypt or Argon2 as stated in `API-AUTH`. |
| Test data | Users `U1` (name `Hash Check One`, email `hashcheck1@test.courtconnect.local`, phone `0900000101`) and `U2` (name `Hash Check Two`, email `hashcheck2@test.courtconnect.local`, phone `0900000102`). Both have role `PLAYER` and the **same** password `PW`, produced by the fixture helper `makePassword(12)`, so that two identical passwords can be compared. |
| Test steps | 1. Send `POST /auth/register` for `U1` with `PW`. 2. Send `POST /auth/register` for `U2` with the same `PW`. 3. Run `SELECT email, password_hash FROM app_user WHERE email IN ('hashcheck1@test.courtconnect.local','hashcheck2@test.courtconnect.local');`. 4. Compare each `password_hash` with `PW`, check its prefix and its length. 5. Run `SELECT count(*) FROM app_user WHERE password_hash = '<PW>';`. 6. Send `POST /auth/login` for `U1` with `PW`. 7. Send `POST /auth/login` for `U1` using the stored `password_hash` string of `U1` as the password. |
| Expected result | Steps 1–2: `201` each, body `user { id, name, email, phone, role }` with no `password` or `password_hash` field. Step 3: exactly two rows. Step 4: each `password_hash` is not empty, is not equal to `PW`, is longer than `PW`, and starts with a bcrypt prefix (`$2a$`, `$2b$` or `$2y$`) or the Argon2 prefix (`$argon2`); the hash of `U1` and the hash of `U2` are different although the passwords are identical (the salt is part of bcrypt and Argon2). Step 5: the count is `0`. Step 6: `200` with `accessToken` and `user`, which shows the hash is verified against `PW`. Step 7: `401 INVALID_CREDENTIALS`, so the stored hash cannot be used as the password. |
| Postconditions | The two test accounts are removed by the fixture teardown (Test Plan §2.5.3). No other data is changed. |

### TC-018 — Verify a guest who selects Proceed to booking must sign in, no hold is created, and after login the Home page is shown with no hold

| Field | Content |
| --- | --- |
| Requirement / UC | UC-02, UC-05, FR-23, FR-01, BR-14, AC-02, AC-03; `UI-03`, `UI-06`; `DT-03` R3 |
| Technique | Use-case based, decision table (`DT-03` R3) |
| Priority | High |
| Preconditions | Unauthenticated guest session (no token). `P1` (`player1@test.courtconnect.local`, phone `0900000001`) is registered. `F1` has the schedule of Section 1.3 on date `D` (at least two days ahead): `C1` `08:00` and `C2` `08:00` are `AVAILABLE`. The number of rows in `hold` is recorded as `H0` before the test. |
| Test data | Selection of the two slots `C1` `08:00–08:30` and `C2` `08:00–08:30` on date `D` at `F1`. Credentials of `P1` from the fixture. |
| Test steps | 1. As a guest open the availability screen of `F1` (`UI-06`) for date `D` and select the two slots without logging in. 2. Select **Proceed to booking**. 3. Count the rows in `hold` and compare with `H0`. 4. On the login screen (`UI-03`) enter the valid credentials of `P1` and submit. 5. Observe the page that is displayed and the selection area. 6. Count the rows in `hold` again and request `GET /facilities/<F1>/schedule?date=D` as another guest. 7. From the Home page go back to the facility: search by sport and district (`UI-01`/`UI-02`), open `F1` (`UI-05`) and open the availability screen (`UI-06`) for date `D` again. 8. Select the two slots again and select **Proceed to booking**. |
| Expected result | Step 2: the login screen (`UI-03`) is shown; no hold is created. Step 3: the number of rows in `hold` is still `H0`. Step 4: `POST /auth/login` returns `200` with `accessToken` and `user.role = PLAYER`. Step 5: the **Home page** (`UI-01`) is shown, not the hold screen; no slot is carried over as selected, so the user must select again (`AC-03`). Step 6: the number of rows in `hold` is still `H0`; in the schedule response `C1` `08:00` and `C2` `08:00` are still `AVAILABLE`, and no hold exists for `P1`. Step 7: `F1` appears in the search results and its availability for `D` is shown again with `C1` `08:00` and `C2` `08:00` `AVAILABLE`; the slots are not pre-selected. Step 8: the booking flow starts for the signed-in `P1` and no login screen is shown. This case does not assert the content of the hold: the guest side (login required, no hold created) is confirmed by Booking `TC-114`; the creation of the hold after login and reselection is covered by `TC-101` (Booking & Hold) and by the end-to-end journey `TC-301` (System & Acceptance). |
| Postconditions | No hold and no booking exist for `P1` after step 6. If step 8 is executed, the hold it creates is released by the fixture teardown. The session of `P1` ends with the teardown. |

## 3. Self-Check (Account Portion)

- [x] Covers `UC-01`, `UC-02` including `A1` and `E1` flows, `AC-02`, `AC-03`, `AC-04`, `BR-14` and `NFR-05`.
- [x] Every rule in `DT-02` (R1–R7) and `DT-03` (R1–R4) maps to at least one test case.
- [x] IDs stay inside `TC-001–039` (used `TC-001–022`) and do not collide with `TC-040–099`.
- [x] Only boundaries stated in PA2 or PA3 are tested (password and phone `7`/`8`); unstated limits are in the open points `OP-5`–`OP-11` of the design file.
- [x] Design-level only; no actual results or execution claims are recorded.
