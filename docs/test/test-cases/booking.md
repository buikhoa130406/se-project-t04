# Test Cases — Booking & Hold (PA4 · 4.1.2 · TC-101–TC-172)

| Item | Content |
| --- | --- |
| Scope | UC-05 (hold), UC-06 (confirm), UC-07 (view bookings), UC-08 (cancel); NFR-02, NFR-03 |
| Assignee / reviewer | Nguyễn Minh Trí (@nmt1206) / @Lysivi2005 and @buikhoa130406 |
| Version | v1.2 — v1.1 (revised after the review of PR #55) plus minor changes after the design approval: stop rule of TC-137, detailed specification of TC-172 |
| Related design | `docs/test/test-design/booking.md` (EP/BVA §3.1, decision tables §3.2, state transitions §3.3, atomicity/concurrency §3.4) |
| Conventions | `docs/test/test-plan.md` section 2.5. Naming: Action + Function + Condition. *Priority*: Critical / High / Medium / Low (test priority, not the PA2 requirement priority). *Automated?* is the planned PA5 approach: API = API-level automated test, E2E = browser end-to-end, Manual = inspection. Actual results only in PA5 |
| Data | F1, C1, C2, P1, P2, D, K1… as in `test-design/booking.md` section 2.1 (synthetic data) |

Technique abbreviations: EP = equivalence partitioning, BVA = boundary value analysis, DT = decision table, State = state transition.

---

## 1. Test case list

### 1.1 UC-05 — Select courts and hold (TC-101–TC-124, TC-171, TC-172)

| ID | Title | Req. / UC | Technique | Priority | Automated? |
| --- | --- | --- | --- | --- | --- |
| TC-101 | Verify Proceed to booking holds one slot on one court | FR-09, FR-10, BR-04, AC-15 / UC-05 | EP, BVA | High | API |
| **TC-102** | Verify Proceed to booking holds a multi-court selection with different start times and slot counts | FR-09, FR-10, BR-03, AC-13, AC-15 / UC-05 | EP, BVA, DT | Critical | E2E |
| TC-103 | Verify slot selection alone creates no hold and leaves slots selectable by others | FR-09, BR-02, BR-04, AC-12 / UC-05 | State | High | E2E |
| TC-104 | Verify held, booked or blocked slots cannot be selected | FR-08, BR-02, AC-16 / UC-05 (E3) | EP, State | High | E2E |
| TC-105 | Verify Proceed to booking rejects non-consecutive slots on one court | FR-09, FR-13, BR-03 / UC-05 | EP, BVA | High | API |
| TC-106 | Verify Proceed to booking rejects a selection spanning two facilities | FR-09, BR-03, AC-14 / UC-05 | EP | High | API |
| TC-107 | Verify Proceed to booking rejects a start time not aligned to 30 minutes | FR-09, DB-CON-05 / UC-05 | EP, BVA | Medium | API |
| TC-108 | Verify Proceed to booking rejects an empty selection | FR-09 / UC-05 | BVA | Medium | API |
| TC-109 | Verify Proceed to booking rejects a slot outside opening hours or on an inactive court | FR-32, DB-BV-09 / UC-05 | EP | High | API |
| TC-110 | Verify player Proceed to booking is accepted exactly 60 minutes before start | FR-27, BR-08, AC-24 / UC-05 | BVA | High | API |
| TC-111 | Verify player Proceed to booking is rejected 59 minutes 59 seconds before start | FR-27, BR-08, AC-24 / UC-05 | BVA | High | API |
| TC-112 | Verify Proceed to booking rejects a slot starting in the past | FR-27 / UC-05 | EP | Medium | API |
| TC-113 | Verify returning to selection applies the current time cutoff | FR-27 / UC-05, UC-06 | BVA | Medium | E2E |
| TC-114 | Verify guest Proceed to booking requires login and creates no hold | FR-01, FR-23, BR-14, AC-02 / UC-02, UC-05 | DT | High | E2E |
| **TC-115** | Verify Proceed to booking rejects all slots when one slot is held by another user | FR-13, FR-32, BR-05, AC-17, AC-37 / UC-05 | DT | Critical | E2E |
| TC-116 | Verify Proceed to booking rejects all courts when one court's slot conflicts in a multi-court selection | FR-13, BR-05, ADR-002 / UC-05 | DT | Critical | API |
| TC-117 | Verify Proceed to booking rejects a selection when the owner blocks a selected slot after selection | FR-32, BR-05, AC-37 / UC-05 | DT | High | API |
| **TC-118** | Verify concurrent Proceed to booking on one slot yields exactly one hold and at most one confirmed booking in 10 runs | FR-13, NFR-02, AC-18 / UC-05, UC-06 | Concurrency | Critical | API |
| TC-119 | Verify concurrent Proceed to booking on overlapping multi-court selections leaves no partial hold | NFR-02, DB-ATOM-03 / UC-05 | Concurrency | Critical | API |
| TC-120 | Verify a second Proceed to booking is rejected while the caller's own hold is active | DB-CON-02 / UC-05 | EP, State | Medium | API |
| TC-121 | Verify replay of Proceed to booking with the same Idempotency-Key and payload returns the original result without a second hold | FR-10, API-01 / UC-05 | EP, DT | High | API |
| TC-122 | Verify Proceed to booking with a reused Idempotency-Key and a different payload is rejected after the first request completed | API-01 / UC-05 | EP, DT | Medium | API |
| TC-123 | Verify a player hold and an owner direct hold on one slot yield exactly one hold | NFR-02, FR-21, BR-13, AC-33 / UC-05, UC-13 | Concurrency | Critical | API |
| TC-124 | Verify hold expiry follows server time despite client clock skew | FR-14, API-01 / UC-05, UC-06 | EP | Medium | E2E |
| TC-171 | Verify Proceed to booking rejects a selection when the owner changes opening hours or deactivates the court after selection | FR-32, DB-BV-09, AC-37 / UC-05 | DT | High | API |
| **TC-172** | Verify requests with the same Idempotency-Key sent while the first is still running report IDEMPOTENCY_IN_FLIGHT whatever the payload and execute once | API-01 / UC-05 | Concurrency, DT | Medium | API |

### 1.2 UC-06 — Confirm booking (TC-125–TC-148, TC-170)

| ID | Title | Req. / UC | Technique | Priority | Automated? |
| --- | --- | --- | --- | --- | --- |
| TC-125 | Verify Confirm booking succeeds for an own active hold and converts it atomically | FR-11, FR-12, FR-15, BR-06, BR-15, AC-19 / UC-06 | DT, State | Critical | API |
| TC-126 | Verify Confirm booking is accepted at 4 minutes 59.999 seconds after hold creation | FR-11, BR-01, NFR-03, DB-BV-02 / UC-06 | BVA | Critical | API |
| **TC-127** | Verify Confirm booking is rejected at 5 minutes 0.000 seconds with HOLD_EXPIRED | FR-14, BR-01, BR-07, NFR-03, AC-20, AC-35 / UC-06 | BVA, State | Critical | API, E2E |
| TC-128 | Verify Confirm booking rejects the hold of another user | FR-11, NFR-04, AC-36 / UC-06 | DT | High | API |
| TC-129 | Verify Confirm booking rejects an unknown hold identifier | FR-11 / UC-06 (E3) | EP | Medium | API |
| TC-130 | Verify Confirm booking rejects a released or already confirmed hold | FR-11, FR-14, AC-35 / UC-06 | State | High | API |
| TC-131 | Verify replay of Confirm booking with the same Idempotency-Key and payload returns the original result without a second booking | FR-12, API-01 / UC-06 | EP, DT | High | API |
| TC-132 | Verify concurrent Confirm from two sessions creates one booking | NFR-02, DB-ATOM-04 / UC-06 | Concurrency | High | API |
| TC-133 | Verify concurrent Confirm and ReleaseJob at expiry yield one consistent outcome | NFR-02, NFR-03, DB-ATOM-04 / UC-06 | Concurrency, State | Critical | API |
| TC-134 | Verify Confirm booking rejects a hold whose held ranges are no longer valid | FR-11, DB-ATOM-04 / UC-06 | DT | Medium | API |
| TC-135 | Verify the confirmation screen shows facility, courts, times and remaining time | FR-31, AC-38 / UC-06 | EP | Medium | E2E |
| TC-136 | Verify a hold is not extended and expires at five minutes | FR-31, BR-01, AC-39 / UC-06 | State, BVA | High | API |
| **TC-137** | Verify expiry disables Confirm, releases within 5 seconds and allows reselection | FR-14, BR-07, NFR-03, AC-20 / UC-06 | BVA, State | Critical | API, E2E |
| TC-138 | Verify release latency at the 4.9, 5.0 and 5.1 seconds boundary | NFR-03, DB-BV-03 / UC-06 | BVA | High | API |
| TC-139 | Verify a release failure shows an error and keeps the hold screen visible | FR-14, NFR-03, AC-20 / UC-06 | State | Medium | API |
| TC-140 | Verify reload restores the same hold with its fixed expiry and the correct remaining time | FR-25, NFR-03, AC-22 / UC-06 | State, BVA | High | API, E2E |
| TC-141 | Verify reload after expiry shows the expiry and does not restart the timer | FR-25, FR-14 / UC-06 | State | High | E2E |
| TC-142 | Verify Cancel or Back releases the hold and returns to selection only after the release completes | FR-14, BR-07, AC-21 / UC-06 | State | High | E2E |
| TC-143 | Verify changing the selection releases the previous hold | FR-14, AC-21 / UC-06 | State | Medium | E2E |
| TC-144 | Verify a missing heartbeat beyond 30 seconds lets ReleaseJob attempt an early release | FR-26, BR-07, AC-23 / UC-06 | State, BVA | Medium | API |
| TC-145 | Verify a heartbeat gap shorter than 30 seconds keeps the hold | FR-26 / UC-06 | BVA | Medium | API |
| TC-146 | Verify a hold without early detection rejects Confirm at expiry and is released within 5 seconds | FR-26, FR-14, AC-23 / UC-06 | State | Medium | API |
| TC-147 | Verify a server restart keeps the original expiry and releases within 5 seconds after it | FR-26, FR-14, AC-23, DB-REL / UC-06 | State | High | API |
| TC-148 | Verify confirmed booking slots remain booked after the hold period | FR-12, NFR-03 / UC-06 | State | High | API |
| TC-170 | Verify Confirm booking converts a multi-court hold into one booking with all courts and slots | FR-11, FR-12, BR-03, BR-06, AC-13 / UC-06 | State, EP | Critical | API |

### 1.3 UC-07 — View bookings (TC-149–TC-156)

| ID | Title | Req. / UC | Technique | Priority | Automated? |
| --- | --- | --- | --- | --- | --- |
| TC-149 | Verify a player views only own bookings | FR-02, FR-16, AC-05 / UC-07 | EP | High | E2E |
| TC-150 | Verify the booking list shows confirmed, cancelled and derived Completed statuses | FR-15, FR-16 / UC-07, STM-03 | State, EP | High | E2E |
| TC-151 | Verify the booking detail shows facility, courts, times and the price snapshot stored at hold creation | FR-15, FR-16, DB-HIS, NE-4 / UC-07 | EP | High | E2E |
| TC-152 | Verify the booking detail keeps the price snapshot after a later owner price change | FR-15, FR-16, DB-HIS, NE-4; FR-19 (display effect only; the price update and the totals of held/confirmed bookings are Owner TC-215) / UC-07 | State | High | E2E |
| TC-153 | Verify a player cannot open another player's booking | FR-02, NFR-04 / UC-07 | DT | High | API |
| TC-154 | Verify a guest cannot access the booking list | FR-01 / UC-07 | EP | Medium | API |
| TC-155 | Verify empty booking and notification lists show an empty state | UC-07 (E1) | EP | Low | E2E |
| TC-156 | Verify the booking history shows the owner-cancelled status and reason | FR-15, FR-16, FR-30 (history part), AC-32 (partly) / UC-07, STM-03 | State, EP | High | E2E |

Boundary with Owner: TC-152 and TC-156 check only the **player's booking history**. Their data is set up through the fixture (a newer price; a cancelled-by-owner status) and does not repeat the owner action. The price update and the totals of holds and bookings belong to Owner TC-215; the notification box belongs to Owner TC-275 and TC-276.

### 1.4 UC-08 — Cancel booking (TC-157–TC-169)

| ID | Title | Req. / UC | Technique | Priority | Automated? |
| --- | --- | --- | --- | --- | --- |
| TC-157 | Verify cancel is accepted exactly 3 hours before the earliest start | FR-28, BR-09, AC-26 / UC-08 | BVA | Critical | API |
| **TC-158** | Verify cancel is rejected 2 hours 59 minutes 59 seconds before the earliest start | FR-28, BR-09, AC-26 / UC-08 | BVA, DT | Critical | API |
| TC-159 | Verify cancel uses the earliest start across courts with different start times | FR-28, DB-ATOM-05 / UC-08 | BVA | High | API |
| TC-160 | Verify cancelling a multi-court booking releases all slots atomically | FR-28, BR-09, DB-ATOM-05 / UC-08 | DT, State | Critical | API |
| TC-161 | Verify cancelling a single court of a booking is not allowed | FR-28, BR-09, AC-27 / UC-08 | EP | High | API |
| TC-162 | Verify cancel is rejected for another player's booking | FR-02, NFR-04 / UC-08 | DT | High | API |
| TC-163 | Verify cancel is rejected for an already cancelled booking | FR-28 / UC-08, STM-03 | State | High | API |
| TC-164 | Verify cancel is rejected for a booking already used or completed | FR-28 / UC-08, STM-03 | State | Medium | API |
| TC-165 | Verify cancelled slots become available and selectable immediately | FR-22, FR-28 / UC-08 | State | High | E2E |
| TC-166 | Verify concurrent cancel requests yield exactly one cancellation | FR-28, DB-ATOM-05 / UC-08 | Concurrency | High | API |
| TC-167 | Verify a player cancel and an owner cancel race yields one consistent outcome | FR-28, DB-ATOM-05, DB-ATOM-06 / UC-08, UC-11, UC-12 | Concurrency | Medium | API |
| TC-168 | Verify changing a booking requires cancelling and creating a new booking | FR-28 / UC-08 (A1) | State | Medium | E2E |
| TC-169 | Verify cancel is rejected for an unknown booking | FR-28 / UC-08 | EP, DT | Medium | API |

### 1.5 Summary

| Group | TCs | Critical | High | Medium | Low |
| --- | --- | --- | --- | --- | --- |
| UC-05 (101–124, 171, 172) | 26 | 6 | 12 | 8 | 0 |
| UC-06 (125–148, 170) | 25 | 6 | 11 | 8 | 0 |
| UC-07 (149–156) | 8 | 0 | 6 | 1 | 1 |
| UC-08 (157–169) | 13 | 3 | 6 | 4 | 0 |
| **Total** | **72** | **15** | **35** | **21** | **1** |

Bold TCs (TC-102, 115, 118, 127, 137, 158, 172) have detailed specifications in section 2. The additions to v1.0 each answer a review point: TC-170 (AC-13 needs a confirmation case), TC-171 (owner change by opening hours or inactive court gives a different code from a block), TC-172 (the in-progress branch of API-01).

---

## 2. Detailed specifications of the priority cases

### TC-102 — Verify Proceed to booking holds a multi-court selection with different start times and slot counts

| Field | Content |
| --- | --- |
| Req. / UC | FR-09, FR-10, BR-03, BR-04, AC-13 (hold part), AC-15 / UC-05 |
| Technique / Priority / Automated? | EP, BVA, DT (DT-01 R6) / Critical / E2E |
| Preconditions | P1 is logged in and has no ACTIVE hold. `serverNow` = D 15:00 (at least 60 minutes before 18:00). F1 is open 06:00–22:00; C1 and C2 are free on D. Prices: C1 VND 100,000 before 18:30 and VND 120,000 from 18:30; C2 VND 100,000 |
| Test data | Facility = F1. Selection: C1 [18:00, 18:30]; C2 [19:00, 19:30, 20:00] (local time; UTC `11:00Z, 11:30Z` and `12:00Z, 12:30Z, 13:00Z`). Idempotency-Key = K1 |
| Test steps | 1. P1 opens UI-06 for D at F1 and selects the five slots. 2. Before continuing, count the new `hold` and `schedule_entry` rows; P2 logs in and opens UI-06. 3. P1 presses "Proceed to booking" (`POST /api/v1/holds`, K1). 4. Check the response, UI-07 and the database. 5. P2 reloads UI-06. |
| Expected result | Step 2: no hold exists; P2 sees the five slots AVAILABLE (BR-04). Steps 3–4: 201 Created; hold `status = ACTIVE`, `source = APP`; `expiresAt = createdAt + 5 min`. One facility, two courts. Total VND 520,000 (C1: 100,000 + 120,000; C2: 3 × 100,000). C1 is split into two equal-price ranges at 18:30 and C2 forms one range 19:00–20:30; each `schedule_entry` stores the `unit_price` snapshot taken at hold creation (PA3 §5 "Price example", NE-4). Three active HOLD rows. UI-07 shows the facility, courts, time ranges, total and a countdown of about 05:00; no payment step (BR-15). Step 5: P2 sees the five slots HELD and cannot select them. No `booking` row exists |
| Postconditions | Five slots are HELD until confirmation or expiry; P1 has exactly one ACTIVE hold. AC-13 is completed by TC-170 (the confirmation of this multi-court hold into one booking) |
| Actual result | Filled in PA5 |

### TC-115 — Verify Proceed to booking rejects all slots when one slot is held by another user

| Field | Content |
| --- | --- |
| Req. / UC | FR-13, FR-32, BR-05, AC-17, AC-37 / UC-05 |
| Technique / Priority / Automated? | DT (DT-01 R5), atomicity (AT-01) / Critical / E2E |
| Preconditions | P2 has an ACTIVE hold on C1 18:30–19:00 on D. P1 opened UI-06 **earlier**, so P1's grid still shows 18:30 as free. `serverNow` = D 15:00. P1 has no hold |
| Test data | Facility = F1. P1 selects C1 [18:00, 18:30, 19:00]; K1 |
| Test steps | 1. Record the active `hold` and `schedule_entry` rows (only P2's). 2. P1 presses "Proceed to booking" (`POST /holds`, K1). 3. Check the response, UI-06 and the database. 4. Check P2's hold |
| Expected result | 409 `SLOT_CONFLICT` with `conflictedSlots` containing C1 18:30. P1 has no hold; the active `schedule_entry` rows are still only P2's row (18:00 and 19:00 are **not** held). The UI reports that 18:30 was taken, clears the selection and refreshes the grid (18:30 HELD; 18:00 and 19:00 AVAILABLE). P2's hold stays ACTIVE with the same `expiresAt` |
| Postconditions | Business data unchanged; an idempotency record of the rejected request may exist |
| Actual result | Filled in PA5 |

### TC-118 — Verify concurrent Proceed to booking on one slot yields exactly one hold and at most one confirmed booking in 10 runs

| Field | Content |
| --- | --- |
| Req. / UC | FR-13, NFR-02, AC-18 / UC-05, UC-06 |
| Technique / Priority / Automated? | Concurrency (CC-01), DT-01 R7–R8 / Critical / API (Jest + Supertest, real PostgreSQL) |
| Preconditions | P1 and P2 hold valid tokens and have no ACTIVE hold. C1 19:00–19:30 on D is free. `serverNow` = D 15:00. Integration environment with `btree_gist` |
| Test data | Facility = F1; both players select C1 [19:00]; each request uses its own key (K1 for P1, K2 for P2) and the winner uses K3 to confirm; 10 runs, fixture reset before each run |
| Test steps | For run 1…10: 1. Reset the data. 2. Release a synchronization barrier and send `POST /holds` for P1 and P2 together (`Promise.all`). 3. Record both HTTP codes and bodies and identify the winner. 4. The winner confirms the hold (`POST /holds/:holdId/confirm`, K3). 5. Query: every active `schedule_entry` range of C1 that overlaps 19:00–19:30 (not only rows with the exact same range), ACTIVE holds, CONFIRMED bookings, BOOKING rows; run the overlap invariant query of design 3.4.3 (expected 0 rows). After run 10, aggregate the results |
| Expected result | Every run: exactly one 201 and one 409 `SLOT_CONFLICT`; no 5xx (23P01 and 40P01 are mapped to 409). After step 3: exactly one active HOLD range overlapping C1 19:00–19:30 and one ACTIVE hold. After step 4: exactly one CONFIRMED booking and one BOOKING row for the slot; the losing player has no hold and no booking. The invariant "no two overlapping active ranges on C1 and at most one CONFIRMED booking per slot" holds in all 10 runs |
| Postconditions | Only the winner's data remains in each run; the fixture is reset. NFR-02 is concluded only together with TC-119, TC-123, TC-125/TC-170, TC-132 and TC-133 (design 3.4.3) and only after PA5 execution |
| Actual result | Filled in PA5 (runs passed out of 10; log of every failed run) |

### TC-127 — Verify Confirm booking is rejected at 5 minutes 0.000 seconds with HOLD_EXPIRED

| Field | Content |
| --- | --- |
| Req. / UC | FR-14, BR-01, BR-07, NFR-03, AC-20, AC-35 / UC-06 |
| Technique / Priority / Automated? | BVA (BVA-06), State (STM-01 X1), DT-02 R4 / Critical / API, E2E |
| Preconditions | P1 has an ACTIVE hold H on C1 [18:00, 18:30] on D; `expiresAt = createdAt + 5 min` (DB-CON-04). ReleaseJob is **paused** to show that the rejection is caused by time and not by an already released hold |
| Test data | Part A (unit): `createdAt = T0`, injected `now` = T0 + 5:00.000 and T0 + 5:00.001. Part B (API integration): a hold whose back-dated `created_at` makes `expires_at = clock_timestamp() − 1 s`; Idempotency-Key = K3. Part C (UI): a hold in UI-07 at the moment the countdown reaches 00:00 |
| Test steps | A. Call `confirmHold(H, now)` with each injected time. B. Call `POST /holds/H/confirm` (K3) for the hold that is 1 s past `expires_at`; then query the database. C. Observe UI-07 when the countdown reaches 00:00 (observation only; no click is attempted on a disabled control) |
| Expected result | A and B: 409 `HOLD_EXPIRED`; no `booking` row; the hold is not CONFIRMED (ACTIVE or EXPIRED); `schedule_entry` rows are not converted to BOOKING. C: the Confirm control is disabled from expiry and an expiry notice is shown (UI-07). Control case TC-126: at T0 + 4:59.999 the confirmation succeeds (201) |
| Postconditions | No booking; the slots are released by ReleaseJob once it runs again (see TC-137) |
| Actual result | Filled in PA5 |

### TC-137 — Verify expiry disables Confirm, releases within 5 seconds and allows reselection

| Field | Content |
| --- | --- |
| Req. / UC | FR-14, BR-07, NFR-03, AC-20 / UC-06 |
| Technique / Priority / Automated? | BVA (BVA-07), State (STM-01 T2–T3), DT-04 R1 / Critical / API, E2E |
| Preconditions | Real demo environment (no fake clock for this measurement). P1 has an ACTIVE hold H on C1 [18:00, 18:30] on D and UI-07 is open; P2 has UI-06 open for the same date. ReleaseJob is running (interval ≤ 1 s, PA3) |
| Test data | Facility = F1; 10 independent samples, each with its own hold (in parallel with 10 test accounts, or sequentially because `DB-CON-02` allows one ACTIVE hold per user); slots whose start is at least 90 minutes after the hold is created, so that the 60-minute lead time still holds when they are selected again after the release; measure with `expires_at` and `released_at`; Idempotency-Key = K4 for the reselection |
| Test steps | For each sample: 0. From creation until `expiresAt`, keep sending `POST /holds/:holdId/heartbeat` every 10 s (UI-07 does this itself) so that no early release is triggered. 1. Wait until `serverNow ≥ expiresAt`. 2. Call `POST /holds/H/confirm`; watch UI-07 (Confirm control, expiry notice). 3. Poll the hold by ID every 100 ms. Stop at the first of two events. (a) `status = RELEASED`: record `released_at − expires_at` and note whether the intermediate EXPIRED/Releasing state is observed (it may be too short to observe if the release is fast). (b) A poll where `serverNow − expiresAt > 5.0 s` and the hold is not RELEASED: **stop at once and do not keep waiting**; record the sample as **failed** with the hold ID, `expiresAt`, `serverNow`, the elapsed time and the observed state (EXPIRED/Releasing or EXPIRED/ReleaseFailed), and skip steps 4–5 for this sample. 4. P2 reloads UI-06. 5. P1 returns to selection and selects the same slots again (`POST /holds`, K4). After 10 samples compute max and P95 (a failed sample enters with its elapsed time at the moment polling stopped and is also counted as failed) |
| Expected result | Step 2: Confirm is disabled from expiry and an expiry notice is shown; the API returns 409 `HOLD_EXPIRED`. Step 3: if the Releasing state is observed, UI-07 stays on the hold screen and the slots are not treated as free; when the hold becomes RELEASED/Released every HOLD row is inactive and `released_at − expires_at ≤ 5.0 s` in **all 10 samples** (NFR-03). A sample whose hold is not RELEASED/Released within 5.0 s after `expiresAt` (still EXPIRED/Releasing or EXPIRED/ReleaseFailed) is recorded as a **failed sample** at the first poll after the 5.0 s limit (polling stops at once and steps 4–5 are not run for that sample) and counted against NFR-03; the record holds the hold ID, `expiresAt`, `serverNow`, the elapsed time and the observed state. Step 4: P2 sees the slots AVAILABLE only after the release is complete. Step 5: UI-07 returns to UI-06 only after Released; the reselection succeeds (201) with a new hold, not the old one |
| Postconditions | The old hold is RELEASED; the new hold from step 5 is ACTIVE and must be cleaned up before the next sample. For a failed sample the unreleased hold is released by the fixture clean-up before the next sample |
| Actual result | Filled in PA5 (max, P95, samples above the limit with their failure records) |

### TC-158 — Verify cancel is rejected 2 hours 59 minutes 59 seconds before the earliest start

| Field | Content |
| --- | --- |
| Req. / UC | FR-28, BR-09, AC-26 / UC-08 |
| Technique / Priority / Automated? | BVA (BVA-08), DT (DT-03 R4) / Critical / API |
| Preconditions | P1 has a CONFIRMED booking BK on C1 [18:00, 18:30] on D (created by the fixture, bypassing the 60-minute rule). Controlled `serverNow` = D 15:00:01 (2 hours 59 minutes 59 seconds remaining) |
| Test data | Booking BK; variant B: `serverNow` = D 15:01:00 (AC-26). Control TC-157: `serverNow` = D 15:00:00.000 allows the cancellation |
| Test steps | 1. P1 opens the booking detail (UI-10). 2. Press "Cancel booking" and confirm. 3. Check the response, the UI and the database. 4. Repeat steps 1–3 for variant B |
| Expected result | 422 `CANCEL_DEADLINE_PASSED`; UI-10 shows the reason (less than 3 hours). `booking.status` remains `CONFIRMED` and `cancelled_at` is empty; the BOOKING `schedule_entry` rows stay `is_active = true`; no notification is created; the slots stay BOOKED for other users |
| Postconditions | Data unchanged |
| Actual result | Filled in PA5 |

### TC-172 — Verify requests with the same Idempotency-Key sent while the first is still running report IDEMPOTENCY_IN_FLIGHT whatever the payload and execute once

| Field | Content |
| --- | --- |
| Req. / UC | API-01 (idempotency gate), NFR-02 / UC-05 |
| Technique / Priority / Automated? | Concurrency, DT (DT-06 R1) / Medium / API |
| Preconditions | Integration environment with a **test-only hook** (enabled by a test flag, never in the demo build) that pauses request 1 **after** it has taken the transaction-scoped advisory lock and **before** the business action commits, and resumes it only on a signal from the test. The test has a second, read-only database connection. P1 is signed in. C1 [18:00, 18:30] and C2 [18:00, 18:30] on D are AVAILABLE, at least 90 minutes after the time of the test |
| Test data | Facility = F1; payload S = C1 [18:00, 18:30] on D; payload S′ = C2 [18:00, 18:30] on D (different request hash); Idempotency-Key = K5 (UUID v4 generated by the fixture), used by all three requests |
| Test steps | 1. Send request 1: `POST /holds` with S and K5. It stops at the hook. 2. Make sure that request 1 still holds the lock **before** sending request 2. Do not use a fixed sleep and do not send the requests "at the same time". Wait until both conditions are true: the hook reports that request 1 is paused, and the second connection reads in `pg_locks` a granted advisory lock held by the backend of request 1 (poll every 50 ms). If this is not true within 5 s, stop the test as a **set-up error**, not as a product failure. Do not wait for the IN_PROGRESS record: it may not be visible to another connection before the transaction commits. 3. Send request 2: `POST /holds` with S and K5. 4. Send request 3: `POST /holds` with S′ and K5. 5. Send the resume signal to the hook so that request 1 completes. 6. Read the holds of P1 and the idempotency record of (P1, `POST`, `/holds`, K5) |
| Expected result | Step 3: 409 `IDEMPOTENCY_IN_FLIGHT` returned immediately (the lock is tried without waiting, so the answer does not wait for request 1); request 2 creates no hold. Step 4: 409 `IDEMPOTENCY_IN_FLIGHT`, **not** 422 `IDEMPOTENCY_KEY_REUSED`, because the lock check comes before the hash comparison (DT-06 R1); request 3 creates no hold. Step 5: request 1 returns 201 with one hold H (ACTIVE, `expiresAt = createdAt + 5 min`, HOLD rows only for S). Step 6: exactly one hold exists for P1; C2 [18:00, 18:30] is still AVAILABLE (S′ was never executed); the idempotency record of K5 is COMPLETED with the request hash of S |
| Postconditions | Hold H is ACTIVE and is cleaned up by the fixture; the hook is disabled again |
| Fallback | If the hook is not available in PA5, the test acts as request 1: on a second connection it opens a transaction and takes the same advisory lock that the service takes for (P1, `POST`, `/holds`, K5), then sends requests 2 and 3 (same expected results for steps 3–4 and no hold created), and finally rolls the transaction back. The order stays deterministic, but request 1 itself is not executed, so the 201 of step 5 is not verified; record this limitation in PA5 |
| Actual result | Filled in PA5 |

---

## 3. Open points and self-check

### 3.1 Open points

| # | Open point | Related TC |
| --- | --- | --- |
| 1 | PA3 gives no error code for a second hold while one is ACTIVE (`DB-CON-02`); PA2 has no such rule. The constraint is tested as a design rule; no code is invented | TC-120 |
| 2 | PA3 gives no error code for confirming a hold that is not ACTIVE (released or already confirmed) | TC-130 |
| 3 | How to simulate a release failure in PA5 | TC-139 |
| 4 | The 2-second reload tolerance is a proposal not yet confirmed by the team | TC-140 |
| 5 | Completed is tested as the PA3 derived label, a design proposal and not a PA2 state | TC-150, TC-164 |
| 6 | For a booking already past its end API-01 returns 409 `BOOKING_INVALID_STATE`, while DB-ATOM-05 checks only CONFIRMED status and the 3-hour rule | TC-164 |

Details: `docs/test/test-design/booking.md` section 5.1.

### 3.2 Self-check

| Criterion | Status |
| --- | --- |
| UC-05–08 covered, with success, exception, boundary, atomicity, concurrency and hold cases | Done |
| 72 unique IDs (TC-101–172) named Action + Function + Condition; priority and automated columns aligned with the Test Plan and the Owner file | Done |
| Every feasible rule of DT-01–DT-06 has at least one TC (see `test-design/booking.md` 3.2) | Done |
| Seven detailed cases with preconditions, test data, steps, expected result and postconditions | Done |
| NFR-02 and NFR-03 stated as test targets, not executed | Done |
| No assumed results | Done |
