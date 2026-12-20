# Additional owner acceptance — 19 December 2026 (ICT)

Release ed4031a5805815b5acc3095c57f7636c679369cb (application code eebe893). Local isolated PostgreSQL 16.16, Node 24, Playwright with installed Google Chrome, TEST_NOW 2026-12-20T09:00:00+07:00, synthetic fixtures reset before each test. No change to Azure.

Executed 2026-12-19 02:50:59 ICT (2026-12-18T19:50:59.15Z), 15.443 seconds, 3 passed, 0 failed, 0 skipped, 0 flaky.
 
| Case | Level | Observed result | Status |
| --- | --- | --- | --- |
| TC-232 | E2E | Owner preview displayed warning for booked slot; declined via Quay lại; booking statuses, schedule entries, notifications unchanged; booked slot persisted after reload (5.0 s). | Pass |
| TC-262 | E2E | Owner held 09:30 at simulated 09:00; reload restored same hold identity and enabled confirm; confirmed IN_PERSON booking in DB and slot displayed booked (3.9 s). | Pass |
| TC-280 | API | Authenticated owner2 attempted preview on owner1 facility; HTTP 403; schedule entries unchanged (2.4 s). | Pass |

Script: tests/e2e/pa5-owner-closeout.spec.js. Reproduce with the existing local E2E launcher and isolated *_test database; run `npm run test:e2e -- tests/e2e/pa5-owner-closeout.spec.js --retries=0`. The executed configuration used separate API/Web ports 55471/55472 and video disabled (trace/screenshot retained on failure). Results are separate from the original 7-test system suite and from #85 until reviewed.

Remaining external tests: TC-326 and NFR-01 on physical browsers. 
