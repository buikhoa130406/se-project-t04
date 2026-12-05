# Test Design — Booking & Hold (PA4 · 4.1.2 · UC-05–UC-08)

| Item | Content |
| --- | --- |
| Scope | PA4 template sections 3 and 4: UC-05 (select courts and hold), UC-06 (confirm), UC-07 (view bookings), UC-08 (cancel); NFR-02, NFR-03 and the related FR/BR |
| Assignee / reviewer | Nguyễn Minh Trí (@nmt1206) / @Lysivi2005 (UI/API, states, feasibility) and @buikhoa130406 (PR review) |
| Version | v1.2 — v1.1 (revised after the review of PR #55) plus minor changes after the design approval: stop rule of the NFR-03 samples, how TC-172 keeps the first request running |
| TC IDs | TC-101–TC-172 (list and detailed cases in `docs/test/test-cases/booking.md`) |
| Sources | PA2 SRS: UC-05–08, FR, BR, NFR, AC. PA3: ASR-G1–G3, ADR-002, API-01, API-HOLD, API-BOOK, DB-ATOM-02–06, DB-REL, DB-BV, DB-HIS, NE-4, STM-01–03, UI-06/07/08/09/10 |
| Conventions | `docs/test/test-plan.md` section 2.5 (IDs, sample data, time zone, measurement) |
| Note | Test **design** only. NFR-02 and NFR-03 are test targets that have not been executed; actual results belong to PA5 |

---

## 1. Scope and related requirements

| Use case | Purpose | FR | BR | NFR | AC |
| --- | --- | --- | --- | --- | --- |
| UC-05 Select courts and hold | Select slots, press "Proceed to booking", hold the complete selection for up to 5 minutes | FR-01, FR-09, FR-10, FR-13, FR-23, FR-27, FR-32 | BR-02–BR-05, BR-08, BR-14 | NFR-02 | AC-02, 12–18, 24, 37 (AC-03: group #46) |
| UC-06 Confirm booking | Confirm before expiry; expiry, reload, closed tab, cancel, selection change | FR-11, FR-12, FR-14, FR-15, FR-25, FR-26, FR-31 | BR-01, BR-06, BR-07, BR-15 | NFR-02, NFR-03 | AC-13, 19–23, 35, 36, 38, 39 |
| UC-07 View bookings | List, detail, status and historical price of a booking; status and reason after an owner cancellation (the notification box belongs to Owner) | FR-02, FR-15, FR-16, FR-30 (history part) | BR-16 (Owner TC-275, 276) | NFR-04, NFR-09 (Owner TC-275, 276) | AC-05, AC-32 (partly) |
| UC-08 Cancel booking | Cancel a whole booking at least 3 hours before the earliest start | FR-02, FR-16, FR-28 | BR-09 | NFR-04 | AC-26, 27 |

**Intersections with other groups (checked only at the boundary):**

| Intersection | Owning group | Booking TC |
| --- | --- | --- |
| In-person (IN_PERSON) booking and the shared schedule | Owner TC-201–299 (#47) | TC-123 (contention between an APP hold and a direct hold) |
| Guest pressing "Proceed to booking" must log in, then return to Home and re-select (AC-02, AC-03) | Account/Discovery TC-001–099 (#46) | TC-114 checks login is required and no hold is created (AC-02). AC-03 (return to Home and re-select) is verified in #46 |
| Owner-cancellation notification box (content, in-app only) | Owner TC-275, TC-276 (#47) | Not repeated. TC-156 checks only status and reason in the booking history; TC-167 checks the cancel race |
| Owner price update, totals of existing holds/bookings unchanged | Owner TC-215 (#47) | Not repeated. TC-152 checks only the price snapshot displayed in the player's booking detail |

---

## 2. Data, time and shared conventions

### 2.1 Sample data (Test Plan 2.5.2)

| Symbol | Value |
| --- | --- |
| F1 | Facility #1 "CourtConnect Center" (badminton, Thủ Đức, open 06:00–22:00 `Asia/Ho_Chi_Minh`) of `owner1@test.courtconnect.local` |
| C1 | Court 1 of F1: VND 100,000/30 min before 18:30, VND 120,000/30 min from 18:30 |
| C2 | Court 2 of F1: VND 100,000/30 min |
| F2 | Facility #2 "Eastside Arena" of `owner2@test.courtconnect.local` |
| P1, P2 | `player1@test.courtconnect.local`, `player2@test.courtconnect.local` (role PLAYER) |
| G | Guest session |
| D | Simulated play date. "D 18:00" is 18:00 local time (UTC+7) = `D 11:00Z` |
| K1, K2… | `Idempotency-Key` values (UUID v4) generated in the fixture |

### 2.2 Creating exact time points

Clock resolution: PostgreSQL `timestamptz` has microsecond resolution, API timestamps are ISO-8601 with milliseconds, and unit tests use an injected clock in milliseconds. Boundaries are therefore stated to the millisecond; integration tests use a margin of ±1 s because the API call takes time.

| Need | Method | Reason |
| --- | --- | --- |
| 60-minute and 3-hour boundaries (from `serverNow`) | Injected clock (`now`) in the Service (unit) and a controllable clock at the API (integration) | Independent of wall-clock time; exact to the millisecond |
| Five-minute hold boundary | Unit: inject `now = createdAt + 5:00.000`. Integration: create a hold with a back-dated `created_at` (`expires_at = created_at + 5 min`, DB-CON-04) so that `expires_at` lies a known amount (±1 s) from `clock_timestamp()` | PA3 DB-ATOM-04 compares with the real database clock `clock_timestamp()`, not `now()` |
| Release ≤ 5.0 s (NFR-03) | **Real** measurement on the demo environment: 10 independent samples, each waiting for a real expiry, using `released_at − expires_at` from the database. `DB-CON-02` allows one ACTIVE hold per user: run the samples in parallel with 10 accounts or sequentially (about 50 minutes plus release time). The test keeps sending `POST /holds/:holdId/heartbeat` every 10 s until `expiresAt`, so that a missing heartbeat does not trigger an early release and spoil the measurement. Slots are chosen so that their start is at least 90 minutes after the hold is created, which keeps the 60-minute lead time valid when the same slots are selected again after the release. A sample counts as **failed** if the hold is not RELEASED/Released within 5.0 s after `expiresAt` | The measurement must reflect the real ReleaseJob; a fake clock cannot prove it, and the re-selection step must test the release, not the lead-time rule |
| Missing heartbeat | Stop sending `POST /holds/:holdId/heartbeat`; check the hold at about 29 s and 31 s | PA3 design parameters: 10 s / 30 s (see 3.5) |
| Booking close to play time | Insert a `CONFIRMED` booking through the fixture (bypassing the 60-minute rule) | The 60-minute rule applies only when a hold is created |

### 2.3 Expected-result conventions

| Item | Convention |
| --- | --- |
| Error codes | PA3 API-01: 422 `SELECTION_INVALID` (with `details.reason`: facility, sequence, hours, cutoff, inactive court), 409 `SLOT_CONFLICT` (with `conflictedSlots`), 409 `HOLD_EXPIRED`, 404 `HOLD_NOT_FOUND`, 403 `NOT_OWNER`, 503 `RELEASE_FAILED`, 404 `BOOKING_NOT_FOUND`, 422 `CANCEL_DEADLINE_PASSED`, 409 `BOOKING_INVALID_STATE`, 422 `IDEMPOTENCY_KEY_REUSED`, 409 `IDEMPOTENCY_IN_FLIGHT`. No code is invented: where PA3 gives none, the expected result is "rejected, no data change" and the point is listed in 5.1 |
| Database checks | Every TC states the `hold`, `booking` and `schedule_entry` state (`is_active`, `entry_type`) after the action; "unchanged" means no new business row and no status change |
| Idempotency record | `api_request_result` may record a business rejection without changing business data (PA3 API-01); it does not count as a business row |
| Actual result | Filled in PA5 only |

---

## 3. Test design

### 3.1 Equivalence partitioning (EP) and boundary value analysis (BVA)

#### 3.1.1 Equivalence partitions

| # | Input / condition | Valid partitions | Invalid partitions | Why EP is used | TC |
| --- | --- | --- | --- | --- | --- |
| EP-01 | Facilities in one selection | 1 facility | 2 or more facilities | Small domain but forbidden by BR-03 (AC-14) | 102, 106 |
| EP-02 | Courts in one selection | 1 court; several courts, each with its own start time and number of slots (BR-03, FR-09 allow this) | Inactive (soft-deleted) court | Multi-court selection is the main PA2 feature (AC-13) | 101, 102, 109, 170 |
| EP-03 | Consecutiveness per court | Consecutive 30-minute slots | A gap (18:00 and 19:00, 18:30 omitted) | Checked before price splitting (DB-ATOM-02) | 102, 105 |
| EP-04 | Slot start time | Exactly :00 or :30, inside opening hours | Odd minutes; outside opening hours; in the past | DB-CON-05, DB-BV-09 | 107, 109, 112, 171 |
| EP-05 | Slot state at selection | AVAILABLE | HELD, BOOKED, BLOCKED (unavailable) | BR-02, UC-05 E3 | 103, 104, 115 |
| EP-06 | Login when holding | Logged-in PLAYER | Guest | BR-14, FR-23 | 114 |
| EP-07 | Caller's current ACTIVE hold | No ACTIVE hold | One ACTIVE hold exists | DB-CON-02 (one ACTIVE hold per user) | 120 |
| EP-08 | `Idempotency-Key` | New key; same key + same payload (replay) | Same key + different payload; same key while in progress | PA3 API-01 | 121, 122, 131, 172 |
| EP-09 | Hold owner at confirmation | The user who created the hold | Another user; unknown hold | FR-11, NFR-04 | 128, 129 |
| EP-10 | Hold state at confirmation | ACTIVE before expiry | At/after expiry; released; already confirmed | STM-01 | 125, 127, 130 |
| EP-11 | Booking owner when viewing/cancelling | The booking's player | Another player; guest; unknown booking | FR-02, NFR-04 | 149, 153, 154, 162, 169 |
| EP-12 | Booking state at cancellation | CONFIRMED, not yet started | CANCELLED_BY_PLAYER, CANCELLED_BY_OWNER, already used/Completed | STM-03, 409 `BOOKING_INVALID_STATE` | 157, 163, 164 |
| EP-13 | Cancellation scope | Whole booking | A single court of a booking | FR-28, AC-27 | 160, 161 |
| EP-14 | Courts of one booking when computing the 3-hour limit | **All valid:** courts with the same start time; courts with different start times and slot counts. The limit is always computed from the earliest start across all courts (`earliestStartTime`) | A cancellation request made when that earliest start is less than 3 hours away | BR-03/FR-09 allow different start times and slot counts; different start times are therefore not an invalid partition | 157, 159, 160 |
| EP-15 | Price shown for a hold or booking after an owner price update | The `unit_price` snapshot copied to each `schedule_entry` at hold creation, using the price whose `effective_from ≤ slot start time`; hold and booking totals stay unchanged (PA3 API-FAC, DB-HIS, NE-4) | A price recalculated from the current `court_price` | Price history must not be rewritten | 151, 152 |
| EP-16 | Client clock when showing the countdown | Client clock correct | Client clock several minutes off | Expiry is defined by server `serverNow`/`expiresAt` (UI-07) | 124 |

#### 3.1.2 Boundary values

Boundary steps follow the baseline: PA2/PA3 give exact limits ("exactly 3 hours is allowed", "exactly 60 minutes", "confirmation valid only strictly before `expiresAt`").

| # | Quantity | Boundary | Values checked | Expected result | Reason | TC |
| --- | --- | --- | --- | --- | --- | --- |
| BVA-01 | Slots per court | 0 / 1 | 0 slots; 1 slot; 2 slots | 0: 422; 1, 2: 201 | Lower limit of a valid selection | 101, 102, 108 |
| BVA-02 | Gap between two slots | consecutive / 30 minutes apart | 18:00+18:30 (consecutive); 18:00+19:00 | Consecutive: valid; gap: 422 | Smallest gap | 102, 105 |
| BVA-03 | :00/:30 alignment | on the mark / off | 18:00, 18:30 valid; 18:15; 18:30:00.001 | Off the mark: 422 | DB-CON-05 checks seconds and fractions | 107 |
| BVA-04 | Player lead time (from `serverNow`) | 60 minutes | Exactly 60:00.000; 59:59.999; (AC-24: 17:00 and 17:01 for an 18:00 slot) | 60:00 accepted (201); below 60:00 rejected (422 reason cutoff) | AC-24, DB-BV-04: "≥ 60 minutes" | 110, 111 |
| BVA-05 | Past times | `now` | Slot starting before `now` | 422 | FR-27 | 112 |
| BVA-06 | Five-minute hold | `expiresAt` | `createdAt` + 4:59.999; + 5:00.000; + 5:00.001 | 4:59.999: 201 CONFIRMED; from 5:00.000: 409 `HOLD_EXPIRED` | DB-BV-02: valid only strictly before `expiresAt` | 126, 127 |
| BVA-07 | Release latency | 5.0 seconds | 4.9 s; 5.0 s; 5.1 s | ≤ 5.0 s: pass; 5.1 s: not pass (EXPIRED/ReleaseFailed) | NFR-03, DB-BV-03 | 137, 138 |
| BVA-08 | 3-hour cancellation | 3 hours | Exactly 3:00:00.000; 2:59:59.999 (AC-26: 15:00 and 15:01 for 18:00) | 3:00:00: 200; below: 422 `CANCEL_DEADLINE_PASSED` | AC-26, DB-BV-05 | 157, 158 |
| BVA-09 | Earliest start across courts | the earlier court | C1 from 18:00, C2 from 19:00; cancel at 15:00:01 | Rejected (limit uses 18:00) | FR-28 "earliest start" | 159 |
| BVA-10 | Missing-heartbeat threshold (design parameter) | 30 seconds | 29 s; 31 s | 29 s: hold kept; 31 s: early release may be attempted | PA3 API-HOLD (see 3.5); FR-26 is best effort | 144, 145 |
| BVA-11 | Remaining time after reload | server expiry | Hold with a fixed `expiresAt`; reload | Same hold, same `expiresAt`. Displayed remaining time equals `expiresAt − serverNow` obtained at recovery (so the reload duration is already included). The 2-second tolerance is pending team confirmation (5.1) | AC-22, FR-25; never compare with the number shown before the reload | 140 |
| BVA-12 | Price change at 18:30 on C1 | 18:30 | Slots 18:00 and 18:30 | Total VND 220,000 in two equal-price ranges | PA3 §5 "Price example" (price splitting of DB-ATOM-02; snapshot NE-4) | 102 |

### 3.2 Decision tables

Y = true, N = false, "—" = not applicable. Every feasible rule has at least one TC. Replay, key-mismatch and in-progress branches are handled in a separate gate (DT-06) and are **not** mixed into the business tables.

#### DT-06 Idempotency gate (hold creation and confirmation; cancel is outside the API-01 scope)

PA3 API-01: the key applies to hold creation, hold confirmation, both direct-hold steps and schedule-change apply. Replaying a completed request with the same hash returns the original status and body without repeating the transaction, even if the hold or booking has changed since. For a cached hold response, the client fetches the owned hold again and uses the fresh `serverNow` and current status while preserving the original `expiresAt`.

Order of checks (PA3 API-01): the server first tries to take a PostgreSQL transaction-scoped advisory lock for the whole request-key scope **without waiting**. If the lock cannot be taken, the answer is 409 `IDEMPOTENCY_IN_FLIGHT`, whatever the new payload is. Only with the lock held does it compare the stored request hash and then either reject a different hash, replay a completed result, or insert IN_PROGRESS and run the business action.

| Condition / action | R1 | R2 | R3 | R4 |
| --- | --- | --- | --- | --- |
| L Advisory lock for the key scope taken without waiting | N (the first request with this key is still running) | Y | Y | Y |
| K1 A stored record exists for (user, method, path, key) | — | N | Y | Y |
| K2 Stored request hash equals the new one | — | — | N | Y (record COMPLETED) |
| **Result** | 409 `IDEMPOTENCY_IN_FLIGHT` (even if the payload differs) | Insert IN_PROGRESS, continue to the business table (DT-01 or DT-02), record COMPLETED with the response | 422 `IDEMPOTENCY_KEY_REUSED` | Return the original status/body; the transaction is not repeated |
| **Data** | Unchanged; only one execution happens | Normal effect | Unchanged | No new hold/booking; the original `expiresAt` is preserved |
| **TC** | 172 | 101, 125 | 122 | 121 (hold), 131 (confirm) |

TC-122 uses a first request that has already **completed**, so the lock is free and the different hash is rejected with 422. TC-172 must make sure that the second request arrives while the first one still holds the lock, so it relies neither on sending the requests at the same time nor on a sleep. A test-only hook pauses request 1 after it has taken the advisory lock and before the business action commits. The test waits until the hook reports the pause and `pg_locks`, read from a second connection, shows the granted advisory lock. Only then it sends request 2 (same payload) and request 3 (different payload); both must return `IDEMPOTENCY_IN_FLIGHT`. Finally request 1 is resumed and returns 201 with one hold. If the hook is not available, the test takes the same advisory lock from a second connection instead (limitation: request 1 itself is not executed). Details in TC-172 (`test-cases/booking.md`).

#### DT-01 Proceed to booking / create hold (`POST /holds`, APP) — new key only

| Condition / action | R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1 Logged in | N | Y | Y | Y | Y | Y | Y | Y |
| C2 Selection valid (1 facility, ≥ 1 slot, :00/:30, consecutive per court, active courts, inside opening hours re-read after the lock) | — | N | Y | Y | Y | Y | Y | Y |
| C3 Lead time ≥ 60 minutes | — | — | N | Y | Y | Y | Y | Y |
| C4 Caller has no other ACTIVE hold | — | — | — | N | Y | Y | Y | Y |
| C5 Every slot free (no other hold, booking or block) | — | — | — | — | N | Y | Y | Y |
| C6 Competing request on the same slot (another APP hold or a direct hold) | — | — | — | — | — | None | Wins | Loses |
| **Result** | 401, go to login | 422 `SELECTION_INVALID` (`details.reason`) | 422 `SELECTION_INVALID` (reason cutoff) | Rejected; error code not given by PA3 (5.1) | 409 `SLOT_CONFLICT` with `conflictedSlots` | 201 | 201 | 409 `SLOT_CONFLICT` |
| **Data** | No hold | Unchanged | Unchanged | No second hold | Full rollback, no partial hold | Hold + `schedule_entry` HOLD rows with `unit_price` snapshot | Only the winner writes | Nothing written |
| **TC** | 114 | 105, 106, 107, 108, 109, 171 | 111, 112, 113 | 120 | 115, 116, 117 | 101, 102, 110, 124 | 118, 119, 123 | 118, 119, 123 |

Notes: R2 includes the case where the owner changes opening hours or deactivates the court after the player selected (TC-171, reason hours/inactive court). R5 includes the case where the owner blocks a selected slot after selection (TC-117; BLOCK rows are covered by the exclusion constraint, DB-CON-01). R7/R8: TC-118 and TC-119 are two players competing; TC-123 is a player competing with a direct hold. TC-103 (selecting only, no "Proceed to booking") is not a rule of DT-01; it is checked in STM-02 (X7).

#### DT-02 Confirm hold (`POST /holds/:holdId/confirm`) — new key only

| Condition / action | R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1 Hold exists | N | Y | Y | Y | Y | Y | Y | Y |
| C2 Hold belongs to the caller | — | N | Y | Y | Y | Y | Y | Y |
| C3 Hold state is ACTIVE | — | — | N | Y | Y | Y | Y | Y |
| C4 `clock_timestamp() < expires_at` | — | — | — | N | Y | Y | Y | Y |
| C5 Held ranges still valid (revalidated) | — | — | — | — | N | Y | Y | Y |
| C6 Concurrency | — | — | — | — | — | None | Two confirms | Confirm vs ReleaseJob |
| **Result** | 404 `HOLD_NOT_FOUND` | 403 `NOT_OWNER` | Rejected (released or already confirmed hold); code not given by PA3 (5.1) | 409 `HOLD_EXPIRED` | 409 `SLOT_CONFLICT` | 201 CONFIRMED | One 201, the other rejected | Exactly one consistent outcome |
| **Data** | Unchanged | Unchanged | No booking | No booking | Rollback | Hold→CONFIRMED, one booking, HOLD→BOOKING in one transaction | One booking | Either a booking or a release, never both |
| **TC** | 129 | 128 | 130 | 127, 137 | 134 | 125, 126, 170 | 132 | 133 |

#### DT-03 Cancel booking (`POST /bookings/:bookingId/cancel`; no idempotency key in PA3)

| Condition / action | R1 | R2 | R3 | R4 | R5 | R6 | R7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C1 Booking exists | N | Y | Y | Y | Y | Y | Y |
| C2 Booking belongs to the caller | — | N | Y | Y | Y | Y | Y |
| C3 State CONFIRMED and not used/completed | — | — | N | Y | Y | Y | Y |
| C4 Earliest start − `serverNow` ≥ 3 hours | — | — | — | N | Y | Y | Y |
| C5 Whole-booking cancellation requested | — | — | — | — | N | Y | Y |
| C6 Two simultaneous cancellations | — | — | — | — | — | No | Yes |
| **Result** | 404 `BOOKING_NOT_FOUND` | 403 `NOT_OWNER` | 409 `BOOKING_INVALID_STATE` | 422 `CANCEL_DEADLINE_PASSED` | Single-court cancellation not supported | 200, CANCELLED_BY_PLAYER | One 200, the other 409 |
| **Data** | Unchanged | Unchanged | Unchanged | Unchanged | Unchanged | Every `schedule_entry` of the booking `is_active = false` in one transaction | One cancellation |
| **TC** | 169 | 162 | 163, 164 | 158, 159 | 161 | 157, 160, 165, 168 | 166, 167 |

#### DT-04 Hold release (expiry, cancel, presence, reload, restart)

PA3 distinguishes RELEASED/Released (200), EXPIRED/Releasing (202, pending) and EXPIRED/ReleaseFailed (503). A pending or failed release must not let the UI behave as if the slots were free.

| Condition / action | R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1 Hold ACTIVE and not confirmed | Y | Y | Y | Y | Y | Y | Y | N (CONFIRMED) |
| C2 Event | Fixed expiry (5 min) | Fixed expiry | Explicit release (Cancel/Back/change selection) | Heartbeat missing > 30 s (server detects) | Heartbeat gap < 30 s, or reload inside the grace period | Presence unknown or not detected early (closed tab, lost connection, process restart) | Reload after expiry | Expiry time reached |
| C3 Release succeeds | Yes, ≤ 5 s after expiry | No, or > 5 s after expiry | Yes / pending / failed | Yes | — | Yes, ≤ 5 s after expiry | — | — |
| **Result** | Confirm rejected from expiry; EXPIRED/Releasing while pending, then RELEASED/Released; UI-07 returns to UI-06 only after Released | EXPIRED/ReleaseFailed; 503 `RELEASE_FAILED` on an explicit release; UI-07 stays, worker retries | 200 RELEASED then UI-06 reload; or 202 EXPIRED/Releasing, UI-07 polls the same hold, slots not treated as free; or 503 and UI-07 stays | ReleaseJob attempts an early release (best effort, FR-26) after rechecking presence and ACTIVE status | Same hold kept, fixed `expiresAt`, heartbeat resumes | Fallback (FR-14, NFR-03): fixed expiry applies; Confirm rejected from `expiresAt`; release completes ≤ 5 s after expiry (not required exactly at minute 5) | Shows expiry; no new 5-minute timer | Not released; slots stay BOOKED |
| **TC** | 137, 138 | 139 | 142, 143 | 144 | 140, 145 | 146, 147 | 141 | 133, 148 |

#### DT-05 View bookings and owner-cancellation status (UC-07)

| Condition / action | R1 | R2 | R3 | R4 | R5 | R6 |
| --- | --- | --- | --- | --- | --- | --- |
| C1 Logged in | N | Y | Y | Y | Y | Y |
| C2 Booking belongs to the caller | — | Y | N | Y | Y | Y |
| C3 Bookings exist | — | Yes | Yes | No | Yes | Yes (cancelled by the owner) |
| **Result** | 401, no access | Only own bookings, correct status | 403 `NOT_OWNER` | Empty list | Detail: facility, courts, times, `unit_price` snapshot taken at hold creation | The booking history shows the owner-cancelled status and reason (notification box: Owner TC-275) |
| **TC** | 154 | 149, 150 | 153 | 155 | 151, 152 | 156 |

### 3.3 State transitions

#### STM-01 Hold life cycle

| # | From | Event | To | Valid? | TC |
| --- | --- | --- | --- | --- | --- |
| T1 | ACTIVE | Confirm before expiry | CONFIRMED | Yes | 125, 126 |
| T2 | ACTIVE | Fixed expiry, accepted explicit release request, or detected abandonment | EXPIRED (Releasing) | Yes | 137, 144 |
| T3 | EXPIRED | Release completes | RELEASED (Released) | Yes | 137, 138 |
| T4 | EXPIRED | Release fails or exceeds 5 s | EXPIRED (ReleaseFailed), worker retries | Yes | 139 |
| T5 | ACTIVE | Cancel/Back/change selection (`POST /release`) | RELEASED (200) or EXPIRED/Releasing (202) | Yes | 142, 143 |
| X1 | EXPIRED or RELEASED | Confirm | CONFIRMED | **No** | 127, 130 |
| X2 | CONFIRMED | ReleaseJob or release request | EXPIRED or RELEASED | **No** | 133, 148 |
| X3 | ACTIVE | Automatic extension or reload | ACTIVE with a new `expiresAt` | **No** (fixed expiry) | 136, 140, 141 |
| X4 | RELEASED | Reactivation | ACTIVE | **No** (re-selection creates a new hold) | 137 |

#### STM-02 Slot life cycle (Booking scope)

| # | From | Event | To | Valid? | TC |
| --- | --- | --- | --- | --- | --- |
| S1 | AVAILABLE | Hold created | HELD | Yes | 101, 102 |
| S2 | HELD | Release completes (expiry, cancel, abandonment) | AVAILABLE | Yes | 137, 142, 144 |
| S3 | HELD | Confirm | BOOKED | Yes | 125, 170 |
| S4 | BOOKED | Player cancels | AVAILABLE | Yes | 157, 160, 165 |
| X5 | HELD | Another user selects/holds | HELD (for the other user) | **No** | 104, 115 |
| X6 | BOOKED | Another user selects/holds | HELD | **No** | 104 |
| X7 | HELD or BOOKED | Selection without "Proceed to booking" | State change | **No** (BR-04) | 103 |

BLOCKED/unavailable slots belong to Owner; Booking only checks that a blocked slot cannot be selected (TC-104).

#### STM-03 Booking life cycle

Completed is a **derived label** (PA3 STM-03, API-BOOK): the UI derives it when a CONFIRMED booking reaches `latestEndTime`; no COMPLETED status is stored. It is tested as the PA3 design proposal, not as a PA2 state.

| # | From | Event | To | Valid? | TC |
| --- | --- | --- | --- | --- | --- |
| B1 | (ACTIVE hold) | Confirm | CONFIRMED | Yes | 125, 170 |
| B2 | CONFIRMED | Player cancels ≥ 3 hours ahead | CANCELLED_BY_PLAYER | Yes | 157 |
| B3 | CONFIRMED | Owner cancels (block, hours change, court deletion) | CANCELLED_BY_OWNER | Yes (with Owner) | 156, 167 |
| B4 | CONFIRMED | Reaches `latestEndTime` | Completed label (derived, not stored) | Yes | 150 |
| X8 | CANCELLED_* | Cancel again | — | **No** (409) | 163 |
| X9 | CANCELLED_* | Restore | CONFIRMED | **No** | 163 |
| X10 | CONFIRMED already used/Completed | Player cancels | — | **No** (409 per API-01) | 164 |
| X11 | CONFIRMED | Cancel less than 3 hours ahead | — | **No** (422) | 158 |

### 3.4 Atomicity, concurrency and measurement

#### 3.4.1 Atomicity

| # | Situation | What must hold | Basis | TC |
| --- | --- | --- | --- | --- |
| AT-01 | One slot of the selection is held by another user | 0 slots held; no `hold`/`schedule_entry` row for the caller | BR-05, FR-13, DB-ATOM-02 | 115 |
| AT-02 | Conflict on the second court of a multi-court selection | The first court is not held either | ADR-002 | 116 |
| AT-03 | Selection invalidated by an owner change | No slot held, the offending slots are reported | FR-32 | 117, 171 |
| AT-04 | Confirm | Hold→CONFIRMED, one booking, HOLD→BOOKING in one transaction; a failure rolls everything back | DB-ATOM-04 | 125, 134, 170 |
| AT-05 | Cancel a multi-court booking | All `schedule_entry` rows of the booking become inactive together | DB-ATOM-05 | 160 |
| AT-06 | Hold release | All HOLD rows deactivated and the hold RELEASED in one transaction | DB-REL | 137 |
| AT-07 | Replay | Booking and idempotency record in one transaction; no booking without its replay result | API-01 | 131 |
| AT-08 | Deadlock (40P01) | Whole transaction rolled back and reported as a slot conflict; no partial hold | DB-ATOM-03 | 119 |

#### 3.4.2 Concurrency scenarios

| # | Scenario | How | What must hold | TC |
| --- | --- | --- | --- | --- |
| CC-01 | Two players hold one slot, then the winner confirms | `Promise.all` of two `POST /holds` on C1 19:00; the winner then confirms; 10 independent runs (reset between runs) | Each run: exactly one 201 and one 409; the winner's confirmation creates exactly one booking; the loser cannot create one; at most one active `schedule_entry` range covering the slot (no two overlapping ranges) and at most one CONFIRMED booking per slot; no 5xx | 118 |
| CC-02 | Overlapping multi-court selections in opposite order | A: C1 18:00 + C2 18:00; B: C2 18:00 + C1 18:00, sent together, 10 runs | At most one hold succeeds; no hang; no partial hold (40P01 handled) | 119 |
| CC-03 | APP hold and direct hold on one slot | Player and owner hold C1 19:00 at the same time | Exactly one hold; the other side gets 409 | 123 |
| CC-04 | Two confirmations of one hold | Two sessions call `POST /confirm` with different keys | Exactly one booking | 132 |
| CC-05 | Confirm against ReleaseJob at the expiry boundary | Confirm just before `expiresAt` while ReleaseJob runs | Exactly one outcome: a booking, or a release; never both | 133 |
| CC-06 | Simultaneous cancellations | Two cancel requests for one booking; or player cancel together with an owner cancel | One cancellation only; the other gets 409 `BOOKING_INVALID_STATE` | 166, 167 |

#### 3.4.3 Measurement design for NFR-02 and NFR-03 (test targets, not executed)

NFR-02 states that no slot may have more than one confirmed booking **and** that only one request may acquire a hold. A hold-only test proves the second half only, so the verdict combines several cases.

| Item | NFR-02 | NFR-03 |
| --- | --- | --- |
| Measurement | Per run: active holds, CONFIRMED bookings, and every active `schedule_entry` range of the court that overlaps the contested 30-minute slot (two different ranges can overlap the same slot) | `released_at − expires_at`; time at which Confirm is rejected relative to `expiresAt` |
| Cases that together give the verdict | TC-118 (contention then confirmation, 10 runs), TC-119, TC-123 (contention), TC-125/TC-170 (confirmation), TC-132 (double confirm), TC-133 (confirm against release) and the SQL invariant check below | TC-126, TC-127, TC-137, TC-138, TC-139, TC-140, TC-148 |
| Runs | 10 independent runs for TC-118 and TC-119 (as NFR-02) | 10 samples (proposal) |
| Pass rule | Every run: exactly one hold acquired and at most one CONFIRMED booking per slot; the SQL invariant holds after TC-125/132/133 | Every sample ≤ 5.0 s; Confirm rejected from `expiresAt`; slots reselectable after release. Polling of a sample stops at once, and the sample is recorded as failed, at the first poll more than 5.0 s after `expiresAt` if the hold is not RELEASED |
| SQL invariant | For each court and 30-minute slot, the number of active `schedule_entry` rows whose range covers the slot is ≤ 1, checked directly as "no two active rows of the same court have overlapping ranges" (query below); the number of CONFIRMED bookings per slot is ≤ 1 | `SELECT released_at − expires_at FROM hold WHERE id = …` |
| Reporting | Runs passed out of 10, with the log of every failed run | Max, P95 and the samples above the limit, each with its failure record (hold ID, `expiresAt`, `serverNow`, elapsed time, observed state). A pass is recorded only after PA5 execution |

Invariant query for NFR-02 (expected result: 0 rows):

```sql
SELECT a.id, b.id
FROM schedule_entry a
JOIN schedule_entry b
  ON a.court_id = b.court_id AND a.id < b.id
WHERE a.is_active AND b.is_active
  AND tstzrange(a.start_time, a.end_time) && tstzrange(b.start_time, b.end_time);
```

### 3.5 Business criteria versus design parameters

| Topic | Business criterion / NFR (pass or fail) | PA3 design parameter (value to be measured) | TC |
| --- | --- | --- | --- |
| Hold duration | At most 5 minutes, no extension (BR-01, FR-31) | `expiresAt = createdAt + 5 min`; confirm valid only if `clock_timestamp() < expires_at` | 126, 127, 136 |
| Release after expiry | ≤ 5 seconds (NFR-03) | ReleaseJob interval ≤ 1 s | 137, 138 |
| Closed tab / lost connection | Best-effort early detection, not guaranteed (FR-26, AC-23). **Fallback:** reject Confirm at expiry and finish the release ≤ 5 s after expiry (FR-14, NFR-03); release is not required exactly at minute 5 | Heartbeat every 10 s; an early release is attempted after 30 s without a heartbeat; a restart or unknown presence keeps the original fixed expiry | 144, 145, 146, 147 |
| Reload | Keep the remaining time (FR-25) | `GET /holds/active`; heartbeat right after recovery; `beforeunload/pagehide` do not release | 140, 141 |

A fallback TC (146, 147) is "pass" when Confirm is rejected at expiry and the release completes within 5 s after expiry. TC-144 to TC-147 form the **FR-26 group**: their release timings are reported separately and are **not** counted in the 10 NFR-03 samples, which are taken with the heartbeat kept running until expiry (2.2, 3.4.3). The 30-second early release is recorded separately as a design expectation.

---

## 4. Traceability: requirement → test cases

| Requirement | TC |
| --- | --- |
| FR-01 | 114, 154 |
| FR-02 | 149, 153, 162 |
| FR-08 | 104 |
| FR-09 | 101, 102, 103, 105, 106, 107, 108 |
| FR-10 | 101, 102, 118 |
| FR-11 | 125, 126, 128, 129, 130, 134, 170 |
| FR-12 | 125, 131, 148, 170 |
| FR-13 | 105, 115, 116, 118, 119 |
| FR-14 | 124, 127, 137, 139, 142, 143 |
| FR-15 | 125, 150, 151, 170 |
| FR-16 | 149, 150, 151, 156 |
| FR-19 | 152 (only the historical price shown in a booking, DB-HIS/NE-4; the update function belongs to Owner UC-10) |
| FR-21, FR-22 | 123, 165 |
| FR-23 | 114 |
| FR-25 | 140, 141 |
| FR-26 | 144, 145, 146, 147 |
| FR-27 | 110, 111, 112, 113 |
| FR-28 | 157, 158, 159, 160, 161, 163, 164, 165, 168, 169 |
| FR-30 | 156 (history part only; notification: Owner TC-275) |
| FR-31 | 135, 136 |
| FR-32 | 109, 115, 117, 171 |
| BR-01 | 126, 127, 136 |
| BR-02 | 103, 104 |
| BR-03 | 102, 105, 106, 170 |
| BR-04 | 101, 103 |
| BR-05 | 115, 116, 117 |
| BR-06 | 125, 170 |
| BR-07 | 127, 137, 142, 144 |
| BR-08 | 110, 111 |
| BR-09 | 157, 158, 161 |
| BR-14 | 114 |
| BR-15 | 125 |
| BR-16 | — (Owner TC-275, TC-276) |
| NFR-02 | 118, 119, 123, 125, 132, 133, 170 (verdict rule in 3.4.3) |
| NFR-03 | 126, 127, 137, 138, 139, 140, 148 |
| NFR-04 | 128, 153, 162 |
| NFR-09 | — (Owner TC-275, TC-276) |

| AC | TC | AC | TC |
| --- | --- | --- | --- |
| AC-02 | 114 | AC-21 | 142, 143 |
| AC-03 | Account group #46 (return to Home, re-select) | AC-22 | 140 |
| AC-05 | 149 | AC-23 | 144, 146, 147 (fallback) |
| AC-12 | 103 | AC-24 | 110, 111 |
| AC-13 | 102 (hold), 170 (confirmation into one booking) | AC-26 | 157, 158 |
| AC-14 | 106 | AC-27 | 161 |
| AC-15 | 101, 102 | AC-32 | 156 (partly; main: Owner TC-275) |
| AC-16 | 104 | AC-33 | 123 |
| AC-17 | 115 | AC-35 | 127, 130 |
| AC-18 | 118 | AC-36 | 128 |
| AC-19 | 125 | AC-37 | 115, 117, 171 |
| AC-20 | 137, 139 (including release-error handling) | AC-38 | 135 |
| | | AC-39 | 136 |

---

## 5. Open points and self-check

### 5.1 Open points (to be recorded on Issue #44)

| # | Open point | Effect | Confirm with |
| --- | --- | --- | --- |
| 1 | `DB-CON-02` (one ACTIVE hold per user) exists in PA3 but PA2 has no such rule, and PA3 gives no error code for a second hold. The constraint is tested as a design rule and no code is invented | TC-120 | Reviewer, Khoa |
| 2 | PA3 gives no error code for confirming a hold that is not ACTIVE (released or already confirmed); only `HOLD_EXPIRED` is defined for expiry | TC-130 | Reviewer |
| 3 | How to simulate a release failure (fault injection at the repository layer) in PA5 | TC-139 | Reviewer |
| 4 | The 2-second reload tolerance is a proposal that the team has not confirmed | TC-140 | Khoa |
| 5 | Completed is tested as the PA3 derived label (at `latestEndTime`), a design proposal and not a PA2 state | TC-150, TC-164 | Reviewer, Khoa |
| 6 | For a booking already past its end, API-01 returns 409 `BOOKING_INVALID_STATE`, while DB-ATOM-05 checks only CONFIRMED status and the 3-hour rule. TC-164 follows API-01 | TC-164 | Reviewer |

Expected codes after owner changes are taken from the reasons listed in API-01: a block on a selected slot ⇒ 409 `SLOT_CONFLICT` (BLOCK rows are part of DB-CON-01), changed opening hours or an inactive court ⇒ 422 `SELECTION_INVALID`. If PA3 intends otherwise, TC-117 and TC-171 are updated.

### 5.2 Self-check

| Completion criterion | Status |
| --- | --- |
| UC-05–08 and related requirements covered | Done (table 1, section 4) |
| Success, exception, boundary, atomicity and hold flows covered | Done (3.1–3.4) |
| Every feasible rule of DT-01–DT-06 has at least one TC | Done |
| Expected results are checkable and use PA3 codes only | Done |
| NFR-02 and NFR-03 stated as test targets, not executed | Done (3.4.3) |
| No assumed results, no extra files | Done |
