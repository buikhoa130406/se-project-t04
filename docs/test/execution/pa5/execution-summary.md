# PA5 Test Execution Summary — CourtConnect (`PA5-10` · Issue #72)

- **Coordinator:** Nguyễn Minh Trí (`@nmt1206`)
- **Reviewer:** Bùi Nguyễn Đăng Khoa (`@buikhoa130406`)
- **Locked Integration Build:** `ed4031a` (code base `eebe893`, `pa5/integration`, with `#90` & `#91` merged), reconciled with `a011af1` (`#84`), `84329c4` / `05cf312` (`#91`), and `5483b66` (`#92` 18/12 release-prep regression)
- **Environment:** Node.js v24.19.0 / v24.15.0 (`"type": "module"`), PostgreSQL 16.16 (`btree_gist v1.7`, isolated `courtconnect_test`), Jest 30.2.0, Playwright Chromium, Desktop Google Chrome `159.0.8154.112`
- **Status (18/12 Acceptance Lock):** **97 / 218 unique Must TCs verified `Pass` (44.5%)**, **0 Fail**, **0 open Critical/High defects**, **121 Not run** (including partial API/DB-only cases kept separate until browser/device/user evidence is recorded).

---

## 1. Aggregation Rules & CSV Source Registry (PA4 §2.5.3, §2.6 & Issue #74)

- **Standardized `#74` CSV Schema:** All `case-results-*.csv` files follow the 10-column schema: `case_id,level,configuration,build,tested_at,expected,actual,status,defect_url,evidence_url`.
- **Unique Must TC count:** Every TC tracing to at least one PA2 `Must` FR/UC is counted **once** by unique `case_id` (denominator = **218**). Multi-browser runs are tracked separately in `compatibility.md`.
- **Strict Deduplication:** Never add raw pass counts across runs (7 `case_id`s overlap between `a011af1` 40 Pass and `5483b66` 58 Pass: `TC-101, TC-105, TC-106, TC-107, TC-108, TC-109, TC-153`). Partial verifications (API/DB passed, browser/UI pending) remain **`Not run`** in the official Must total and are logged transparently in Section 2.1.
- **Registered CSV Sources:**
  - `case-results-account.csv` — Account (`TC-001–022`, 22 TCs) — Khoa / Vĩ (`#65`)
  - `case-results-discovery.csv` — Discovery (`TC-040–061`, 22 TCs) — Vĩ (`#66`)
  - `case-results-booking-api.csv` (`a011af1`) & `case-results-booking-ui.csv` (`#82`) — Booking & Hold (`TC-101–172`, 72 TCs) — Trí / Vĩ (`#67`, `#68`)
  - `case-results-owner-api.csv`, `case-results-owner-ui.csv` (`#86`), & `case-results-owner-boundaries.csv` (`84329c4`, `#91`) — Owner Management (`TC-201–277`, 75 TCs + System boundary cases) — Khoa / Vĩ (`#69`, `#70`, `#91`)
  - `case-results-release-prep-2026-12-18.csv` (`eebe893`, `5483b66`, `#92`) — Release-prep local regression & HTTP load (`58 Pass`, `6 Not run` partial) — Khoa
  - `case-results-system.csv` (`eebe893` / `ed4031a` / `84329c4`) — System & Acceptance (`TC-301–327`, 27 TCs) — Trí / Vĩ / Khoa (`#71`, `#72`)

---

## 2. Deduplicated Summary by Module (`2026-12-18` Lock)

| Module / Suite | Primary Evidence Build(s) | Planned (Unique) | Executed (`Pass+Fail`) | Fully Verified `Pass` | Fail | Blocked | Not run (incl. Partial) | Pass Rate (`Pass/Planned`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Account (`TC-001–022`) | `eebe893` (`5483b66`) | 22 | 19 | 19 | 0 | 0 | 3 | 86.4% |
| Discovery (`TC-040–061`) | `eebe893` (`5483b66`, incl. `TC-060/061` load) | 22 | 18 | 18 | 0 | 0 | 4 | 81.8% |
| Booking & Hold (`TC-101–172`) | `a011af1` (`#84`) + `eebe893` (`5483b66`) | 72 | 41 | 41 | 0 | 0 | 31 | 56.9% |
| Owner Management (`TC-201–277`) | `eebe893` (`5483b66`: `TC-240–246`) | 75 | 7 | 7 | 0 | 0 | 68 | 9.3% |
| System & Acceptance (`TC-301–327`) | `eebe893` (`#90`, `5483b66`, `#72`) + `ed4031a` + `84329c4` (`#91`) | 27 | 12 | 12 | 0 | 0 | 15 | 44.4% |
| **Total Unique Must TCs** | — | **218** | **97** | **97** | **0** | **0** | **121** | **44.5%** |

> **System `Pass` IDs (12/27):** `TC-301`, `TC-302`, `TC-303`, `TC-304`, `TC-306`, `TC-311`, `TC-313`, `TC-316`, `TC-319`, `TC-322`, `TC-323`, `TC-325`.
> **Deduplication Check:** `40` (`a011af1`) + `58` (`5483b66`) − `7` overlap (`TC-101, 105–109, 153`) + `6` unique System IDs (`TC-311, 313, 319, 322, 323, 325`) = **`97` unique `Pass` `case_id`s**.

### 2.1 Partial Verification Log (API/DB Verified, Browser/UI Half Pending — Counted as `Not run` Above)

| TC IDs | Planned Mode (PA4) | Completed Level & Build | Missing Level / Remaining Gap |
| --- | --- | --- | --- |
| `TC-102`, `TC-142`, `TC-149`, `TC-150`, `TC-151`, `TC-152` (6 TCs) | `E2E` | API unit/integration passed (`a011af1`) | Browser UI CSV evidence (`#82`) |
| `TC-127`, `TC-140` (2 TCs) | `API, E2E` | API passed (`a011af1`) + E2E expiry (`eebe893`) | Browser UI CSV reconciliation (`#82`) |
| `TC-310`, `TC-312`, `TC-318`, `TC-320`, `TC-321`, `TC-327` (6 TCs) | `API + Browser` | API/DB regression **6/6 Pass** on `ed4031a` (incl. `TC-312` **10/10** 2-player races) | Browser UI verification |

### 2.2 Breakdown by Automated & Manual Verification Suite

| Suite / Level | Tooling | Executed | Pass | Fail | Build / Evidence |
| --- | --- | ---: | ---: | ---: | --- |
| API Unit + Integration + Coverage | Jest 30 + PostgreSQL 16.16 (`btree_gist v1.7`) | 93 (13 suites) | 93 | 0 | `ed4031a` / `eebe893` (`coverage.md`: **87.17% Stmts**, all 4 core modules ≥ 80% Stmts & Branches) |
| Web Unit Regression | Node native `node --test` | 14 (3 suites) | 14 | 0 | `05cf312` / `ed4031a` (`auth`, `hold-timer`, `owner-facility`) |
| Automated System E2E | Playwright Chromium (`start:e2e` + PG 16.16) | 7 (3 Smoke + 2 UC-05 + 2 UC-06) | 7 | 0 | `eebe893` (`22.9s`, `automation-results.md`) |
| Real-Clock Hold Release (`NFR-03`) | Live `ReleaseJob` (`500 ms`) + PG 16.16 | 10 real-clock samples | 10 | 0 | `ed4031a` (`hold-timing.md`: min `317 ms`, avg `462 ms`, max **`506 ms` ≤ `5,000 ms`**) |
| Local HTTP Load (`NFR-06`) | `tests/performance/discovery-load.js` | 2 endpoints × 100 req (50 conc.) | 2 | 0 | `eebe893` (`5483b66`: `TC-060` P95 **`150.48 ms`**, `TC-061` P95 **`114.67 ms`**, 0 errors) |
| Azure HTTPS Candidate Smoke | Deployed Docker Compose + Caddy (`325fc16`) | Foundation + Player + Owner | 3 | 0 | `325fc16` (`release-smoke.md`: HTTP 308 → HTTPS 200, bookings #5 & #6) |

---

## 3. Exit Criteria Assessment (PA4 Test Plan §2.6)

| # | Exit Criterion | Target | Actual (18/12 Lock) | Verdict | Notes / Exceptions |
| --- | --- | --- | --- | --- | --- |
| E1 | Must TC execution rate | 100% (`218 / 218`) | `97 / 218 (44.5%)` fully verified (+ 14 partial API/DB) | **Partial / Open Gap** | Remaining Owner UI (`TC-201–277` UI), Discovery/Booking UI CSVs not yet submitted by 18/12 lock |
| E2 | Overall pass rate (`Pass / Planned`) | ≥ 90% | `97 / 218 (44.5%)` (`100%` of executed) | **Not Met (0 Failures)** | Zero defects/failures among executed cases; gap is unexecuted UI/device scope |
| E3 | Open Critical/High defects | 0 open | **0 open** | **Pass** | See `defects.md` |
| E4 | Automated CI & Coverage | ≥ 2 UCs × ≥ 2 scenarios, CI unit + ≥ 80% core coverage | **7/7 Playwright E2E** (`eebe893`) + **87.17% API Stmts** (all 4 core modules ≥ 80% Stmts & Branches) | **Pass** | See `automation-results.md`, `coverage.md` |
| E5 | NFR-01–NFR-09 verified with evidence | All 9 NFRs evaluated | `NFR-03`, `NFR-05`, `NFR-09` **Pass**; `NFR-02`, `NFR-04`, `NFR-06`, `NFR-08` **Partial (Local/API Pass)**; `NFR-01`, `NFR-07` **Inconclusive/Pending** | **Partial** | Transparently documented below & in PA5 report |

---

## 4. Non-Functional Requirements (`NFR-01`–`NFR-09`) Evaluation

| NFR | Criterion (PA2 / PA4) | Related TCs | Measurement / Evidence | Verdict |
| --- | --- | --- | --- | --- |
| NFR-01 | Real Safari (version + device) + Chrome, desktop & mobile | `TC-301–327` | `compatibility.md`: **26 / 39 ACs Pass on Desktop Chrome `159.0.8154.112`**; Chrome Mobile, Safari Desktop, Safari Mobile not executed | **Inconclusive (Real Safari & Mobile unverified)** |
| NFR-02 | 10 concurrent runs: 1 hold wins, 0 double bookings | `TC-118`, `TC-119`, `TC-123`, `TC-132`, `TC-133`, `TC-312` | `ed4031a` **10/10** synchronized 2-player races (`201` vs `409 SLOT_CONFLICT`, 0 double holds) + `hold-concurrency.test.js` | **Partial (API/DB 10/10 Pass; browser `TC-312` pending)** |
| NFR-03 | Confirm rejected at expiry; released ≤ 5.0 s (10 real samples) | `TC-126`, `TC-127`, `TC-137`, `TC-138`, `TC-313` | `hold-timing.md` (`ed4031a`): **10/10 real-clock samples**, min `317 ms` / avg `462 ms` / max **`506 ms` ≤ `5,000 ms`**, 10/10 late confirm `409` + `eebe893` E2E `TC-313` | **Pass** |
| NFR-04 | 100% unauthorized guest/player/cross-owner calls rejected | `TC-017`, `TC-128`, `TC-153`, `TC-162`, `TC-240–246`, `TC-307`, `TC-308`, `TC-327` | `eebe893` 93/93 API/DB tests + `5483b66` (`TC-017, 153, 240–246`) + `ed4031a` `TC-327` (`403 NOT_OWNER`) | **Partial (API/DB Pass; browser `TC-307/308/327` pending)** |
| NFR-05 | Passwords stored only as bcrypt/Argon2 hashes | `TC-011`, `TC-022` | `#80` `cb77297` (8/8 bcrypt seed) + `eebe893` `auth.test.js` + `5483b66` (`TC-011, TC-022` Pass) | **Pass** |
| NFR-06 | P95 ≤ 2.0 s across 100 requests, 50 concurrent users | `TC-060`, `TC-061` | `pa4-release-prep-load-2026-12-18.md` (`eebe893`): `TC-060` P95 **`150.48 ms`**, `TC-061` P95 **`114.67 ms`**, 0 errors (local) | **Partial (Local Pass; Azure release load pending)** |
| NFR-07 | ≥ 3 first-time external users complete booking ≤ 3 min | `TC-326` | `usability.md` (`0 / 3` external participants executed by 18/12 lock) | **Pending / Not Executed** |
| NFR-08 | Owner updates visible to players on next reload | `TC-264`, `TC-270–272`, `TC-324` | `84329c4` (`TC-319` Chrome) + `eebe893` `5483b66` (`TC-302` block reflected in player schedule) | **Partial (Block & counter booking verified; price/hours UI pending)** |
| NFR-09 | In-app notifications only; no email/SMS/phone channel | `TC-275`, `TC-276`, `TC-325` | `eebe893` `5483b66` (`TC-302` DB notice + UI display) + source/manifest inspection (`#72`: `schedule-change.repository.js`, `notifications` router, zero SMTP/email/SMS integration) | **Pass** |
