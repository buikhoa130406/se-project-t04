# Test Design — Account part (Task 4.1.4 · contribution of `@nmt1206`)

- **Issue:** [#46](https://github.com/buikhoa130406/se-project-t04/issues/46) · WBS 4.1.4 · PA4
- **Scope:** `UC-01` Register an account, `UC-02` Sign in, `AC-02`/`AC-03`/`AC-04`, `NFR-05` · range `TC-001–039` (used: `TC-001–022`).
- **Integration:** these fragments slot into [`account-discovery.md`](account-discovery.md) as follows. The numbering matches the integrated file so nothing else is renumbered.

| Fragment below | Goes into section of the integrated file |
| --- | --- |
| A. Fixture additions | Section 1.3 (append bullets) |
| B. Requirement map | Section 2.1 (replace the placeholder table) |
| C. EP/BVA | new Section 3.3 |
| D. Decision tables `DT-02`, `DT-03` | new Section 4.2 (existing table becomes 4.1) |
| E. `NFR-05` row | Section 5 (replace the `NFR-05` row) |
| F. Open points | Section 6 (replace `OP-1`, add `OP-5`–`OP-11`) |

The test case list and the two detailed specifications are in [`../test-cases/account-discovery.md`](../test-cases/account-discovery.md) (Section 1; contribution source: `account-test-cases-contribution.md`).

---

## A. Fixture additions (Section 1.3)

- **Seeded accounts get fixed, unique phone numbers:** `P1` (`player1@test.courtconnect.local`) phone `0900000001`; `O1` (`owner1@test.courtconnect.local`) phone `0900000002`. The seeded password comes from the fixture (never committed).
- **Accounts created by the tests (registration, not seeded):** `newplayer1@test.courtconnect.local` / phone `0900000011`, `newowner1@test.courtconnect.local` / phone `0900000012`, `hashcheck1@…` / `0900000101`, `hashcheck2@…` / `0900000102`. All synthetic; every test that registers deletes its rows in teardown (`TRUNCATE`/rollback, Test Plan §2.5.3).
- **Password strings for boundary tests:** produced by a fixture helper `makePassword(n)` that returns a synthetic string of exactly `n` characters (`n = 7` invalid, `n = 8` valid). No real password is committed.
- **Slot data for `AC-02`/`AC-03`:** the schedule of `F1` on date `D` from Section 1.3 (`C1 08:00` and `C2 08:00` are `AVAILABLE`). `D` is a simulated date at least two days ahead, so the 60-minute rule of `UC-05` cannot interfere with the Account flow.

## B. Requirement map — Account (replaces Section 2.1)

| UC | Requirements | Acceptance criteria | Test conditions (TCOND) |
| --- | --- | --- | --- |
| UC-01 Register an account | FR-01, FR-24, BR-14, NFR-05 | AC-04 | TCOND-A01 valid `PLAYER` registration, return to login (`AC-04`) → TC-001; TCOND-A02 valid `FACILITY_OWNER` registration → TC-002; TCOND-A03 password and phone length boundary 7 / 8 → TC-003, TC-004, TC-005; TCOND-A04 missing or blank required field (`E1`) → TC-006; TCOND-A05 duplicate email or phone (`E1`) → TC-007, TC-008; TCOND-A06 role outside `PLAYER`/`FACILITY_OWNER` (`E1`) → TC-009; TCOND-A07 guest leaves the form and returns to login, no account created (`A1`) → TC-010; TCOND-A08 passwords stored only as hashes (`NFR-05`) → TC-011, TC-022. |
| UC-02 Sign in | FR-01, FR-23, FR-24, BR-14, NFR-04, NFR-05 | AC-02, AC-03, AC-04 | TCOND-A09 valid login of `PLAYER` / `FACILITY_OWNER`, returns to Home → TC-012, TC-013; TCOND-A10 invalid credentials, error shown and retry allowed (`E1`) → TC-014, TC-015; TCOND-A11 blank login fields → TC-016; TCOND-A12 `GET /auth/me` with and without token → TC-017; TCOND-A13 guest `Proceed to booking` requires login with no hold (`AC-02`), login returns to Home with no hold and the user must select again (`AC-03`) → TC-018, TC-019; TCOND-A14 a newly registered account can log in (`AC-04` → login) → TC-020; TCOND-A15 guest without an account goes to registration and returns to login (`A1`) → TC-021. |

**Boundary with other test sets.** The guest side of `Proceed to booking` (the guest must sign in, no hold row is created, `BR-14`) is confirmed by Booking `TC-114` (4.1.2). The hold created after login and reselection is covered by `TC-101` (4.1.2) and by the end-to-end journey `TC-301` (4.1.6). Here the Account set owns the login side: the login screen is shown, the login result, the landing on Home, and the return to the facility availability before selecting slots again (`TC-018`). Role-based denial of owner functions (`AC-06`) belongs to Owner (`TC-201–299`) and is not repeated.

## C. Equivalence partitioning and boundary values — Account (new Section 3.3)

Only constraints stated in PA2 or PA3 (`API-AUTH`, `DB-TBL-01`) are tested. Unstated limits are listed in Section F.

| Parameter | Valid partitions | Invalid partitions | Boundary / special cases | Source | TC |
| --- | --- | --- | --- | --- | --- |
| `name` (register) | Non-blank text | Missing, empty, blank | — | API-AUTH, DB-TBL-01 | TC-006 |
| `email` (register) | New, unique email | Missing or blank; already registered → `409 EMAIL_OR_PHONE_EXISTS` | Format, case and whitespace rules are not stated (OP-6) | API-AUTH, DB-TBL-01 | TC-001, TC-006, TC-007 |
| `phone` (register) | ≥ 8 characters, not yet registered | 1–7 characters; missing or blank; already registered → `409` | 7 (invalid), 8 (valid) | API-AUTH, DB-TBL-01 | TC-003, TC-005, TC-006, TC-008 |
| `password` (register) | ≥ 8 characters | 1–7 characters; missing or blank | 7 (invalid), 8 (valid); no maximum stated (OP-5) | API-AUTH, NFR-05 | TC-001, TC-003, TC-004, TC-006 |
| `role` (register) | `PLAYER`; `FACILITY_OWNER` | Any other value (for example `ADMIN`); missing | — | API-AUTH, DB-TBL-01 | TC-001, TC-002, TC-009 |
| `email`, `password` (login) | Registered email with matching password | Wrong password; unregistered email → `401 INVALID_CREDENTIALS`; blank fields | — | API-AUTH, UC-02 E1 | TC-012, TC-014, TC-015, TC-016 |
| `Authorization` header (`GET /auth/me`) | Valid Bearer token | Missing; malformed or invalid token → `401 UNAUTHORIZED` | — | API-AUTH | TC-017 |
| Entry point to login | Direct from UI-03; from `Proceed to booking` as guest | — | Valid and invalid credentials on both entry points (`DT-03`) | FR-23, AC-02, AC-03 | TC-012, TC-014, TC-018, TC-019 |

## D. Decision tables — Account (new Section 4.2)

### D.1 `DT-02` Registration (`POST /auth/register`)

Each test case violates exactly one condition, because `API-AUTH` does not say whether validation (`400`) or uniqueness (`409`) is checked first (OP-9).

| Condition / Action | R1 | R2 | R3 | R4 | R5 | R6 | R7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C1 All required fields present and non-blank (name, email, phone, password, role) | N | Y | Y | Y | Y | Y | Y |
| C2 Password has ≥ 8 characters | — | N | Y | Y | Y | Y | Y |
| C3 Phone has ≥ 8 characters | — | — | N | Y | Y | Y | Y |
| C4 Role is `PLAYER` or `FACILITY_OWNER` | — | — | — | N | Y | Y | Y |
| C5 Email is not yet registered | — | — | — | — | N | Y | Y |
| C6 Phone is not yet registered | — | — | — | — | — | N | Y |
| **A1** `400 VALIDATION_ERROR`, no account created | X | X | X | X | | | |
| **A2** `409 EMAIL_OR_PHONE_EXISTS`, no second account, existing account unchanged | | | | | X | X | |
| **A3** `201` with `user { id, name, email, phone, role }`, hash stored (`NFR-05`), guest returns to login (`AC-04`) | | | | | | | X |
| **Test cases** | TC-006 | TC-004 | TC-005 | TC-009 | TC-007 | TC-008 | TC-001 (E2E), TC-002 and TC-003 (API) |

**Test level for R7.** The API cases `TC-002` and `TC-003` confirm the HTTP status code `201` and the returned data (`user { id, name, email, phone, role }`, no password field). The E2E case `TC-001` confirms the navigation: after a successful registration the guest is returned to the Sign in page (`AC-04`).

### D.2 `DT-03` Sign in and `Proceed to booking` (`UC-02`, `FR-23`, `AC-02`, `AC-03`)

| Condition / Action | R1 | R2 | R3 | R4 |
| --- | --- | --- | --- | --- |
| C1 Login started from `Proceed to booking` as a guest with slots selected | Y | N | Y | N |
| C2 Credentials are valid | N | N | Y | Y |
| **A1** `401 INVALID_CREDENTIALS`, error shown, user stays logged out, retry allowed; **no hold is created** | X | X | | |
| **A2** `200` with `accessToken` and `user`; user lands on the **Home page** with **no hold** and **no slots carried over**; the user must select again (`AC-03`) | | | X | |
| **A3** `200` with `accessToken` and `user`; user lands on the Home page with functions enabled for the role | | | | X |
| **Test cases** | TC-019 | TC-014 | TC-018 | TC-012 (E2E), TC-013 (API) |

**Test level for R4.** The API case `TC-013` confirms the HTTP status code `200` and the returned data (`accessToken`, `user.role`). The E2E case `TC-012` confirms the navigation: after a successful login the user lands on the Home page. For R3, `TC-018` is E2E; it checks the Home page after login and that no hold exists.

## E. `NFR-05` row (replaces the `NFR-05` row in Section 5)

| NFR | Scope & design | Pass threshold | TC |
| --- | --- | --- | --- |
| **NFR-05** Password security *(Account — Trí)* | Register two accounts with the **same** password through `POST /auth/register`. Read `app_user.password_hash` in PostgreSQL. Check: hash differs from the plain text, has the format of the algorithm chosen in PA3 (bcrypt `$2a$`/`$2b$`/`$2y$` or Argon2 `$argon2`), the two hashes differ from each other, no row stores the plain text, login works with the plain password and fails with the hash used as a password. Check that registration and login responses carry no password field. | Only password hashes are stored (PA2 `NFR-05`); no plain-text password in `app_user`; responses never contain `password` or `password_hash`. Design-level only; not yet executed. | TC-011, TC-022 |

## F. Open points (replaces `OP-1`, adds `OP-5`–`OP-11`)

| # | Point | Proposed handling |
| --- | --- | --- |
| OP-1 | Account part (`TC-001–022`, 2 detailed specs) is now delivered by `@nmt1206`. | Integrate the fragments above without renumbering `TC-040–099`. Vĩ reviews the Account part. |
| OP-5 | `API-AUTH` states minimum lengths (password ≥ 8, phone ≥ 8) but no maximum for any field. | Only the 7 / 8 boundary is tested. No maximum is invented. |
| OP-6 | Email format, letter case and whitespace trimming (does `A@x.com` equal `a@x.com` for uniqueness?) are not stated. | Not tested. Uniqueness is tested with an identical email. Confirm before PA5. |
| OP-7 | Phone format beyond "≥ 8 characters" (digits only, leading `+`) is not stated. | Synthetic 10-digit numbers are used. No format rule is tested. |
| OP-8 | `API-AUTH` lists only `400`/`409` for register and `401` for login. The result for an invalid `role` (`TC-009`) and for blank login fields (`TC-016`) is not stated. | `TC-009` expects `400 VALIDATION_ERROR` (the registration validation error). `TC-016` expects a rejection that is not a `5xx` (`400` or `401`) and no token. Confirm before PA5. |
| OP-9 | The order of validation (`400`) and uniqueness (`409`) checks is not stated. | Every registration test violates one condition only (`DT-02`). |
| OP-10 | Token expiry, logout, lockout after failed attempts and rate limiting are not stated in PA2 or PA3. | Out of scope for PA4 design; no test is written for them. |
| OP-11 | After login from `Proceed to booking`, PA2 `AC-03` says the user "must select again". It does not say whether the screen keeps the old selection visually. | `TC-018` expects no hold and no slots carried over. Align wording with Booking `TC-114` (4.1.2). |
