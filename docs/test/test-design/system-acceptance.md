# Test Design — System and Acceptance

| Item | Value |
| --- | --- |
| Scope | [Issue #48](https://github.com/buikhoa130406/se-project-t04/issues/48), WBS 4.1.6, PA4 Sections 3 and 4 |
| Assignee and reviewers | Bùi Nguyễn Đăng Khoa. Nguyễn Minh Trí reviews business rules and acceptance mapping. Lý Sĩ Vĩ reviews compatibility and the owner journey. |
| Test cases | [TC-301–TC-327, specifications and acceptance matrix](../test-cases/system-acceptance.md) |
| Status | PA4 test design. Execution results and test evidence are recorded in PA5. |

## 1. Scope and inputs

Test the five Must-have features through the responsive web application. Exercise the transitions between guest browsing, player booking and the schedule shared by players and facility owners. NFR-01 and NFR-07 belong to this test set. The functional groups retain detailed coverage of their respective data partitions, API branches and performance targets.

| Input | Use in this design |
| --- | --- |
| [Submitted PA2 SRS](../../../pa/PA2/T04-PA2-SoftwareRequirementsSpecification.docx), Sections 5–7 and 9 | Acceptance criteria AC-01–AC-39, business rules and measurable NFRs |
| [Submitted PA3 design](../../../pa/PA3/T04-PA3-SoftwareDesign.docx), [UI specification](../../design/ui/ui-design-specification.md) and [API contract](../../design/interfaces/api-contract.md) | Screen IDs, role and ownership checks, shared schedule, hold lifecycle and owner confirmation |
| [PA3 traceability](../../design/traceability.md) | Links between baseline requirements, use cases and designs. Supply PA4 TC mappings to [#45](https://github.com/buikhoa130406/se-project-t04/issues/45). |
| [Test Plan #54](https://github.com/buikhoa130406/se-project-t04/pull/54), Sections 2.4–2.6 | Shared sample data, browser and clock conventions, and evidence rules. Use the current reviewed conventions when the plan is finalized. |
| [Account & Discovery #46](https://github.com/buikhoa130406/se-project-t04/issues/46), [Booking & Hold #55](https://github.com/buikhoa130406/se-project-t04/pull/55), [Owner Management #52](https://github.com/buikhoa130406/se-project-t04/pull/52) | Reuse the approved module procedures and fixtures for the acceptance runs. System-specific cases cover the user-visible outcomes across screens and actors. |

Check password storage, the full NFR-02 contention suite, and NFR-06 load in their owning test sets. A system run can use their supporting evidence when a criterion calls for it. Payment, external notifications as a feature, native mobile apps and additional marketplace features are outside the scope.

## 2. Cross-feature journeys

| Journey | Actor and start | End condition | Features, use cases and key evidence |
| --- | --- | --- | --- |
| Guest discovery to player confirmation | A guest searches for synthetic facility F1 and selects a valid multi-court session. | Login returns the user to Home with no hold. After reselection, the player confirms one booking for both courts. A second player sees held, then booked slots on reload. | F01–F04. UC-02–UC-06. FR-04–FR-12, FR-23, FR-24, FR-31. TC-301. |
| Owner blocks a range and the player sees the result | Owner O1 opens the schedule for F1. A confirmed multi-court booking intersects one slot of a proposed block, and all affected bookings are at least 24 hours ahead. | The owner reviews the warning and affected list and confirms. The entire booking is cancelled, only the intended slot is blocked, and the affected player sees the in-app notice. | F03–F05. UC-04, UC-07, UC-11. FR-08, FR-16, FR-20, FR-22, FR-29, FR-30. TC-302 and TC-325. |
| Player meets a newly occupied slot | Signed-in P1 has three slots selected. A second session holds one, or O1 changes availability before P1 proceeds. | The stale selection is rejected in full. P1 sees the affected slot, cleared selection and refreshed schedule and can make a new valid selection. | F03–F05. UC-04, UC-05, UC-11. FR-08, FR-13, FR-22, FR-32. TC-311. |
| Counter booking appears to players | O1 uses the counter workflow on F1. P1 has a player view of the same facility date. | A free slot 30 minutes ahead can be held and confirmed at the counter. It is shown as booked to P1 on reload. An occupied slot remains unavailable for counter booking. | F03–F05. UC-04, UC-13. FR-08, FR-21, FR-22, FR-27. TC-319. |
| Owner edits a facility and the player reloads | O1 updates F1 court information, prices or hours using a valid fixture. | An authorized change is saved. The player sees the correct information, per-slot price or availability on the next load. | F03 and F05. UC-04, UC-09, UC-10, UC-12. FR-07, FR-17–FR-19, FR-29 and NFR-08. TC-324. |

### 2.1 Partitions, boundaries and decisions

Use the owning case for the detailed equivalence and boundary checks. At system level, carry the observable behavior through the applicable screen and shared schedule.

| Condition | Cases at system level | Expected boundary or rule |
| --- | --- | --- |
| Session and permission | TC-301, TC-307–TC-308 | Guest Proceed requires sign-in. Guest and player cannot use owner actions. An owner can manage only their own facilities. |
| Selection and schedule | TC-301, TC-310–TC-312, TC-319 | Valid consecutive slots may be on multiple courts within one facility. A stale slot rejects the whole selection. Only one competing request acquires a hold. |
| Hold expiry and restoration | TC-313–TC-317 | Confirmation stops at the original expiry. Fixed-expiry release completes within five seconds. Explicit cancel/back/change requests release. Reload preserves the original expiry. |
| Player lead time and cancellation | TC-318–TC-321 | Player lead time of exactly 60 minutes is allowed and 59 minutes is rejected. Whole-booking cancellation at exactly three hours is allowed and at 2 hours 59 minutes is rejected. The owner counter workflow is exempt from the player lead-time rule. |
| Owner changes | TC-302, TC-322–TC-324 | A block needs at least 24 hours' notice. The earliest start of each affected booking must be at least 24 hours away. An affected hold requires waiting and revalidation before a change can apply. |

These Proceed-to-booking rules isolate one condition per run. All authenticated examples use a valid lead time and one facility before the staged availability change.

| Condition or outcome | Guest with a valid selection | Signed-in player with a free selection | Signed-in player with a stale selection |
| --- | --- | --- | --- |
| Hold written | None | All selected slots | None |
| Visible next action | Sign in, return to Home and select again | Review the selection on the hold screen | Identify the problem, clear the selection and refresh availability |
| Case | TC-301, steps 1–3 | TC-301, steps 4–5 | TC-311 |

## 3. Environment and fixtures

- Use a test deployment of the responsive React/Express/PostgreSQL application and an isolated test database. Record the build or commit, device model, OS, real browser version and viewport for each PA5 run. Follow Test Plan #54 for the server configuration and evidence format.
- Use synthetic accounts G (guest), P1 and P2 (players), O1 and O2 (facility owners) from Test Plan Section 2.5.2. Generate test credentials in the fixture. Run different actors in separate browser sessions and keep one case's data separate from the next.
- F1 is O1's CourtConnect Center in Thủ Đức with badminton, parking, showers and opening hours 06:00–22:00. C1 is VND 100,000 per 30-minute slot before 18:30 and VND 120,000 from 18:30. C2 is VND 100,000 per slot. F2 is O2's Eastside Arena. Seed a second O1 facility or additional matching and nonmatching search results only in the cases that need them.
- All fixture times are local to Asia/Ho_Chi_Minh, while API and database timestamps are UTC. In the detailed cases, D is the scenario reference date, the clock starts at D 10:00, and the playing date is D+2. Control the authoritative clock or seed timestamps relative to the database clock for simulated boundaries. Measure five-second release with the real worker and database timestamps. Keep presence active until expiry in fixed-expiry runs and use separate runs for lost presence or restart.

## 4. Acceptance and compatibility (NFR-01)

Run [AC-01–AC-39 in the acceptance matrix](../test-cases/system-acceptance.md#2-acceptance-and-compatibility-matrix) in each of these configurations.

| ID | Browser and layout | Required evidence |
| --- | --- | --- |
| CD | Current stable Google Chrome, desktop layout. Proposed viewport 1440 × 900. | Exact Chrome version, OS and viewport. |
| CM | Current stable Google Chrome, mobile layout. Proposed CSS viewport 390 × 844. | Exact version and device or Chrome mobile emulation profile. Record touch and layout behavior. |
| SD | Current Apple Safari on macOS, desktop layout. Proposed viewport 1440 × 900. | Actual Safari/macOS versions and viewport. |
| SM | Current Apple Safari on an iPhone, mobile layout. Use the device's measured viewport, with 390 × 844 as the planning reference. | Actual iPhone model, iOS and Safari versions, and viewport. |

For each configuration, reset or isolate fixtures, execute the mapped case steps and record the oracle for each AC separately. Check that actions remain usable and that required content, status labels and warnings are visible in the target layout. Where a case involves another actor, database evidence, timing or a fault, use the owning group's test controls to arrange the condition and check the acceptance outcome in the target browser. For API-only rejection steps, also record the visible client state and the supporting API or test-data evidence. A passing API check alone cannot establish compatibility.

Each of the 39 criteria must pass in all four configurations for NFR-01. A missing device or an unexecuted cell leaves the applicable compatibility verdict open. Playwright WebKit can provide supplemental evidence for Safari. Record real Safari results separately. Use the PA3 UI accessibility checklist for focus, labels and status text during layout review.

## 5. First-time-player usability (NFR-07)

Use TC-326 with **at least three first-time players outside the team**. Give each participant a fresh, equivalent scenario and authenticate them before timing begins. Present the booking goal and fixture details without explaining the click sequence, and give no assistance during the measured task.

Start the stopwatch when the participant begins the search on Home. Stop it when a valid booking confirmation is visible on UI-08. Registration and login are outside the timed task. Record an anonymized participant ID, device/browser, elapsed time, whether confirmation succeeded and whether help was needed. Every participant must complete the search, slot selection, Proceed to booking and confirmation within **three minutes without assistance**. An unfinished or assisted attempt fails the criterion. Report individual outcomes in PA5.

## 6. PA5 automation, smoke and regression

The following four scenarios are the proposed minimum system automation set. Playwright is the planned browser tool, subject to the Test Plan. No automation code is part of this PA4 deliverable.

| Use case | Main scenario | Alternative or exception scenario |
| --- | --- | --- |
| UC-05, Select courts and proceed to a hold | TC-301, steps 4–5. Hold a valid two-court selection and confirm another player sees the held slots. AC-12, AC-15, AC-16 and AC-38. | TC-311, competing-hold variant. Reject the entire stale selection and refresh the schedule. AC-17 and AC-37. |
| UC-06, Confirm booking | TC-301, step 6. Confirm the valid hold and observe one confirmed multi-court booking. AC-13 and AC-19. | TC-313, expiry scenario. Observe disabled confirmation, verify the expired confirmation is rejected and check recovery after release. AC-20, AC-35 and AC-39. |

Use the deterministically controlled expiry check for repeatable automation and keep the real-time five-second samples in the scheduled verification run. For smoke, use guest search, sign-in and one successful hold/confirm from TC-301, followed by the player schedule reload from TC-319. For release regression, rerun the two detailed journeys and the cases affected by changes in authentication, shared schedule, hold timing or responsive UI. Record results per case and per browser in PA5.

## 7. Review and integration points

- Trí reviews the AC-to-TC mapping against PA2 and the expected behavior shared with Booking & Hold. Vĩ reviews the owner journey and the Chrome/Safari desktop/mobile matrix.
- Confirm real Safari devices, build and test clock/failure controls before execution. Record a blocked case and its reason when the required setup is unavailable.
- Confirm the Account & Discovery case IDs with #46 when its PR is available. Matrix rows already specify system cases for AC-01, AC-03, AC-04 and AC-09–AC-11.
- Supply the acceptance mapping and the two detailed cases to #45 and #49. Use the reviewed TC IDs in the combined PA4 traceability matrix.
