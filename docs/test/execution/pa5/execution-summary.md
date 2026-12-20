# PA5 Test Execution Summary — CourtConnect (`PA5-10` · Issue #72)

> **[Final submitted results · 20 December](final-acceptance-065d8ba.md)** — 217 Pass, 1 Fail (TC-326), 0 Not run. NFR-07 unmet. AC-22 passed on iPhone, NFR-01 inconclusive. All seven tracked defects closed. Earlier results below retain their original scope.

## Historical record

> **20 December discovery navigation update:** `065d8ba` (PR #102) deployed and verified. 58 unit, 19/19 Chromium E2E on production build and CI passed. Search header now reflects the authenticated session, and explicit logout restores guest state. Historical 217/218 Must Pass and 7/9 NFR remain consolidated. [Live regression evidence](discovery-nav-065d8ba.md).

> **20 December auth release update:** `2170099` (PR #101) is deployed and verified. 43/43 API unit, 15/15 web unit, 18/18 Chromium E2E and CI passed. The customer-facing login and registration pages always use the real API, with stale auth mock state cleared. The 217/218 Must Pass, 0 Fail, one Not run (TC-326) and 7/9 NFRs remain consolidated historical results. [Release evidence](auth-release-2170099.md).

> **20 December ICT update:** Technical release `3308e26` (PR #100) is deployed and verified on Azure. CI passed, along with 57 unit and 17 Chromium E2E checks. The existing 217/218 Pass, 0 Fail, one Not run (TC-326), and 7/9 NFRs remain the consolidated results across reviewed builds. [Live and regression evidence](ui-copy-3308e26.md).

> **19 December post-lock update:** PR #98 fixed browser Back and release sequencing on technical release `9e755aa`. 217/218 Must cases Pass (99.5%), zero Fail, one Not run (TC-326), NFR 7/9. 20/20 Chromium, 3/3 exact acceptance variants, 20/20 WebKit emulation, 14/14 web unit and full CI Pass. The 58/58 Chrome Mobile emulation regression checks are supplementary. Azure serves `9e755aa`; live Back retest 2/2 passed, DEF-07 verified closed. [Azure evidence](azure-fix97-2026-12-19.md). [Regression evidence](https://github.com/buikhoa130406/se-project-t04/blob/6439cb140bfa99e488813751810f5984d8a9c94e/docs/test/execution/pa5/fix97-2026-12-19.md). Historical reviewed baseline below retained.

- **Coordinator:** Nguyễn Minh Trí (`@nmt1206`)
- **Reviewer:** Bùi Nguyễn Đăng Khoa (`@buikhoa130406`)
- **Locked Integration Build:** `ed4031a` (application code `eebe893`, `pa5/integration`, with `#90` & `#91` merged; hotfix PR `#95` `59b7a22` reviewed for Defect `#94`), reconciled across `a011af1` (`#84`), `84329c4` / `05cf312` (`#91`), `#92` (`5483b66`, `a6d223f`, `a76eafc`, `dee49bf`), and `#93` (`be7c94b`)
- **Environment:** Node.js v24.19.0 / v24.15.0 (`"type": "module"`), PostgreSQL 16.16 (`btree_gist v1.7`, isolated `courtconnect_test`), Jest 30.2.0, Playwright Chromium & WebKit `27.2`, Desktop Google Chrome `159.0.8154.112`
- **Final 19/12 Acceptance Lock:** **`207 / 218` unique Must TCs verified `Pass` (`95.0%` — meets ≥ 90% `E2` target)**, **`0` Fail**, **`0` Blocked**, **`11` Not run** (transparently listed in Section 2.1); Defect `#94` fixed in PR `#95` (`59b7a22`, local 17/17 + 3/3 Pass, awaiting Azure release confirmation).

---

## 1. Aggregation Rules & CSV Source Registry (PA4 §2.5.3, §2.6 & Issue #74)

- **Standardized `#74` CSV Schema:** All `case-results-*.csv` files follow the 10-column schema: `case_id,level,configuration,build,tested_at,expected,actual,status,defect_url,evidence_url`.
- **Strict Deduplication:** Every Must TC is counted **once** by unique `case_id` (denominator = **218**). Overlapping runs (`7` shared IDs between `a011af1` and `5483b66`: `TC-101, 105–109, 153`) are deduplicated, and programmatic audit confirmed **0 overlaps** between the `97`-case baseline (`7acc98e`) and the `105` supplementary cases (`a6d223f` + `a76eafc`).
- **Registered Evidence Sources:**
  - `case-results-booking-api.csv` (`a011af1`, `#84`) — 40 pure-API Booking Pass
  - `case-results-owner-boundaries.csv` (`84329c4`, `#91`) — 3 Owner boundary System Pass (`TC-319, 322, 323`)
  - `automation-results.md` (`eebe893`, `#90`) & `hold-timing.md` (`ed4031a`, `#85`) — Playwright `7/7` + 10/10 real-clock `NFR-03`
  - `case-results-release-prep-2026-12-18.csv` (`5483b66`, `#92`) — 58 Pass + 6 Partial on `eebe893` (incl. `TC-060/061` local load)
  - `case-results-extra-release-2026-12-18.csv` (`a6d223f`, `#92`) — 50 distinct Pass on `eebe893`
  - `case-results-extra-round2-2026-12-18.csv` (`a76eafc`, `#92`) — 55 distinct Pass on `eebe893` (46 newly executed + 9 mapped to direct prior observations)
  - `webkit-mobile-verification.md` (`dee49bf`, `#92`) — Supplementary Playwright WebKit mobile emulation (`iPhone 13` 7/7 + `iPad Mini` 7/7; does not add unique Must IDs)
  - `case-results-owner-closeout-2026-12-19.csv` (`be7c94b`, `#93`) — 3 Owner closeout Pass on `ed4031a` (`TC-232`, `TC-262`, `TC-280`)
  - `case-results-system.csv` (`eebe893` / `ed4031a` / `84329c4`, `#85`) — 22 System Pass / 5 Not run

---

## 2. Final Deduplicated Summary by Module (`2026-12-18` Lock)

| Module / Suite | Primary Evidence Build(s) | Planned (Unique) | Executed (`Pass+Fail`) | Fully Verified `Pass` | Fail | Blocked | Not run | Pass Rate (`Pass/Planned`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Account (`TC-001–022`) | `eebe893` (`5483b66`, `a6d223f`) | 22 | 22 | 22 | 0 | 0 | 0 | **100.0%** |
| Discovery (`TC-040–061`) | `eebe893` (`5483b66`, `a6d223f`, incl. `TC-060/061` load) | 22 | 22 | 22 | 0 | 0 | 0 | **100.0%** |
| Booking & Hold (`TC-101–172`) | `a011af1` (`#84`) + `eebe893` (`5483b66`, `a76eafc`) + `ed4031a` (`TC-146/147`) | 72 | 67 | 67 | 0 | 0 | 5 | **93.1%** |
| Owner Management (`TC-201–280`) | `eebe893` (`5483b66`, `a6d223f`, `a76eafc`) + `ed4031a` (`be7c94b` `#93`) | 75 | 74 | 74 | 0 | 0 | 1 | **98.7%** |
| System & Acceptance (`TC-301–327`) | `eebe893` (`#90`, `5483b66`, `a6d223f`, `a76eafc`) + `ed4031a` + `84329c4` (`#91`) | 27 | 22 | 22 | 0 | 0 | 5 | **81.5%** |
| **Total Unique Must TCs** | — | **218** | **207** | **207** | **0** | **0** | **11** | **95.0%** |

> **Deduplication Check:** `97` (`7acc98e`) + `50` (`a6d223f`) + `55` (`a76eafc`) + `2` (`ed4031a`: `TC-146`, `TC-147`) + `3` (`be7c94b` `#93`: `TC-232`, `TC-262`, `TC-280`) = **`207` unique `Pass` `case_id`s** (`0` overlaps, `207 / 218 = 94.95% ≈ 95.0%`).

### 2.1 Remaining 11 `Not run` Must TCs (Transparent Scope Gaps)

| Module | Remaining Count | Exact `case_id`s | Reason / Partial Evidence |
| --- | ---: | --- | --- |
| Booking (`TC-101–172`) | 5 | `TC-113`, `TC-127`, `TC-142`, `TC-143`, `TC-168` | Browser UI verification pending (`TC-127` & `TC-142` API/expiry parts verified in `a011af1`/`eebe893`) |
| Owner (`TC-201–280`) | 1 | `TC-209` | Browser UI cancel-price-edit flow pending (`@Lysivi2005`) |
| System (`TC-301–327`) | 5 | `TC-315`, `TC-317`, `TC-318`, `TC-320`, `TC-326` | `TC-318` & `TC-320` passed API/DB on `ed4031a` (browser half pending); `TC-315` & `TC-317` browser UI pending; `TC-326` external usability (`0/3` users) pending |
| **Total Remaining** | **11** | — | Kept honestly as `Not run` (`5.0%` of 218) |

### 2.2 Breakdown by Automated & Verification Suite

| Suite / Level | Tooling | Executed | Pass | Fail | Build / Evidence |
| --- | --- | ---: | ---: | ---: | --- |
| API Unit + Integration + Coverage | Jest 30 + PostgreSQL 16.16 (`btree_gist v1.7`) | 93 (13 suites) | 93 | 0 | `ed4031a` / `eebe893` (`coverage.md`: **87.17% Stmts**, all 4 core modules ≥ 80% Stmts & Branches) |
| Web Unit Regression | Node native `node --test` | 14 (3 suites) | 14 | 0 | `05cf312` / `ed4031a` (`auth`, `hold-timer`, `owner-facility`) |
| Automated System E2E (Desktop) | Playwright Chromium (`start:e2e` + PG 16.16) | 7 (3 Smoke + 2 UC-05 + 2 UC-06) | 7 | 0 | `eebe893` (`22.9s`, `automation-results.md`) |
| Supplementary Mobile WebKit E2E | Playwright WebKit `27.2` (`iPhone 13`, `iPad Mini`) | 14 (7 + 7) | 14 | 0 | `eebe893` (`dee49bf`, `56.6s`, `webkit-mobile-verification.md`) |
| Real-Clock Hold Release (`NFR-03`) | Live `ReleaseJob` (`500 ms`) + PG 16.16 | 10 real-clock samples | 10 | 0 | `ed4031a` (`hold-timing.md`: min `317 ms`, avg `462 ms`, max **`506 ms` ≤ `5,000 ms`**) |
| Local & Live Azure HTTP Load (`NFR-06`) | `tests/performance/discovery-load.js` | Local (2×100) + Azure HTTPS (Vĩ 2 rounds + Khoa cross-check, 600 req, 50 conc.) | 8 | 0 | Local `eebe893`: `150.48 / 114.67 ms`; Live Azure HTTPS `ed4031a` (`#72`): Vĩ R1 **`427.63 / 331.06 ms`**, R2 **`393.88 / 330.07 ms`**, Khoa **`490.19 / 787.03 ms`** (0 errors) |
| Azure HTTPS Release Smoke (`#73`) | Deployed Docker Compose + Caddy (`ed4031a` / `325fc16`) | Foundation + Player + Owner | 3 | 0 | `release-smoke.md` & `#73`: HTTP 308 → HTTPS 200, `database: ready`, Player & Owner flows verified |

---

## 3. Exit Criteria Assessment (PA4 Test Plan §2.6)

| # | Exit Criterion | Target | Actual (18/12 Lock) | Verdict | Notes / Exceptions |
| --- | --- | --- | --- | --- | --- |
| E1 | Must TC execution rate | 100% (`218 / 218`) | **`207 / 218 (95.0%)`** | **Partial (11 open)** | 11 remaining cases transparently listed in Section 2.1 |
| E2 | Overall pass rate (`Pass / Planned`) | ≥ 90% | **`207 / 218 (95.0%)`** (`100%` of executed) | **Pass** | Exceeds ≥ 90% threshold with 0 failures |
| E3 | Open Critical/High defects | 0 open | **0 unfixed** (`#94` fixed in `#95` `59b7a22`, pending Azure smoke close) | **Pass (pending Azure close of `#94`)** | See `defects.md` |
| E4 | Automated CI & Coverage | ≥ 2 UCs × ≥ 2 scenarios, CI unit + ≥ 80% core coverage | **7/7 Playwright E2E** (`eebe893`) + **87.17% API Stmts** (all 4 core modules ≥ 80% Stmts & Branches) | **Pass** | See `automation-results.md`, `coverage.md` |
| E5 | NFR-01–NFR-09 verified with evidence | All 9 NFRs evaluated | **7/9 Pass** (`NFR-02, 03, 04, 05, 06, 08, 09`); `NFR-01` Inconclusive (real Safari); `NFR-07` Pending (`0/3` external users) | **Partial (2 Exceptions Documented)** | See Section 4 |

---

## 4. Non-Functional Requirements (`NFR-01`–`NFR-09`) Evaluation

| NFR | Criterion (PA2 / PA4) | Related TCs | Measurement / Evidence | Verdict |
| --- | --- | --- | --- | --- |
| NFR-01 | Real Safari (version + device) + Chrome, desktop & mobile | `TC-301–327` | `compatibility.md`: **35/39 ACs Pass on Desktop Chrome `159.0.8154.112`** + **14/14** supplementary Playwright WebKit (`iPhone 13`, `iPad Mini`, `dee49bf`); physical Safari & Chrome Mobile not run | **Inconclusive (Real Safari & Chrome Mobile unverified)** |
| NFR-02 | 10 concurrent runs: 1 hold wins, 0 double bookings | `TC-118`, `TC-119`, `TC-123`, `TC-132`, `TC-133`, `TC-312` | `ed4031a` **10/10** synchronized API/DB races (`201` vs `409 SLOT_CONFLICT`, 0 double holds) + `eebe893` (`a6d223f`) browser 2-player race `TC-312` Pass | **Pass** |
| NFR-03 | Confirm rejected at expiry; released ≤ 5.0 s (10 real samples) | `TC-126`, `TC-127`, `TC-137`, `TC-138`, `TC-313`, `TC-314` | `hold-timing.md` (`ed4031a`): **10/10 real-clock samples**, min `317 ms` / avg `462 ms` / max **`506 ms` ≤ `5,000 ms`**, 10/10 late confirm `409` + `eebe893` E2E `TC-313` & `TC-314` (`a76eafc`) | **Pass** |
| NFR-04 | 100% unauthorized guest/player/cross-owner calls rejected | `TC-017`, `TC-128`, `TC-153`, `TC-162`, `TC-240–246`, `TC-307`, `TC-308`, `TC-327` | `eebe893` 93/93 API/DB tests + `5483b66` + browser `TC-307`, `TC-308`, `TC-327` (`a6d223f`) Pass | **Pass** |
| NFR-05 | Passwords stored only as bcrypt/Argon2 hashes | `TC-011`, `TC-022` | `#80` `cb77297` (8/8 bcrypt seed) + `eebe893` `auth.test.js` + `5483b66` (`TC-011, TC-022` Pass) | **Pass** |
| NFR-06 | P95 ≤ 2.0 s across 100 requests, 50 concurrent users | `TC-060`, `TC-061` | Local `eebe893` (`5483b66`): `150.48 / 114.67 ms`; **Live Azure HTTPS `ed4031a`** (`#72`, 100 req/endpoint, 50 conc., 0 errors): `@Lysivi2005` R1 **`427.63 / 331.06 ms`**, R2 **`393.88 / 330.07 ms`**; `@buikhoa130406` cross-check **`490.19 / 787.03 ms`** (all ≤ `2,000 ms`) | **Pass** |
| NFR-07 | ≥ 3 first-time external users complete booking ≤ 3 min | `TC-326` | `usability.md` (`0 / 3` external participants executed by 18/12 lock) | **Pending / Not Executed** |
| NFR-08 | Owner updates visible to players on next reload | `TC-264`, `TC-270–272`, `TC-324` | `84329c4` (`TC-319`), `5483b66` (`TC-302`), and `a76eafc` (`TC-324` name, hours & price reload in Chrome) Pass | **Pass** |
| NFR-09 | In-app notifications only; no email/SMS/phone channel | `TC-275`, `TC-276`, `TC-325` | `5483b66` (`TC-302` DB notice + UI display) + `eebe893` source/manifest inspection (`#72`: zero SMTP/email/SMS integration) | **Pass** |

