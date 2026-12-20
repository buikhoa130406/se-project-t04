# PA5 Usability Evaluation — First-Time Players (`TC-326` · `NFR-07`)

> **[Final submitted results · 20 December](final-acceptance-065d8ba.md)** — 217 Pass, 1 Fail (TC-326), 0 Not run. NFR-07 unmet. AC-22 passed on iPhone, NFR-01 inconclusive. All seven tracked defects closed. Earlier results below retain their original scope.

## Historical record

- **Requirement:** `NFR-07` — At least **3 first-time external users** (outside Team T04), already signed in with synthetic accounts, complete the booking flow (search → select court/slots → proceed to hold → confirm booking) within **≤ 3 minutes (180 seconds)** without assistance.
- **Coordinator:** `@buikhoa130406` (per Issue `#72` 17/12–18/12 assignment).
- **Status at 18/12 Lock:** **Not executed before 18/12 17:00 lock** — no external participant sessions have been submitted yet; recorded honestly as `Pending / Not Executed` per PA4 integrity rules.

---

## 1. Session Protocol

1. Reset test DB (`npm run db:reset:test`) or provision a clean synthetic player account for each participant.
2. Sign in as the synthetic player and start on the Home page (`UI-01`).
3. Give the participant the task prompt only (e.g., *"Find a badminton court in Thủ Đức with parking, book 1 hour on Court 1, and confirm your booking"*). Do **not** give UI hints.
4. Start the stopwatch when the participant begins interacting with `UI-01`; stop when the booking confirmation screen (`UI-08`) is visible.
5. Record elapsed time, completion status, any friction points, and whether assistance was needed.

---

## 2. Participant Results Table

| Participant ID | Role / Background (External) | Scheduled Date | Build / Commit | Device & Browser | Elapsed Time (mm:ss) | Assistance Needed? | Completed ≤ 3:00? | Observations / Friction Points |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| U-01 | External (pending) | Pending | — | — | — | — | Not run | Awaiting external session |
| U-02 | External (pending) | Pending | — | — | — | — | Not run | Awaiting external session |
| U-03 | External (pending) | Pending | — | — | — | — | Not run | Awaiting external session |

---

## 3. NFR-07 Verdict

- **Participants completed ≤ 3 min without assistance:** `0 / 3`
- **NFR-07 Verdict:** **`Pending / Not Executed` (at 18/12 17:00 lock; update if Khoa completes external sessions before PA5 packaging)**
