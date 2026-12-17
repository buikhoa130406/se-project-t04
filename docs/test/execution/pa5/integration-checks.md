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

The smoke results are preliminary and do not update the acceptance totals in [execution-summary.md](execution-summary.md). The automation PR #90 still needs its smoke assertions, repeatable fixture setup and UC-06. Docker image execution, public HTTPS for the integrated build and the full PA4 acceptance matrix remain pending.
