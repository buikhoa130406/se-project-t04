# Mobile WebKit compatibility evidence — 18 December 2026

Run on application source eebe893, also used by integration candidate ed4031a (documentation-only difference). Playwright 1.66.0 with WebKit 27.2 build 2405 ran on Windows, with PostgreSQL 16.16 isolated test data and the shared E2E clock. Both configurations emulate mobile device properties.

| Emulated device | CSS viewport | Touch | Smoke | UC-05 | UC-06 | Total |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| iPhone 13 | 390 x 664 | Yes | 3/3 | 2/2 | 2/2 | 7/7 |
| iPad Mini | 768 x 1024 | Yes | 3/3 | 2/2 | 2/2 | 7/7 |

The run started at 17:39 ICT and completed in 56.6 seconds. All 14 executions passed without skips, retries or failures. The booking scenarios exercised multi-court holds, atomic rejection of stale selections, booking confirmation and controlled expiry/reselection. The smoke tests covered home, search and court selection, and API/database health.

See the [per-test results](evidence/webkit-mobile-2026-12-18.json) and [Playwright configuration](evidence/playwright.webkit-mobile.config.js.txt) for reproduction. The configuration is saved as evidence alongside the existing tests. It can be copied to the repository root as playwright.webkit-mobile.config.js and used with the existing isolated E2E database runbook.

These are supplementary WebKit emulation results for NFR-01. Record the two configurations separately from real Safari on macOS/iOS/iPadOS. The PA4 real-Safari criterion remains inconclusive until the required physical or hosted real-device checks run. This run does not add new unique Must case IDs to the acceptance total.
