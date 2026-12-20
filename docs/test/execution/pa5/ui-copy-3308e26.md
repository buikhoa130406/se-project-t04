# PA5 — Customer-facing UI copy cleanup

Candidate technical release [3308e26](https://github.com/buikhoa130406/se-project-t04/commit/3308e26895f166c9bd7d2026993e14ef38905d4f), merge of [PR #100](https://github.com/buikhoa130406/se-project-t04/pull/100). Khoa reported `RELEASE_OK_SHA=3308e26` after SSH promotion. Independent Azure checks on 20 December 2026 (ICT) confirmed the new frontend bundle `index-WPSHnI5a.js`, HTTPS and database readiness.

## Root cause and scope

The reported button text was explicitly authored in `FacilityDetailPage.jsx` during the discovery implementation (commit `9a1fa9e`). Review also found design identifiers in the auth and owner UI from `1ad0d56` and `b54909d`. These were JSX text or JavaScript display strings, preserved from the implementation traceability work.

- Facility detail: normal booking button and Vietnam time-zone label.
- Authentication: human-readable roles and sample account labels.
- Player booking: a natural message describing an existing counter hold.
- Owner: navigation, section titles, descriptions, sample-mode labels, API endpoint text and error copy.

Retained identifiers in source comments and automated test design support traceability. The change affects the displayed text, with no route, database schema, API contract or booking logic changes.

## Verification

| Check | Result |
| --- | --- |
| Static analysis | ESLint pass |
| Production build | Vite pass |
| API unit tests | 43/43 Pass |
| Web unit tests | 14/14 Pass |
| Chromium E2E, isolated PostgreSQL 16.16 | 17/17 Pass, no retries; includes owner UI and the facility-detail CTA |
| [GitHub CI 50520031559](https://github.com/buikhoa130406/se-project-t04/actions/runs/50520031559) | Success |
| Working-software recording | 1/1 Playwright scenario Pass without retries, 4 min 37 s; recorded against the tested source. Replaced the existing [Drive video](https://drive.google.com/file/d/1vr5fQivfR1zk0XA2zZAEGfKY7gCXsmLe/view?usp=drivesdk); the same file ID and anyone-with-link reader permission were verified, and the MD5 matches the local file `7ef25f431cda91f76d1485f8884442e9`. Signed-out playback remains to be checked. |
| Azure promotion | Verified: HTTPS web 200; API 200, database ready; HTTP 308 to HTTPS; new frontend asset. |
| Azure UI | Facility CTA “Chọn sân và đặt lịch” and Vietnam time label verified; CTA navigates to court selection; login/register and owner schedule/direct-booking checks passed with no visible UI/UC/TC/PR identifiers. |
| TC-326 fixture readiness | Three Sân 1 slots on 22 December (16:00, 16:30, 17:00 ICT) AVAILABLE; no holds or bookings were created in this check. |
| TC-326 | Pending real first-time participants |

The release archive checksum is `63ff7ec1920f42257fec253f3c3e4219fdd089744e8032d3d0947721e90a1ef2`. Use `promote-courtconnect-3308e26.sh` to preserve the existing database and private environment; never seed or reset the demo during an upgrade.


## Live evidence (20 December 2026 ICT)

- [Facility details](evidence/azure-3308e26-clean-facility.png)
- [Owner schedule](evidence/azure-3308e26-owner-schedule.png)
- [Owner direct booking](evidence/azure-3308e26-owner-direct.png)
- [CI summary](evidence/ci-3308e26-summary.png) and [CI verify job](evidence/ci-3308e26-latest.png)

The existing PA4 registry retains 217/218 Pass, 0 Fail, 1 Not run and 7/9 NFRs. The copy-only change and its regression checks are supplementary; historical run builds are retained.
