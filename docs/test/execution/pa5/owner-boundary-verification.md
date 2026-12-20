# PA5 owner boundary verification

Tested on 15 December 2026 (ICT), code commit [84329c4](https://github.com/buikhoa130406/se-project-t04/commit/84329c425fc9e7ba84b2f9fbf2322a488d9bde66), Node.js 24, isolated PostgreSQL 16.16 and desktop Chrome. The run used the integrated API and PA4 test seed on localhost. The Azure demo smoke is recorded separately in [release-smoke.md](release-smoke.md).

| PA4 case | API evidence | Desktop Chrome evidence |
| --- | --- | --- |
| TC-319 | The player's request was rejected at 30 minutes. The owner placed an in-person hold and confirmed it. Separate held, booked and blocked slots were rejected with 409 and retained their state. | With the clock fixed at 17:30 on 20 December, the owner confirmed the 18:00 slot in the counter UI. The player grid showed Booked and disabled selection. [Confirmation](evidence/owner-boundary-319-chrome.png) |
| TC-322 | A free aligned slot 23 h 59 min away was rejected with `BLOCK_DEADLINE_PASSED`. Block, court deletion and operating-hour change affecting an existing booking with an earlier slot under 24 hours were rejected with `BOOKING_TOO_SOON`. The booking stayed confirmed. | Preview showed the correct message for the 23 h 59 min block and rejected a later affected slot because the booking starts earlier on another court. [Deadline message](evidence/owner-boundary-322-chrome.png) |
| TC-323 | An affected active hold blocked apply. Fresh preview allowed the change after release. After confirmation, applying a stale preview returned `AFFECTED_BOOKINGS_CHANGED` and required the new booking ID. | The browser showed the active-hold warning, allowed retry after release, and asked for a second confirmation when the affected booking list changed. [Reconfirmation](evidence/owner-boundary-323-chrome.png) |

The automated integration file is [owner-acceptance.test.js](../../../../src/api/test/integration/owner-acceptance.test.js). All 11 tests in that suite passed, including an extra test for hold expiry and the release worker using the same clock. The full run passed 57 unit tests and 50 PostgreSQL integration tests. The launcher returned the simulated time and advanced it on the next request. The standard API returned the actual time with `TEST_NOW` exported.

The [case results](case-results-owner-boundaries.csv) describe the levels and configurations executed. Other devices and the full #90 suite remain outside this run.
