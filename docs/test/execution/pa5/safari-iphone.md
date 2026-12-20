# Safari on iPhone · Azure 065d8ba · 20 December 2026

Khoa tested a physical iPhone. The model, iOS/Safari versions and measured CSS viewport were not recorded. Desktop Safari was not tested. NFR-01 remains inconclusive. These checks supplement the 218 Must cases.

| Session | Observation | Limit or verdict |
| --- | --- | --- |
| S01 | Guest searched for badminton in Thủ Đức and viewed Court 1 at 120,000 VND. | The complete result set and amenity variants were not verified. |
| S02 | Guest was redirected to login and returned to the home page with logout visible. | Registration, second session and direct API checks were not demonstrated. |
| S03 and S06 | Booking #12 for 22 December, 06:00–06:30, appeared in history and was later cancelled. | Evidence does not cover every hold, cutoff or multi-court variant. |
| S04 | Back at 00:16 and cancel at 00:30 freed the 06:00 slot. A new 07:00 hold followed. | AC-21 Partial. Independent change-selection and API release evidence missing. |
| S05 | Reload at about 00:28 kept hold #23 active. The countdown continued from 01:44 to 01:43. | AC-22 Pass. Server snapshots retain expiry 08:37:12.835 UTC. Remaining time decreased from 106.821 to 87.854 seconds. |

Original evidence is in the submitted package. This repository summary omits participant media and server snapshots.
