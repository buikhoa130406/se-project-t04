# PA5 evidence handoff · 17 December 2026

Refs [#72](https://github.com/buikhoa130406/se-project-t04/issues/72) and [#85](https://github.com/buikhoa130406/se-project-t04/pull/85). This handoff records observations on the builds below. Match each observation to the PA4 steps, required test level and configuration before updating the Must total.

## 1. Reconcile the booking API and integrated run

Trí's [booking API CSV](https://github.com/buikhoa130406/se-project-t04/blob/1c7175b2740eee59d45281f2f409b24db864b990/docs/test/execution/pa5/case-results-booking-api.csv) records 40 `Pass` rows on `a011af1`. Khoa's local run of `325fc16` on 14 December recorded 58 `Pass`, 6 `Partial` and 154 `Not run` in the 218-case worksheet. Seven case IDs appear as `Pass` in both sources: `TC-101`, `TC-105`, `TC-106`, `TC-107`, `TC-108`, `TC-109` and `TC-153`. Keep the build SHA and observations from both runs when reconciling those IDs. The [integration checks](integration-checks.md) record the environment and flows verified on the integrated build.

| Area | Case IDs marked `Pass` in the local `325fc16` worksheet | Review before updating the summary |
| --- | --- | --- |
| Account and discovery (37) | `TC-001–009`, `TC-011–018`, `TC-020`, `TC-022`, `TC-040–045`, `TC-047–050`, `TC-053–057`, `TC-059–061` | Identify the API and Chrome rows separately. For `TC-060/061`, attach per-endpoint load evidence and record the environment before deciding the NFR-06 verdict. |
| Booking (8) | `TC-101`, `TC-103`, `TC-105–109`, `TC-153` | Reconcile the seven shared IDs with the booking API CSV and preserve each run's SHA. |
| Owner management (7) | `TC-240–246` | API observations. Record the UI evidence separately where PA4 requires it. |
| System (6) | `TC-301–304`, `TC-306`, `TC-316` | The run used local desktop Chrome for the browser scenarios. Record this configuration separately from the compatibility matrix. |

The six `Partial` cases on `325fc16` are `TC-310`, `TC-311`, `TC-312`, `TC-319`, `TC-323` and `TC-327`. Later evidence for `TC-311`, `TC-319` and `TC-323` is listed below with its own build. Keep `TC-312` browser concurrency pending until there is browser evidence. Its local API probe completed ten simultaneous races with one active hold in each race.

## 2. Evidence available for system cases

The 16 December independent Playwright run used app build `05cf312` and tests from `3c00f5c` with an isolated PostgreSQL DB. Chromium passed seven tests in 24.0 seconds. The three smoke tests cover the home page, discovery and court selection pages, and API health. The four booking tests cover three primary case IDs. [Review and run details](https://github.com/buikhoa130406/se-project-t04/pull/90#pullrequestreview-6364063268)

On 17 December, Khoa reran all seven tests on integration commit [eebe893](https://github.com/buikhoa130406/se-project-t04/commit/eebe89377a887d94bed3d7747004b81780a2ebf2) after #90 merged. Chromium passed 7/7 in 22.9 seconds with an isolated PostgreSQL 16.16 database. Record this run separately from the 16 December run when citing evidence by commit.

| PA4 case | Verified observation | Remaining scope |
| --- | --- | --- |
| `TC-301` | UC-05 creates a multi-court hold. UC-06 confirms the same hold, verifies the booking and sees the slots marked booked. | These two tests start with a signed-in player. Match guest discovery, sign-in and reselection to their own evidence before updating the full PA4 case. Count `TC-301` once. |
| `TC-311` | A competing player hold makes Proceed reject the whole stale selection. | Record evidence for the owner schedule change variant separately if run. |
| `TC-313` | Controlled expiry rejects confirmation, preserves existing bookings, releases slots and allows reselection. | Record the NFR-03 real-clock measurements separately. |
| `TC-319` | API and desktop Chrome verified counter booking at the 30-minute boundary and the shared player schedule. | Record the remaining compatibility configurations separately. |
| `TC-322` | API verified the under-24-hour restriction. Desktop Chrome exercised two block previews and their warnings. | Keep exact API and browser scope when recording delete and operating-hour variants. |
| `TC-323` | API and desktop Chrome verified retry after release and explicit reconfirmation when the affected booking set changed. | Record the remaining compatibility configurations separately. |

The owner observations use build `84329c4` and are documented with the corresponding API rows and Chrome screenshots in [#91's evidence CSV](https://github.com/buikhoa130406/se-project-t04/blob/05cf312b6d2a3c2ae874b672e52d5fe185b7e36d/docs/test/execution/pa5/case-results-owner-boundaries.csv). The [Azure smoke](https://github.com/buikhoa130406/se-project-t04/issues/73#issuecomment-7729151705) separately verifies the public HTTPS candidate on `325fc16`.

## 3. Remaining evidence for #72

- Trí can update the per-case result in the [consolidation PR](https://github.com/buikhoa130406/se-project-t04/pull/85), using the PA4-required levels and evidence for each build. The published aggregate at review time is `40/218`. Verify each status before replacing that figure.
- Vĩ can record actual Discovery and Booking UI runs by browser and device in the corresponding CSVs. The green Linux CI on [#82](https://github.com/buikhoa130406/se-project-t04/actions/runs/49869848586), [#86](https://github.com/buikhoa130406/se-project-t04/actions/runs/49869849120) and [#87](https://github.com/buikhoa130406/se-project-t04/actions/runs/49869850936) confirms the unit-test command fix on the PR heads.
- [Compatibility](compatibility.md), [usability](usability.md), [measurement of hold release](hold-timing.md) and [load testing](performance.md) still need scope and evidence reviewed for the release candidate. Track any missing real Safari configurations, the three first-time users, the real-clock release samples and per-endpoint P95 explicitly in the summary.

## 4. Release preparation retest on 18 December

Khoa reran the local PA4 regression driver against eebe893 with the normal API, PostgreSQL 16.16 and desktop Chrome 159.0.8154.112. The result includes 56 Pass observations and six Partial observations. Both local HTTP load probes passed, so 64 distinct cases have observations in [the ten-column CSV](case-results-release-prep-2026-12-18.csv) (58 Pass observations, 6 Not run with partial evidence). Keep the exact levels and configurations. These observations require the same case-level reconciliation as the earlier run when updating the official Must total.

- TC-301 includes guest login and reselection, confirmation of all five slots across two courts at 520,000 VND, and the fixed hold TTL.
- TC-302 includes the owner UI block preview and confirmation, the booking's cancelled status in PostgreSQL, blocked player availability and the linked in-app cancellation notice.
- TC-060/061 achieved local P95 of 150.48/114.67 ms respectively, with 100 requests per endpoint, concurrency 50 and zero errors. Azure release performance remains a separate environment.
- The six partial observations remain separate. Vĩ's device-specific coverage, real Safari configurations and TC-326 with external users still need their recorded evidence.

## 5. Additional acceptance cases on 18 December

Khoa executed 50 additional, distinct PA4 case IDs on the exact application build eebe893 (ed4031a adds documentation only). The Chrome group passed 12 of 13 in its first run, then TC-308 passed after correcting the test URL expectation to match the login flow. The additional owner API group passed 37/37. No product code was modified.

The [ten-column CSV](case-results-extra-release-2026-12-18.csv) contains 50 Pass observations with the verified case IDs, level, build and configuration. The [run summary](evidence/pa4-additional-2026-12-18-results.json) records individual outcomes and elapsed times. Test sources are preserved as [browser test text](evidence/pa4-additional-browser-2026-12-18.js.txt) and [owner API test text](evidence/pa4-additional-owner-api-2026-12-18.js.txt). To reproduce these additional runs, copy them into tests/e2e and src/api/test/integration respectively with the .js or .spec.js names, use the repository's isolated test DB runbook, and select these files in Playwright or Jest. The API group uses the production API assembly with an injected fixed clock.

Compared with the 97-case audited baseline in PR #85 at 7acc98e, the new candidates are 3 Account, 4 Discovery, 37 Owner and 6 System case IDs. The provisional reconciled count is 147/218 (67.4%), subject to Trí verifying the PA4-level scope and the final case registry. Account and Discovery now each have evidence for all 22 planned case IDs in the combined sources. Real Safari, Chrome Mobile, external-users TC-326, Azure load and remaining cases still require evidence.

## 6. Second supplementary review on 18 December

The second batch includes 46 newly executed cases, all passed (21 owner schedule API, 7 booking API, 14 Chrome booking/owner flow cases and 4 Chrome System cases). Reproduction sources and sanitized results are recorded in [round-two JSON](evidence/pa4-additional-round2-2026-12-18-results.json), [owner API test](evidence/pa4-round2-owner-api-2026-12-18.js.txt), [booking API test](evidence/pa4-round2-booking-api-2026-12-18.js.txt), [booking browser test](evidence/pa4-round2-booking-browser-2026-12-18.js.txt) and [system browser test](evidence/pa4-round2-system-browser-2026-12-18.js.txt).

The [round-two CSV](case-results-extra-round2-2026-12-18.csv) also maps 9 previously uncounted Must IDs to specific direct observations already verified in the earlier sources. These are separate case IDs, with evidence for each expected behavior. This avoids counting either raw test-run totals or overlapping IDs twice.

Together the two new CSVs contain 105 unique additional Pass observations (96 newly executed, 9 supported by previously recorded evidence), compared with the audited 97/218 baseline at 7acc98e. Proposed case-level reconciliation for Trí's review:

| Module | Previous | Additional | Proposed |
| --- | ---: | ---: | ---: |
| Account | 19 | 3 | 22/22 |
| Discovery | 18 | 4 | 22/22 |
| Booking | 41 | 24 | 65/72 |
| Owner | 7 | 64 | 71/75 |
| System | 12 | 10 | 22/27 |
| Total | 97 | 105 | 202/218 (92.7%) |

The proposed total is pending reviewer confirmation in #85. It would satisfy the 90% pass-rate target, with 16 Must cases still missing full evidence. Record actual execution and exceptions explicitly, including Safari and Chrome Mobile, external first-time users, and Azure load. TC-314 used a controlled browser release-failure response to validate the UI failure handling. All new runs used isolated test data and the application code of eebe893. No application source or deployment configuration was changed.
