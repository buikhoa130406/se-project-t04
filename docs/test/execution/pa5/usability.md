# PA5 Usability Evaluation — First-Time Players (`TC-326` · `NFR-07`)

- **Requirement:** `NFR-07` — At least **3 first-time external users** (outside Team T04), already signed in with synthetic accounts, complete the booking flow (search → select court/slots → proceed to hold → confirm booking) within **≤ 3 minutes (180 seconds)** without assistance.
- **Schedule:** Finalize ≥ 3 participants before **12/12/2026**; execute on integrated build before **18/12/2026 16:00**.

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
| U-01 | TBD (External) | TBD | TBD | TBD | — | — | Not run | — |
| U-02 | TBD (External) | TBD | TBD | TBD | — | — | Not run | — |
| U-03 | TBD (External) | TBD | TBD | TBD | — | — | Not run | — |

---

## 3. NFR-07 Verdict

- **Participants completed ≤ 3 min without assistance:** `0 / 3`
- **NFR-07 Verdict:** `Pending`
