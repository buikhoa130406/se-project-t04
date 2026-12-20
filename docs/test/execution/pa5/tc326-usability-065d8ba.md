# TC-326 / NFR-07 — First-time player usability

**Execution on 20 December 2026 ICT. TC-326: Fail. NFR-07: Not met.** Three first-time players from outside the team used Windows and Chrome on Azure release `065d8ba`. Each booked Court 1 at CourtConnect Center on 22 December 2026. The observer confirmed that timing followed the [PA4 procedure](https://github.com/buikhoa130406/se-project-t04/blob/065d8ba4003b170bacd3b0cc1ff8cc7c46130010/docs/test/test-design/system-acceptance.md#5-first-time-player-usability-nfr-07).

| Participant | Slot (ICT) | Confirmed order | Elapsed | Assistance | Result |
| --- | --- | --- | ---: | --- | --- | --- |
| P01 | 16:00–16:30 | #9 | 55.82 s | No | Pass |
| P02 | 16:30–17:00 | #10 | 117.74 s | No | Pass |
| P03 | 17:00–17:30 | #11 | 162.34 s | Yes | Fail |

P03 hesitated on the home page about whether to use filters, open a listed facility, or choose the search button. During the timed attempt, the observer explained that all three paths could be used. P03 then completed the correct booking in 162.34 seconds. The PA4 criterion requires completion within 180 seconds without assistance, so this attempt failed. Two of three participants met the criterion independently.

Original evidence is in the submitted package. This repository summary omits participant media and server snapshots.
