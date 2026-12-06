# Test Design — Owner Management and Shared Schedule (Task 4.1.5)

- **Issue:** [#47](https://github.com/buikhoa130406/se-project-t04/issues/47) · WBS 4.1.5 · PA4
- **Author:** Lý Sĩ Vĩ (`@Lysivi2005`) · **Reviewer:** Nguyễn Minh Trí (`@nmt1206`) — business rules, 24-hour boundaries, shared schedule and notifications
- **Scope:** UC-09 to UC-13; FR-03, FR-17 to FR-22, FR-27 (owner exemption), FR-29, FR-30; BR-10 to BR-13, BR-16; NFR-04, NFR-08, NFR-09; AC-06 to AC-08, AC-25, AC-28 to AC-34.
- **Test case range:** TC-201 to TC-299. The list and the detailed specifications are in [`../test-cases/owner-management.md`](../test-cases/owner-management.md).
- **Status:** Test design only. No test in this document has been executed; actual results belong to PA5.

## 1. Inputs and Boundaries

### 1.1 Baseline and design inputs

| Input | Used for |
| --- | --- |
| [PA2 SRS](../../../pa/PA2/T04-PA2-SoftwareRequirementsSpecification.docx) — UC-09 to UC-13, FR/NFR/BR tables, AC-24 to AC-35 | Conditions, boundaries and expected results. PA2 is the requirements baseline. |
| [PA3 design](../../../pa/PA3/T04-PA3-SoftwareDesign.docx) and [`traceability.md`](../../design/traceability.md) | Design element IDs used in the traceability columns. |
| [`api-contract.md`](../../design/interfaces/api-contract.md) — API-01, API-OWN, API-NTF | Endpoints, roles (`PLAYER`, `FACILITY_OWNER`), string IDs, error codes, idempotency. |
| [`data-dictionary.md`](../../design/data/data-dictionary.md) — DB-TBL-04 to DB-TBL-08, DB-ATOM-06, DB-BV-04 to DB-BV-10, DB-HIS | Stored constraints (nonblank fields, `amount_per_slot ≥ 0`, opening hours, soft-deleted courts, price history, affected-item snapshot). |
| [`sequence-diagrams.md`](../../design/sequences/sequence-diagrams.md) — SEQ-04, SEQ-04B, SEQ-05 | Preview → confirm → apply flow and the two-step in-person flow. |
| [`state-machines.md`](../../design/states/state-machines.md) — STM-02, STM-03 | Slot and booking states after owner changes. |
| [`ui-design-specification.md`](../../design/ui/ui-design-specification.md) — UI-11 to UI-15 | Screens where the owner and player observe results. |

### 1.2 Boundaries with other PA4 test sets

| Topic | Owner of the test set | Treatment here |
| --- | --- | --- |
| Hold/confirm mechanics for players (5-minute hold, release ≤ 5 s, F5, heartbeat, concurrency NFR-02/NFR-03, 60-minute player cutoff, 3-hour cancellation) | 4.1.2 Booking & Hold (TC-101–199) | Not repeated. In-person cases only check what differs for owners: ownership, the cutoff exemption, the persisted `IN_PERSON` source and non-override of the shared schedule. |
| Registration, login, guest search and public availability display (UC-01 to UC-04) | 4.1.4 Account & Discovery (TC-001–099) | Used only as the observation point for NFR-04 (public data still visible) and NFR-08 (player reload). |
| End-to-end journeys, Chrome/Safari compatibility (NFR-01), usability (NFR-07) | 4.1.6 System & Acceptance (TC-301–399) | Not repeated. The owner journey “owner changes schedule → player sees update” is a candidate end-to-end scenario for 4.1.6. |
| Test environment, fixtures, clock control, severity and entry/exit criteria | 4.1.1 Test Plan ([PR #54](https://github.com/buikhoa130406/se-project-t04/pull/54)) | Section 1.3 aligns with Test Plan §2.5.2 and §2.5.3; any case-specific override is stated in that TC's Preconditions. |

### 1.3 Shared test data and environment (aligned with Test Plan §2.5.2–2.5.3)

- **Accounts (synthetic):** `owner1@test.courtconnect.local` (`FACILITY_OWNER`, owns facility #1 `"CourtConnect Center"`, `F1`), `owner2@test.courtconnect.local` (`FACILITY_OWNER`, owns facility #2 `"Eastside Arena"`, `F2`), `player1@test.courtconnect.local` (`P1`), `player2@test.courtconnect.local` (`P2`), and an unauthenticated guest session.
- **Facility `F1` (`"CourtConnect Center"`, badminton, Thủ Đức):** courts `C1` and `C2` (`ACTIVE`), opening hours 06:00–22:00 `Asia/Ho_Chi_Minh`. Pricing per 30-minute slot: `C1` is VND 100,000 before 18:30 and VND 120,000 from 18:30; `C2` is VND 100,000. Any case-specific override (e.g., uniform price or pre-seeded holds/bookings) is stated in that TC's Preconditions.
- **Clock & reset:** Server time is controlled via an injectable clock (`now`) so exact boundaries (e.g., 24 h 00 min vs 23 h 59 min) are reproduced without shifting slot alignment (`:00`/`:30`). Times are shown in `Asia/Ho_Chi_Minh`; API/DB timestamps are UTC (ISO 8601). Each TC resets the DB (`TRUNCATE`/re-seed) so no state leaks. No real personal data or secrets are used.
- **Observation & priority/automation:** Owner results are observed via API responses and UI-13/UI-14/UI-15; player results via `GET /facilities/:facilityId/schedule` (UI-06, where API `BLOCKED` maps to UI label `Unavailable`) and `GET /notifications` (UI-11). Priority uses Test Plan §2.5.3/§2.7 (`Critical` for `NFR-04` authorization bypass / data-integrity risks, `High` for primary Must functions, `Medium`, `Low`); `Automated?` uses `API`, `E2E`, or `Manual`.

## 2. Requirement Map (UC → FR/BR/AC → Test Conditions)

| UC | Requirements | Acceptance criteria | Test conditions (TCOND) |
| --- | --- | --- | --- |
| UC-09 Create and update a facility | FR-03, FR-17, BR-10, NFR-04 | AC-07, AC-08, AC-34 | TCOND-01 create facility with valid data; TCOND-02 reject invalid/blank data; TCOND-03 one owner manages several separate facilities (A1, AC-08: update/price/schedule separately); TCOND-04 reject updates by non-creator (E1, AC-07); TCOND-05 add court / rename court (`TC-206`, `TC-239`) |
| UC-10 Update prices | FR-03, FR-19, BR-10, NFR-04, NFR-08 | AC-34 | TCOND-06 valid price saved and displayed; TCOND-07 invalid price rejected (E1); TCOND-08 cancel before submission (A1); TCOND-09 new price shown on next load; TCOND-10 existing hold/booking totals keep historical price |
| UC-11 Mark time slots as unavailable | FR-03, FR-20, FR-22, FR-29, FR-30, BR-11, BR-12, BR-13, BR-16, NFR-08, NFR-09 | AC-28, AC-29, AC-30, AC-31, AC-32 | TCOND-11 block start ≥ 24 h; TCOND-12 affected hold → wait for expiry/release or confirmation, then retry & revalidate (AC-30); TCOND-13 affected booking < 24 h → reject all; TCOND-14 preview lists affected bookings and portions (`affectedSlots`); TCOND-15 owner declines → unchanged; TCOND-16 confirm → cancel whole bookings, update schedule, notify; TCOND-17 affected set changed after preview → re-display & explicit reconfirm |
| UC-12 Change operating hours or delete a court | FR-03, FR-17, FR-18, FR-22, FR-29, FR-30, BR-11, BR-16, NFR-08, NFR-09 | AC-29, AC-30, AC-34 | TCOND-18 hours change / court deletion with no affected bookings (A1); TCOND-19 same rules as TCOND-12 to TCOND-17; TCOND-20 invalid opening hours rejected; TCOND-21 deleted court no longer bookable, history kept |
| UC-13 Enter an in-person booking | FR-03, FR-10, FR-11, FR-12, FR-21, FR-22, FR-27, BR-03, BR-08, BR-10, BR-13, NFR-04, NFR-08 | AC-25, AC-33 | TCOND-22 two-step hold then confirm; TCOND-23 exempt from 60-minute cutoff (30 min ahead allowed); TCOND-24 no override of held, booked or blocked slots; TCOND-25 only on own facility; TCOND-26 multi-court consecutive selection (A1); TCOND-27 confirm after expiry rejected; TCOND-28 `IN_PERSON` context kept across reload/retry |
| Cross-cutting | NFR-04 | AC-06, AC-07 | TCOND-29 guest/player/other owner rejected from all owner functions (AC-06, AC-07); TCOND-30 public facility info still accessible (AC-07) |
| Cross-cutting | NFR-08 | AC-33, AC-34 | TCOND-31 in-person booking, block, price and hours changes visible on next player load |
| Cross-cutting | NFR-09, BR-16, FR-30 | AC-32 | TCOND-32 cancellation notice only in-app with reason, booking and affected courts/slots (`affectedSummary.affectedItems`); no email/phone function |

## 3. Equivalence Partitioning and Boundary Value Analysis

Only limits stated in PA2 or in the PA3 data/API design are tested. Where the baseline sets no limit (for example maximum text length or maximum price), no boundary is invented; such items are listed in Section 7.

### 3.1 Facility and court information (UC-09, FR-17)

| Field | Valid partitions | Invalid partitions | Source | TC |
| --- | --- | --- | --- | --- |
| Facility `name`, `address`, `district` | Nonblank text | Empty string; whitespace only; missing field | DB-TBL-04 (nonblank), UC-09 E1 | TC-201, TC-202, TC-203 |
| Facility `description` | Absent; any text | — | DB-TBL-04 (optional) | TC-201 |
| `sportId`, `amenityIds` | Existing IDs | Unknown ID | DB-TBL-04/05 foreign keys | TC-204 |
| Court `name` | Nonblank and unique within the facility | Blank; duplicate within the same facility | DB-TBL-07 UQ (facility_id, name) | TC-206, TC-207, TC-239 |
| Facility being edited | Owned by caller | Owned by another owner | FR-03, BR-10, NFR-04 | TC-205, TC-240 |
| Number of facilities per owner | One; several separate facilities managed independently | — | UC-09 A1, BR-10, AC-08 | TC-208 |

### 3.2 Prices (UC-10, FR-19)

| Field | Valid partitions | Invalid partitions | Boundary values | Source | TC |
| --- | --- | --- | --- | --- | --- |
| `amountPerSlot` (VND per 30 min) | ≥ 0 | < 0; non-numeric; missing | **0** (valid), **−1** (invalid), 100,000 (nominal) | API-OWN, DB-TBL-08 | TC-210, TC-211, TC-212 |
| `effectiveFrom` | Valid ISO 8601 timestamp | Missing; malformed | — | API-OWN | TC-213 |
| Price shown for a slot | Latest `effective_from ≤ slot.startTime` | — | Slot starting exactly at `effectiveFrom` uses the new price; slot 30 min earlier uses the old price | API-FAC, DB-TBL-08 | TC-214 |
| Existing hold/booking total | Unchanged after price update | — | — | DB-HIS, NE-4 | TC-215 |
| Edit abandoned | Owner cancels before submitting | — | — | UC-10 A1 | TC-209 |

### 3.3 Operating hours (UC-12, FR-18)

| Field | Valid partitions | Invalid partitions | Source | TC |
| --- | --- | --- | --- | --- |
| `day_of_week` | 1 (Mon) to 7 (Sun) | 0; 8 | DB-TBL-06 | TC-217 |
| `open_time` / `close_time` | `close_time > open_time`, same day | `close_time = open_time`; `close_time < open_time` (overnight) | DB-TBL-06, data design assumption “no overnight operation” | TC-216 |
| Missing weekday | Means closed | — | DB-TBL-06 | TC-218 |
| Court deletion | Existing `ACTIVE` court of own facility | Already `DELETED` court of own facility | DB-TBL-07 (soft delete), UC-12 | TC-219, TC-234 |
| Slot/range 30-min alignment | Aligned to `:00` / `:30` marks | Non-aligned mark (e.g., `:01`, `:59`) | DB-CON-05, DB-BV-01 | TC-238 |

### 3.4 24-hour boundaries (FR-20, FR-29, BR-11, BR-12)

All slots, bookings and blocks stay aligned to `:00`/`:30` marks (`DB-CON-05`/`DB-BV-01`). Boundaries are tested by controlling the injected `serverNow` clock rather than shifting a slot to `:59`.

| Rule | Below boundary (invalid) | On boundary (valid) | Just above / nominal above (valid) | TC |
| --- | --- | --- | --- | --- |
| Block start − serverNow ≥ 24 h (BR-12, DB-BV-06) | Block `D+1 10:00–11:00` with `serverNow = D 10:01` (23 h 59 min) → reject | Block `D+1 10:00–11:00` with `serverNow = D 10:00` (exactly 24 h) → allowed | Block `D+1 10:00–11:00` with `serverNow = D 09:59` (24 h 01 min) and `D+2 10:00` (48 h nominal) → allowed | TC-221, TC-220, TC-222 |
| Affected booking earliest start − serverNow ≥ 24 h (BR-11, DB-BV-07) | Booking `D+1 10:00–11:00` with `serverNow = D 10:01` (23 h 59 min) → reject whole change | Booking `D+1 10:00–11:00` with `serverNow = D 10:00` (24 h) → allowed | Booking `D+1 10:00–11:00` with `serverNow = D 09:59` (24 h 01 min) and `D+2 10:00` (48 h nominal) → allowed | TC-226, TC-225, TC-227 |
| Earliest start measured across **all courts** of the booking on the same date (FR-29, DB-ATOM-06) | Same-day booking on `D+1`: `C2` `09:30–10:00` and `C1` `10:00–11:00` with `serverNow = D 10:00`; block only `C1` `10:00–11:00` → reject because `C2` starts 23 h 30 min ahead | — | — | TC-228 |
| Re-check at apply (DB-BV-06/07) | Preview at `serverNow = D 10:00` (24 h 00 min, valid), advance `serverNow` to `D 10:01` (23 h 59 min) before calling apply → reject at apply | — | — | TC-229 |

### 3.5 In-person booking time limits (FR-21, FR-27, BR-08, AC-25)

Times assume `serverNow = 17:30`.

| Condition | Partition | Boundary values | Expected | TC |
| --- | --- | --- | --- | --- |
| Lead time for `IN_PERSON` | Future slot, any lead time | Slot starts 18:00 (30 min, AC-25) → accepted; slot starts 18:30 (60 min) → accepted | Owner exempt from the 60-minute player cutoff | TC-250, TC-251 |
| Past time | Slot already started | Slot started 17:00 → rejected | “Cannot select past time” (DB-BV-04) | TC-252 |
| Same selection by a player | Player, 30 min ahead | Slot 18:00 → rejected with `SELECTION_INVALID` | Confirms the exemption applies only to the authorised owner flow | TC-253 |

## 4. Decision Tables

### 4.1 DT-01 — Owner schedule change (block, operating-hour change, court deletion)

Applies equally to `BLOCK`, `OPERATING_HOURS` and `DELETE_COURT` (BR-11, SEQ-04, SEQ-04B, DB-ATOM-06). “—” means the condition is not evaluated for that rule.

| Condition / Action | R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1 Caller is `FACILITY_OWNER` of this facility | N | Y | Y | Y | Y | Y | Y | Y |
| C2 Change input valid (block ≥ 24 h ahead; valid hours; existing active court) | — | N | Y | Y | Y | Y | Y | Y |
| C3 An affected hold is active | — | — | Y | N | N | N | N | N |
| C4a Affected confirmed bookings exist at **preview** (`expectedBookingIds` non-empty) | — | — | — | N | Y / N | Y | Y / N | Y |
| C4b Affected confirmed bookings exist at **apply** | — | — | — | N | Y | — | Y / N | Y |
| C5 Every affected booking's earliest start ≥ 24 h | — | — | — | — | N | Y | Y | Y |
| C6 Owner confirms after preview/warning | — | — | — | Y | — | N | Y | Y |
| C7 Affected-booking set at **apply** equals `expectedBookingIds` from **preview** | — | — | — | Y | — | — | N | Y |
| **A1** Reject access (`403 NOT_FACILITY_OWNER`), no change | X | | | | | | | |
| **A2** Reject input, no change | | X | | | | | | |
| **A3** Reject/block proceed; owner waits for hold to expire/release or be confirmed, then retries preview & apply with full revalidation; no change until retry succeeds | | | X | | | | | |
| **A4** Preview returns empty `affectedBookings`; apply writes change; no booking cancelled; no notification | | | | X | | | | |
| **A5** Reject entire change; no booking cancelled | | | | | X | | | |
| **A6** Preview only; nothing changed | | | | | | X | | |
| **A7** `409 AFFECTED_BOOKINGS_CHANGED`; show updated list & warning; nothing applied until owner explicitly reconfirms with new `expectedBookingIds` and a new `Idempotency-Key` | | | | | | | X | |
| **A8** Preview lists affected bookings & portions (`affectedSlots`); on explicit apply, cancel each affected booking in full (`CANCELLED_BY_OWNER`), update schedule, create in-app notices | | | | | | | | X |
| **Test cases** | TC-241, TC-247 | TC-221, TC-216, TC-234, TC-238 | TC-223, TC-224, TC-277 | TC-230, TC-231 | TC-226, TC-228 | TC-232 | TC-233, TC-237, TC-248, TC-249 | TC-225, TC-235, TC-236 |

Notes:

- **R3 (AC-30 wait & retry):** Tested both at preview (`TC-223`: wait for hold to expire/release, then retry succeeds) and between preview & apply (`TC-224`: hold appears before apply; `TC-277`: hold is confirmed into a booking, then retry previews the new booking and revalidates 24 h).
- **R4 vs R8:** Read-only `preview` (`200`) never mutates state; only `apply` (`Idempotency-Key`) mutates schedule/bookings/notices.
- **R7 (affected set changed between preview and apply):** `C4a` and `C4b` can be `Y` or `N` whenever `C7 = N`, covering added/removed bookings (`[B3] → [B3, B4]` `TC-233`; `[B3, B4] → [B3]` `TC-237`) and empty ↔ non-empty transitions (`[] → [B]` `TC-248`; `[B] → []` `TC-249`). Whenever the two sets differ, the system displays the updated list/warning and waits for the owner's explicit reconfirmation before applying any change.
- **R8 (FR-30 notice):** Expected results verify `affectedSummary.facilityName`, `affectedSummary.affectedItems` (only the causing courts/slots, `NE-5`), `reason`, `bookingId`, and `isRead = false`.

### 4.2 DT-02 — In-person booking (UC-13)

| Condition / Action | R1 | R2 | R3 | R4 | R5 | R6 | R7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C1 Caller is `FACILITY_OWNER` of the selected facility | N | Y | Y | Y | Y | Y | Y |
| C2 Selection valid (one facility, active courts, consecutive 30-min slots per court, within opening hours, not in the past) | — | N | Y | Y | Y | Y | Y |
| C3 All selected slots free (no active hold, booking or block) | — | — | N | Y | Y | Y | Y |
| C4 Lead time < 60 min | — | — | — | Y | N | — | Y |
| C5 Owner confirms strictly before `expiresAt` | — | — | — | Y | Y | N | Y |
| C6 Hold confirmed through the direct-hold confirm step of the same facility (`source = IN_PERSON`, preserved across reload) | — | — | — | Y | Y | — | Y |
| **A1** `403 NOT_FACILITY_OWNER`; no hold | X | | | | | | |
| **A2** `422 SELECTION_INVALID`; no hold | | X | | | | | |
| **A3** `409 SLOT_CONFLICT`; nothing held; existing entry untouched | | | X | | | | |
| **A4** Hold created (`IN_PERSON`, `isDirect = true`), then booking `CONFIRMED`, slots unavailable in shared schedule | | | | X | X | | X |
| **A5** `409 HOLD_EXPIRED`; no booking written | | | | | | X | |
| **Test cases** | TC-254 | TC-252, TC-255, TC-256 | TC-257, TC-258, TC-259 | TC-250 | TC-251, TC-260 | TC-261 | TC-262 |

R7 covers the persisted context: after reloading UI-15 between the two steps, the restored hold still reports `isDirect = true` and confirmation succeeds even with < 60 minutes lead time (API-HOLD, DB-TBL-09).

## 5. In-Person Booking Test Design (UC-13)

The flow is two separate requests (SEQ-05, API-OWN):

1. `POST /owner/facilities/:facilityId/direct-holds` — server checks facility ownership, then creates a hold with `source = IN_PERSON`.
2. `POST /owner/facilities/:facilityId/direct-holds/:holdId/confirm` — server re-checks ownership and the persisted source, then confirms.

Design points:

- **Exemption scope.** Only the authorised direct-hold flow is exempt from the 60-minute cutoff (TC-250, TC-251). The same selection through the player endpoint is rejected (TC-253). An owner using the ordinary player flow at another owner's facility gets no exemption (TC-263).
- **No override.** A slot that is held by a player (TC-257), already booked (TC-258) or blocked (TC-259) is never overwritten; nothing in the selection is held (all-or-nothing, BR-05 applied via FR-21 “player flow”).
- **Shared schedule.** After confirmation the slots show as booked for players on the next load (TC-264, NFR-08) and are rejected for a competing player hold (TC-265).
- **Expiry.** In-person holds follow the same five-minute expiry as players; confirming after expiry returns `409 HOLD_EXPIRED` (TC-261). Detailed expiry timing is covered by 4.1.2.
- **Idempotency.** Retrying the exact same request (`direct-holds`, `direct-holds/:holdId/confirm`, or `schedule-changes/apply`) with the same `Idempotency-Key` and payload replays the original response without creating duplicate bookings/holds (`TC-266`, `API-01`). In contrast, a new `apply` decision after `409 AFFECTED_BOOKINGS_CHANGED` uses updated `expectedBookingIds` and a **new** `Idempotency-Key` (reusing the old key with a different payload returns `422 IDEMPOTENCY_KEY_REUSED`). All cases here are design-level only.

## 6. Non-Functional Verification

| NFR | Design | Expected result | TC |
| --- | --- | --- | --- |
| **NFR-04** Authorization | **1. Create new facility (`POST /owner/facilities`):** test as guest (no token), `P1`, and valid `owner1`/`owner2` (`AC-06`, `AC-08`).<br>**2. Existing-facility owner operations** (`PATCH /owner/facilities/:id`, add court, rename court, update price, preview/apply schedule change, both direct-hold steps): test against `F1` as guest, `P1`, and `owner2` (`AC-06`, `AC-07`).<br>**3. Public read:** call `GET /facilities`, `GET /facilities/:id`, `GET /facilities/:id/schedule` as guest. | **1.** Guest → `401 UNAUTHORIZED`; `P1` → `403`; `owner1`/`owner2` → `201`, each creates their own separate facility.<br>**2.** Guest → `401`; `P1` and `owner2` (targeting `owner1`'s `F1`) → rejected (`403`), no business data changed.<br>**3.** Public endpoints return `200` (`AC-07`). Testing uses only the team's test environment; no attack techniques are designed. | TC-201, TC-208, TC-240 to TC-247, TC-254, TC-278 to TC-280 |
| **NFR-08** Data freshness | Owner performs each change type (in-person booking, block, price change, operating-hour change); a player then reloads the availability screen for the affected date. | Change appears on the next load or refresh (API `BLOCKED` displays as UI `Unavailable`). Automatic push updates are not required (FR-32 note). | TC-264, TC-270, TC-271, TC-272 |
| **NFR-09** In-app notifications only | (a) Inspect the system's functions/configuration for any email or SMS sending capability. (b) After an owner cancellation, the affected player opens the application. | (a) No email or phone notification function exists. (b) Notice appears in UI-11 (`API-NTF` `affectedSummary.affectedItems`, `reason`, `bookingId`); nothing is sent outside the application. | TC-236, TC-275, TC-276 |

## 7. Open Points for Reviewer and Related Owners

| # | Point | Proposed handling |
| --- | --- | --- |
| OP-1 | `API-OWN` states that `apply` rejects while affected holds remain and when an affected booking is under 24 hours, without naming distinct error codes. | Expected results state “rejected, no business data changed” without inventing unapproved codes. |
| OP-2 | `API-OWN` states `403 NOT_FACILITY_OWNER` for ownership errors without naming a separate code for `PLAYER` calling `/owner/*`. | Expected results state “rejected with `403`, no business data changed” without inventing unapproved codes. |
| OP-3 | Whether an in-person slot starting exactly at `serverNow` counts as “past time” (`DB-BV-04`). | Not tested as a boundary until clarified; `TC-252` uses a clearly past slot. |
| OP-4 | Whether `effectiveFrom` may be in the past, and whether opening hours must align to `:00`/`:30` marks. | No boundary invented; cases use future, aligned values. |
| OP-5 | Clock injection mechanism and Test Plan §2.5.1/§2.5.2 confirmation (e.g., exact DB reset script). | Section 1.3 aligns with Test Plan #54; exact runtime details to be confirmed before PA5. |
