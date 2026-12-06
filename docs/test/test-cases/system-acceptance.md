# Test Cases — System and Acceptance

**Scope.** WBS 4.1.6, [Issue #48](https://github.com/buikhoa130406/se-project-t04/issues/48). See the [test design](../test-design/system-acceptance.md) for fixtures, methods and responsibilities. All results are planned for PA5.

## 1. Test case list

| ID | Title | Req. / use case | Technique | Priority | Automated? |
| --- | --- | --- | --- | --- | --- |
| TC-301 | Verify guest discovery leads to one confirmed multi-court booking after login and reselection | UC-02–UC-06, FR-04–FR-12, FR-23, FR-24, FR-31, BR-03, BR-04, AC-01–AC-03, AC-12, AC-13, AC-15, AC-16, AC-19, AC-38 | E2E, acceptance | High | Yes, E2E |
| TC-302 | Verify an owner block cancels the affected booking and updates the player schedule and notice | UC-04, UC-07, UC-11, FR-08, FR-16, FR-20, FR-22, FR-29, FR-30, BR-11, BR-16, NFR-08, NFR-09, AC-28, AC-32 | E2E, acceptance | High | Yes, E2E candidate |
| TC-303 | Verify a new guest returns to sign-in after successful registration | UC-01, FR-01, FR-24, AC-04 | UC, acceptance | High | Yes, E2E candidate |
| TC-304 | Verify search and amenity filters return the exact matching facilities | UC-03, FR-04, FR-05, AC-09, AC-10 | EP, acceptance | High | Yes, E2E candidate |
| TC-305 | Verify facility details show both courts and all four schedule states on the selected date | UC-04, FR-06–FR-08, AC-11 | EP, acceptance | High | Yes, E2E candidate |
| TC-306 | Verify a signed-in player's booking list shows only their own bookings | UC-07, FR-01, FR-02, FR-16, AC-05 | EP, acceptance | High | Yes, E2E candidate |
| TC-307 | Verify guest and player sessions cannot perform owner functions | UC-02, UC-09–UC-13, FR-01, NFR-04, AC-06 | EP, acceptance | Critical | Yes, API + browser |
| TC-308 | Verify another owner cannot modify a facility and can still view its public information | UC-04, UC-09–UC-13, FR-03, BR-10, NFR-04, AC-07 | EP, acceptance | Critical | Yes, API + browser |
| TC-309 | Verify one owner can manage two facilities independently | UC-09, FR-03, FR-17, BR-10, AC-08 | UC, acceptance | Medium | Yes, E2E candidate |
| TC-310 | Verify a slot from a second facility cannot be added to the same booking | UC-04, UC-05, FR-09, BR-03, AC-14 | EP, acceptance | High | Yes, E2E candidate |
| TC-311 | Verify Proceed rejects the entire stale selection after a competing hold or owner schedule change | UC-04, UC-05, UC-11, FR-08, FR-13, FR-22, FR-32, BR-05, AC-17, AC-37 | Decision table, acceptance | High | Yes, E2E |
| TC-312 | Verify only one player acquires the same slot when requests compete | UC-05, FR-13, NFR-02, AC-18 | Concurrency, acceptance | Critical | Yes, synchronized requests + browser |
| TC-313 | Verify fixed hold expiry rejects confirmation and allows reselection after release | UC-06, FR-11, FR-14, FR-31, BR-01, BR-07, NFR-03, AC-20, AC-35, AC-39 | BVA, state transition | High | Yes, E2E + timing probe |
| TC-314 | Verify the hold screen reports a processing failure when release fails | UC-06, FR-14, BR-07, NFR-03, AC-20 | State transition, acceptance | High | Yes, E2E with controlled failure |
| TC-315 | Verify cancel, back and selection changes request release and refresh availability | UC-06, FR-14, BR-07, AC-21 | UC, state transition | High | Yes, E2E candidate |
| TC-316 | Verify reloading the hold screen keeps the same hold and remaining time | UC-06, FR-25, FR-31, BR-07, NFR-03, AC-22 | BVA, state transition | High | Yes, E2E candidate |
| TC-317 | Verify tab closure or disconnection uses best-effort release and fixed-expiry fallback | UC-06, FR-14, FR-26, BR-07, NFR-03, AC-23 | State transition, acceptance | High | Manual + supporting logs |
| TC-318 | Verify a player can proceed at 60 minutes but cannot proceed at 59 minutes | UC-05, FR-27, BR-08, AC-24 | BVA, acceptance | High | Yes, API + browser |
| TC-319 | Verify counter booking is accepted 30 minutes ahead and respects the shared schedule | UC-04, UC-13, FR-21, FR-22, FR-27, BR-08, BR-13, NFR-08, AC-25, AC-33 | BVA, cross-feature | High | Yes, E2E candidate |
| TC-320 | Verify player cancellation is allowed at three hours and refused at 2 hours 59 minutes | UC-08, FR-28, BR-09, AC-26 | BVA, acceptance | High | Yes, API + browser |
| TC-321 | Verify the player must cancel the entire multi-court booking | UC-08, FR-28, BR-09, AC-27 | EP, acceptance | High | Yes, E2E candidate |
| TC-322 | Verify owner changes are rejected at the applicable under-24-hour boundary | UC-11, UC-12, FR-20, FR-29, BR-11, BR-12, AC-29, AC-31 | BVA, acceptance | High | Yes, API + browser |
| TC-323 | Verify the owner waits for an affected hold and retries with revalidation | UC-11, UC-12, FR-29, BR-11, AC-30 | State transition, acceptance | High | Yes, API + browser |
| TC-324 | Verify owner changes to owned facility data, hours and prices are shown to players on reload | UC-04, UC-09, UC-10, UC-12, FR-17–FR-19, FR-29, NFR-08, AC-34 | UC, cross-feature | High | Yes, E2E candidate |
| TC-325 | Verify owner-cancellation notifications are available only in the application | UC-07, UC-11, FR-30, BR-16, NFR-09, AC-32 | Inspection, acceptance | High | Manual + notification evidence |
| TC-326 | Verify first-time players complete search through confirmation within three minutes | UC-03, UC-05, UC-06, NFR-07 | Observed usability session | High | Manual |
| TC-327 | Verify another player cannot confirm an active hold that they do not own | UC-06, FR-11, NFR-04, AC-36 | EP, acceptance | Critical | Yes, API + browser |

## 2. Acceptance and compatibility matrix

Every row applies to all four configurations from the [design](../test-design/system-acceptance.md#4-acceptance-and-compatibility-nfr-01). CD = Chrome desktop, CM = Chrome mobile, SD = Safari desktop, SM = Safari mobile. There are 39 criteria and 156 planned checks. Record actual results and link evidence per cell in PA5. Timing, concurrency and ownership checks use the supporting test evidence as well as the stated browser observation.

| PA2 AC | System case and observable acceptance check | CD | CM | SD | SM |
| --- | --- | --- | --- | --- | --- |
| AC-01 | TC-301. A guest can search, filter by amenity and open facility details with identified courts, prices and slot states. | Planned | Planned | Planned | Planned |
| AC-02 | TC-301. Guest Proceed prompts sign-in. No hold is written and the slots remain available to P2. | Planned | Planned | Planned | Planned |
| AC-03 | TC-301. Successful login returns to Home with no hold. The player must select the slots again. | Planned | Planned | Planned | Planned |
| AC-04 | TC-303. Register a valid synthetic account from the guest flow. The next screen is sign-in. | Planned | Planned | Planned | Planned |
| AC-05 | TC-306. Seed bookings for P1 and P2. P1's booking list contains only P1's bookings. | Planned | Planned | Planned | Planned |
| AC-06 | TC-307. Exercise the normal owner actions as guest and player in the test environment. Both are denied and the fixture stays unchanged. | Planned | Planned | Planned | Planned |
| AC-07 | TC-308. O2 attempts to modify F1. The owner's action is denied, F1 stays unchanged and its public page remains accessible. | Planned | Planned | Planned | Planned |
| AC-08 | TC-309. Seed two separate O1 facilities. Save a distinct valid update to each and verify their identities and saved values stay separate. | Planned | Planned | Planned | Planned |
| AC-09 | TC-304. Compare the full result set, including any paginated results, with the fixture's matching sport/location set. | Planned | Planned | Planned | Planned |
| AC-10 | TC-304. Apply an amenity filter to the search results and compare the reduced result set with the fixture. | Planned | Planned | Planned | Planned |
| AC-11 | TC-305. Select the seeded date on F1. Verify both court IDs, slot prices, 30-minute periods and distinct Available, Held, Booked and Unavailable states. | Planned | Planned | Planned | Planned |
| AC-12 | TC-301. Before Proceed, P2 can independently select the same free slots. No hold exists from ordinary selection. | Planned | Planned | Planned | Planned |
| AC-13 | TC-301. Confirm one booking for C1 18:00–19:00 and C2 19:00–20:30, with two and three slots respectively. | Planned | Planned | Planned | Planned |
| AC-14 | TC-310. With a selection in F1, attempt to add an F2 slot. No hold or booking can include both facilities. | Planned | Planned | Planned | Planned |
| AC-15 | TC-301. Proceed after login and reselection. All five slots are held for the player, with expiry up to five minutes. | Planned | Planned | Planned | Planned |
| AC-16 | TC-301. While P1's hold is active, P2 reloads the date and can see the five held slots but cannot select them. | Planned | Planned | Planned | Planned |
| AC-17 | TC-311. P2 holds one of P1's three selected slots before P1 proceeds. P1 obtains no hold, sees the problem and receives a cleared, refreshed selection. | Planned | Planned | Planned | Planned |
| AC-18 | TC-312. Synchronize two Proceed requests for one free slot. Verify one winner, one rejected request and one hold, and observe each outcome in the target layout. | Planned | Planned | Planned | Planned |
| AC-19 | TC-301. Confirm a valid owned hold after availability revalidation. The app displays automatic confirmation and the booking appears in history. | Planned | Planned | Planned | Planned |
| AC-20 | TC-313 and TC-314. At fixed expiry confirm is rejected immediately and the UI shows expiry and disables the action. Verify release within five seconds, refreshed availability and reselection. In a separate controlled failure, verify the error and that selection does not resume as if release succeeded. | Planned | Planned | Planned | Planned |
| AC-21 | TC-315. Use independent fixtures for cancel, back and change selection. Verify the release request and refreshed availability after completion for each. | Planned | Planned | Planned | Planned |
| AC-22 | TC-316. Reload at approximately two minutes remaining. Check the same hold and original expiry against fresh server time. The countdown does not reset to five minutes. | Planned | Planned | Planned | Planned |
| AC-23 | TC-317. Run tab closure and disconnection variants and check evidence of the best-effort attempt. Run fixed-expiry fallback separately when presence is unknown or the early release has not completed. | Planned | Planned | Planned | Planned |
| AC-24 | TC-318. For an 18:00 slot, verify Proceed accepts at 17:00 and rejects at 17:01. Use independent fixtures and authoritative server time. | Planned | Planned | Planned | Planned |
| AC-25 | TC-319. O1 holds then confirms a free own-facility slot 30 minutes ahead using the counter flow. | Planned | Planned | Planned | Planned |
| AC-26 | TC-320. With earliest start 18:00, use independent bookings for cancellation at 15:00 and 15:01. The first is accepted, the second is denied and remains confirmed. | Planned | Planned | Planned | Planned |
| AC-27 | TC-321. An individual court cannot be cancelled from the multi-court booking. A valid full cancellation releases both courts. A change requires a new booking. | Planned | Planned | Planned | Planned |
| AC-28 | TC-302. Preview shows affected bookings and a warning. Confirming the eligible block cancels the whole affected booking, updates the schedule and creates a notice. | Planned | Planned | Planned | Planned |
| AC-29 | TC-322. Use a booking with earliest start under 24 hours. Reject the full block, deletion or operating-hour change that would affect it and verify no cancellation. | Planned | Planned | Planned | Planned |
| AC-30 | TC-323. Verify the owner cannot apply while an affected hold remains. After release or confirmation, retry and revalidate before any schedule change is allowed. | Planned | Planned | Planned | Planned |
| AC-31 | TC-322. Use a well-aligned block starting 23 h 59 min away and no affected bookings. The block is rejected for insufficient notice. | Planned | Planned | Planned | Planned |
| AC-32 | TC-302 and TC-325. On opening the app, P1 sees the correct cancellation reason, booking and affected courts/slots. Corroborate in-app-only delivery with the PA5 inspection. | Planned | Planned | Planned | Planned |
| AC-33 | TC-319. P1 sees the confirmed counter booking as Booked on reload. In independent variants, held and booked slots cannot be overwritten. | Planned | Planned | Planned | Planned |
| AC-34 | TC-324. Create or edit facility and court details, operating hours and prices using separate variants. Verify persistence, the player view after reload and FR-29 for changes to hours. | Planned | Planned | Planned | Planned |
| AC-35 | TC-313. Probe confirmation for the expired owned hold via the test interface while observing disabled confirmation and the expiry notice in the target browser. No booking appears and availability refreshes after release. | Planned | Planned | Planned | Planned |
| AC-36 | TC-327. With an active hold owned by P1, P2's confirmation request for that hold is denied. P1's hold is unchanged and P2 remains unconfirmed in the target browser. | Planned | Planned | Planned | Planned |
| AC-37 | TC-311. Repeat with a competing hold and an owner schedule change. For each, no part of the selection is held, the conflict is shown and the grid refreshes for reselection. | Planned | Planned | Planned | Planned |
| AC-38 | TC-301. Before confirming, verify the hold screen shows the facility, both courts, selected times and remaining hold time. | Planned | Planned | Planned | Planned |
| AC-39 | TC-313. Observe at one minute remaining. The original expiry stays fixed. At expiry the system rejects confirmation immediately and releases within five seconds. | Planned | Planned | Planned | Planned |

### 2.1 Supporting procedures and edge-case fixtures

- **TC-311 and TC-312:** For a stale selection, stage the competing hold or owner change only after P1 has selected the three slots. Use a fresh fixture for each variant. For same-slot contention, use distinct signed-in sessions and synchronize both requests at Proceed. Reuse Booking TC-118 for the NFR-02 repeated contention and invariant procedure.
- **TC-313 and TC-314:** In fixed-expiry timing runs, keep heartbeats active up to expiry and choose slots that still satisfy the player lead-time rule at reselection. Use the database expiry and release timestamps and record a sample as failed if the release exceeds five seconds or remains incomplete at that threshold. Use a separate seeded or controlled boundary run for the rejected confirmation probe so a fast worker does not hide the exact expiry behavior. For TC-314, use the approved isolated failure mechanism from Booking TC-139 and verify the error before allowing the fixture to recover.
- **TC-315–TC-318:** Reset between explicit release variants. For reload, compare the countdown against the same expiry and fresh server time after recovery. The final display tolerance follows the reviewed Test Plan. For lost presence, exercise closure and disconnection separately from the controlled fixed-expiry fallback. For the player cutoff, seed an independently free 18:00 slot for each server time variant and avoid adjusting only the client clock.
- **TC-319–TC-321:** For the positive counter case start at 17:30 with a free 18:00 slot. Repeat blocked, held and booked variants with their own fixture. For cancellation, use independent confirmed bookings for each time. Keep the multi-court full-cancellation case within the valid time window.
- **TC-322–TC-324:** For AC-29, use a change that is otherwise valid. Example: the impacted C1 block starts at least 24 hours ahead, but the same booking starts earlier on C2, under 24 hours. Reuse Owner TC-228 and cover the operating-hours and deletion variants with independent fixtures. Isolate the AC-31 block-start check using an aligned range and no impacted bookings. For AC-30, reuse the release-and-retry and confirmation-and-revalidate procedures from Owner TC-223/224/277. For AC-34, verify the player sees saved changes on a fresh load. Stage an affected booking for the operating-hours variant so FR-29 is exercised as well.
- **TC-325:** Pair the browser observation with inspection of the notification functions and test-environment delivery evidence. Check that the owner cancellation produces the expected in-app notification and no email, SMS or phone notification is sent.
- **TC-326:** Use the [usability procedure](../test-design/system-acceptance.md#5-first-time-player-usability-nfr-07), a fresh scenario for each participant and a booked confirmation that is visible before stopping the stopwatch. Use synthetic accounts and at least three first-time participants from outside the team.
- **TC-327:** Create a valid hold as P1 in an isolated fixture and verify it is still active. In P2's session, verify the hold does not surface as P2's own. Use the existing confirmation operation with P2's test identity to check the server-side ownership denial. Verify no booking is written and check the application state in both sessions.

Where a referenced module case is still in review, use these system steps as the acceptance design and reconcile with the reviewed version before execution. For Account and Discovery, confirm the supporting TC IDs with #46 when available.

## 3. Detailed test case specifications

### TC-301 — Verify guest discovery leads to one confirmed multi-court booking after login and reselection

| Field | Value |
| --- | --- |
| Requirements / use cases | UC-02–UC-06, FR-04–FR-12, FR-23, FR-24, FR-31, BR-03, BR-04, AC-01–AC-03, AC-12, AC-13, AC-15, AC-16, AC-19, AC-38 |
| Technique | End-to-end journey, acceptance, state observation |
| Priority | High |
| Preconditions | Test database is reset. G starts on Home with no authenticated session. P1 and P2 are existing player accounts with no active hold. Keep a separate P2 session available. F1, C1 and C2 use the shared fixture. All selected slots are free, and the available playing date is D+2. |
| Test data | Server time starts at D 10:00 local. F1 supports badminton in Thủ Đức and has parking. Select C1 at 18:00 and 18:30, and C2 at 19:00, 19:30 and 20:00 on D+2. P1 authenticates using the synthetic fixture account. |

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | As G, search for badminton in Thủ Đức, filter for parking and open F1's detail and schedule for D+2. | F1 is visible without login. The details and grid show both courts, applicable prices and the selected date's slot states. |
| 2 | Select the five slots without proceeding. In P2's session reload the same date and inspect the slots. | G can select the consecutive slots. P2 sees all five slots as Available and can select them without proceeding. There is no hold. |
| 3 | As G, choose Proceed to booking. Verify the login prompt and then sign in as P1. | No hold is created. Successful sign-in returns P1 to Home. The old selection is not restored as an active hold and P1 must select again. |
| 4 | As P1, find F1 again, select the same five slots and choose Proceed to booking. | The app creates one hold for the complete selection. UI-07 shows F1, both courts, the selected time ranges and a countdown with a fixed expiry up to five minutes. The shared fixture total is VND 520,000. |
| 5 | Before P1 confirms, reload the same date as P2 and try to select an affected slot. | All five slots appear Held and P2 cannot select them. P2 does not obtain a hold. |
| 6 | As P1, confirm before expiry. Check UI-08 and My bookings, then reload the date as P2. | Revalidation allows one confirmed booking without owner approval. It includes C1 18:00–19:00 and C2 19:00–20:30. P2 sees all five slots as Booked. |

**Postconditions.** One confirmed P1 booking owns the five slots. There is no active hold for that selection and no P2 booking. Save planned evidence for the linked ACs in PA5, then reset the fixture before the next run.

### TC-302 — Verify an owner block cancels the affected booking and updates the player schedule and notice

| Field | Value |
| --- | --- |
| Requirements / use cases | UC-04, UC-07, UC-11, FR-08, FR-16, FR-20, FR-22, FR-29, FR-30, BR-11, BR-16, NFR-08, NFR-09, AC-28, AC-32 |
| Technique | End-to-end journey, acceptance, state observation |
| Priority | High |
| Preconditions | O1 owns F1. P1 and P2 have separate player sessions. F1 has C1/C2 and there are no affected active holds. P1 has confirmed booking B1 across both courts. Seed an unrelated confirmed P2 booking B2 on C2, outside B1. |
| Test data | Server time is D 10:00 local. On D+2, B1 covers C1 18:00–19:00 and C2 19:00–20:30. B2 covers C2 17:00–17:30. O1 proposes a block of C1 18:30–19:00 with a maintenance reason. The block and earliest start of B1 are more than 24 hours away. |

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | As O1, open UI-14, choose the block and preview the change. Check the booking and schedule before confirming. | The warning lists B1 and the intersecting C1 18:30–19:00 slot. B2 is absent from the affected list. Preview has made no change to bookings or the schedule. |
| 2 | As O1, explicitly confirm the unchanged preview. | The system applies the block after revalidation and cancels the entire B1 booking across both courts. B2 remains confirmed. |
| 3 | As P2, reload F1 availability for D+2. | C1 18:30–19:00 is Unavailable. C1 18:00–18:30 and the former B1 slots on C2 are Available. C2 17:00–17:30 remains Booked under B2. |
| 4 | As P1, open My bookings and UI-11. Corroborate notification channel evidence through TC-325. | B1 shows Cancelled by owner. The in-app notice identifies B1, the blocked-period reason and only the affected C1 18:30–19:00 slot. The channel check confirms no email or phone notification is sent. |

**Postconditions.** B1 remains cancelled in full, B2 remains confirmed, and the new block occupies only the proposed range. P1 has one in-app notice for B1. Save planned evidence for the linked ACs in PA5, then reset the fixture before the next run.
