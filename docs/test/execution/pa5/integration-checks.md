# PA5 integration checks

Date 14 December 2026, Vietnam time. This evidence records checks on `pa5/integration`, used for issues [#72](https://github.com/buikhoa130406/se-project-t04/issues/72) and [#73](https://github.com/buikhoa130406/se-project-t04/issues/73).

| Batch | PRs | Verification |
| --- | --- | --- |
| Foundation and fixtures | #75, #80 | Clean install, lint, build, 4 API unit tests and 8 PostgreSQL tests passed |
| Auth and discovery | #88, #81 | Clean install, lint, build, 23 API unit tests and 15 PostgreSQL tests passed |
| Booking and owner API | #84, #76, #77 | Lint, build, 43 API unit tests and 39 PostgreSQL tests passed |
| Player and owner web | #82, #87, #86, #89 | Lint, build, 43 API unit tests, 14 web unit tests and local Chrome smoke passed |
| Deployment | #78 | Compose 2.39.4 validated the integrated configuration. The runbook applies migrations before starting the API and distinguishes fresh demo seeding from an upgrade. |
| Report and QA records | #79, #83, #85 | Kept the report draft and historical test results. |

Node.js 24.15.0, PostgreSQL 16.16 and Chrome on Windows. The test database was isolated. Real player login, court selection, hold after reload, confirmation, history and notifications passed through the web proxy. An unauthenticated hold request returned HTTP 401. Owner login and the management, schedule and counter-booking pages loaded. A counter booking created through the owner API appeared as BOOKED in the player grid.

## Checks on the integrated Playwright build

[#91](https://github.com/buikhoa130406/se-project-t04/pull/91) added the local E2E API launcher and shared test clock in `d8f16b0`. [#90](https://github.com/buikhoa130406/se-project-t04/pull/90) then added the Playwright suite in [integration commit `eebe893`](https://github.com/buikhoa130406/se-project-t04/commit/eebe89377a887d94bed3d7747004b81780a2ebf2).

On 17 December 2026 at 15:32 ICT, Khoa reran the suite from a clean archive of `eebe893` after `npm ci`. All seven tests passed in 22.9 seconds on Chromium with PostgreSQL 16.16, a fresh local test database and `start:e2e`. There were zero skips, retries or failures.

| Suite | Result | Scope |
| --- | --- | --- |
| Smoke | 3/3 passed | Home page, discovery and selection pages, API and database health |
| UC-05 | 2/2 passed | Multi-court hold and rejection of a stale selection after a competing hold |
| UC-06 | 2/2 passed | Booking confirmation and controlled hold expiry with release and reselection |

The three smoke checks and four booking scenarios are evidence for this build. The two `TC-301` scenarios cover parts of the same PA4 case. `TC-313` exercises controlled expiry and the real-clock NFR-03 measurements remain a separate run. See [#72](https://github.com/buikhoa130406/se-project-t04/issues/72) for the regression assignments and [the acceptance summary](execution-summary.md) for the case-level totals.

[Azure smoke evidence](release-smoke.md) is for `325fc16`, the first public HTTPS candidate. Repeat both role-based flows and the HTTPS and API checks on the release commit before recording the final tag in [#73](https://github.com/buikhoa130406/se-project-t04/issues/73).
