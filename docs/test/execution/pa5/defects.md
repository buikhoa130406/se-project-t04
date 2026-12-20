# PA5 Defect Log & Retest Tracking (`PA5-10` · Issue #72)

> **[Final submitted results · 20 December](final-acceptance-065d8ba.md)** — 217 Pass, 1 Fail (TC-326), 0 Not run. NFR-07 unmet. AC-22 passed on iPhone, NFR-01 inconclusive. All seven tracked defects closed. Earlier results below retain their original scope.

## Historical record

- **Tracking System:** GitHub Issues & PR reviews in `buikhoa130406/se-project-t04`
- **Lifecycle (PA4 §2.7):** `New` → `Confirmed` → `In progress` → `Fixed` → `Verified` → `Closed` (or `Rejected` with rationale)
- **Exit Rule:** **0 open Critical or High defects** before final lock (`18/12/2026 16:00`) — **Met (0 open defects; #97 verified on deployed `9e755aa`)**.

---

## 1. Defect Summary (2026-12-19 closeout — technical release `9e755aa`)

| Severity | Total Opened | Open | Fixed (Pending Release Retest) | Verified / Closed | Rejected |
| --- | ---: | ---: | ---: | ---: | ---: |
| Critical | 1 | 0 | 0 | 1 | 0 |
| High | 3 | 0 | 0 | 3 | 0 |
| Medium | 2 | 0 | 0 | 2 | 0 |
| Low | 1 | 0 | 0 | 1 | 0 |
| **Total** | **7** | **0** | **0** | **7** | **0** |

---

## 2. Defect Register (Found During PA5 Review & Integration)

| Defect ID | TC ID(s) | Module | Summary | Severity | Priority | Assignee | Status | Found Build | Fix PR / Commit | Retest Build & Result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DEF-01 | `TC-011`, `TC-012`, `TC-013` | DB Seed (`#64`) | Seeded `app_user.password_hash` values in `test.sql` and `demo.sql` failed `bcryptjs.compareSync` | Critical | P1 | `@nmt1206` | **Verified / Closed** | `#80` `7a62714` | `#80` `cb77297` | `cb77297` / `eebe893`: **8/8 PG16 + bcrypt Pass** |
| DEF-02 | `TC-125`, `TC-240–246` | Booking API (`#67`) | `confirmBooking` only checked `IN_PERSON` in one direction; `createHold(..., isDirect=true)` lacked in-tx `FACILITY_OWNER` & `owner_id` check | High | P1 | `@nmt1206` | **Verified / Closed** | `#84` `3914aa9` | `#84` `a011af1` | `a011af1` / `eebe893`: **93/93 API Pass** |
| DEF-03 | `TC-139`, `TC-314` | Booking API (`#67`) | `releaseHold` rolled back `EXPIRED / release_failed_at` state before throwing `503 RELEASE_FAILED` | High | P2 | `@nmt1206` | **Verified / Closed** | `#84` initial | `#84` `3914aa9` | `3914aa9` / `eebe893`: **Pass** |
| DEF-04 | `TC-313` | E2E Automation (`#71`) | `booking-confirm.spec.js` expected 0 bookings for P1 despite 4 seeded P1 bookings in `seeds/test.sql`, and smoke accepted 404/NotFound | High | P1 | `@nmt1206` / `@Lysivi2005` | **Verified / Closed** | `#90` `e09b18d`, `5f304eb` | `#90` `ad7eabd`, `3c00f5c` | `eebe893`: **7/7 Playwright Pass (22.9s)** + negative smoke verified |
| DEF-05 | `TC-319`, `TC-322`, `TC-323` | Owner Schedule (`#69`) | Owner schedule-change replay schema mismatch during integration | Medium | P2 | `@buikhoa130406` | **Verified / Closed** | `pa5/integration` | `325fc16` | `eebe893`: **50/50 DB Integration Pass** |
| DEF-06 (`#94`) | Owner UI (`UI-14`, `UI-15`) | Owner Calendar (`#70`) | `OwnerCalendar` duplicated date controls after successful schedule updates due to duplicate sibling `key={key}` | Low | P3 | `@buikhoa130406` | **Verified / Closed** | `ed4031a` (video recording) | PR `#95` (`e85fe25` / `59b7a22`) | Local retest `59b7a22`: **17/17 Playwright + 3/3 preview + 14/14 web unit Pass**; Azure `bdff666`: owner calendar no-op schedule apply, grid reload and single toolbar verified |

| DEF-07 (`#97`) | `TC-142`, `TC-315` | Booking UI | Browser Back returns to selection before APP hold released | Medium | P2 | @buikhoa130406 | **Verified / Closed** | `bdff666` | PR `#98`, `9e755aa` | Chrome 20/20; exact variants 3/3; WebKit 20/20; [regression evidence](https://github.com/buikhoa130406/se-project-t04/blob/6439cb140bfa99e488813751810f5984d8a9c94e/docs/test/execution/pa5/fix97-2026-12-19.md); [Azure live retest](azure-fix97-2026-12-19.md) |

---

## 3. Standard Defect Issue Template

When opening a defect Issue on GitHub, include:

```markdown
- **Related TC(s):** TC-xxx
- **Severity / Priority:** Critical | High | Medium | Low
- **Environment / Build:** commit `<sha>`, PostgreSQL 16, browser/OS
- **Fixture / Seed:** `npm run db:reset:test` (or custom steps)
- **Steps to Reproduce:**
  1. ...
  2. ...
- **Expected Result:** (cite PA2/PA3/PA4 requirement)
- **Actual Result:** (exact HTTP status, error code, DB rows, screenshot/log)
- **Assignee & Target Retest:** `@username`, before `<date/time>`
```
