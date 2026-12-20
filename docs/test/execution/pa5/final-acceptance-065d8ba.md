# PA5 acceptance · 20 December 2026

The [submitted report](../../../../pa/PA5/T04-PA5.pdf) consolidates reviewed builds through [release 065d8ba](discovery-nav-065d8ba.md). The [registry](T04-PA5-Case-Results.csv) records the build for each case. These are cumulative results, not a rerun of every case on the last commit.

- 218 unique Must cases executed, 217 Pass (99.54%), 1 Fail, 0 Blocked, 0 Not run. All seven tracked defects closed.
- 7 of 9 NFRs met. [TC-326](tc326-usability-065d8ba.md) failed because P03 needed guidance within the timed task. NFR-07 was not met. NFR-01 remains inconclusive.
- Release checks passed for 43 API and 15 web unit tests and 19 Chromium scenarios. [CI](https://github.com/buikhoa130406/se-project-t04/actions/runs/50581530514) and [Azure evidence](discovery-nav-065d8ba.md).

## Compatibility by acceptance criterion

The 156 checks below are separate from the Must case count. CD is the desktop Chrome baseline across builds. CM, SD and SM come from the submitted PA5-Compatibility-Recheck.csv. Partial checks are excluded from Pass.

| Configuration | Pass | Partial | Not run |
|---|---:|---:|---:|
| CD · desktop Chrome | 39 | 0 | 0 |
| CM · Chrome mobile emulation | 11 | 24 | 4 |
| SD · desktop Safari | 0 | 0 | 39 |
| SM · [iPhone Safari](safari-iphone.md) | 1 | 13 | 25 |
| Total | 51 | 37 | 68 |

AC-22 passed on iPhone. AC-21 remains partial. The model, OS, browser version and viewport were not recorded. [WebKit emulation](webkit-mobile-verification.md) provides supplementary coverage only.

| Criterion | Case | CD | CM | SD | SM |
|---|---|---|---|---|---|
| AC-01 | TC-301 | Pass | Partial | Not run | Partial |
| AC-02 | TC-301 | Pass | Partial | Not run | Partial |
| AC-03 | TC-301 | Pass | Partial | Not run | Partial |
| AC-04 | TC-303 | Pass | Pass | Not run | Not run |
| AC-05 | TC-306 | Pass | Partial | Not run | Not run |
| AC-06 | TC-307 | Pass | Partial | Not run | Not run |
| AC-07 | TC-308 | Pass | Pass | Not run | Not run |
| AC-08 | TC-309 | Pass | Partial | Not run | Not run |
| AC-09 | TC-304 | Pass | Partial | Not run | Partial |
| AC-10 | TC-304 | Pass | Partial | Not run | Not run |
| AC-11 | TC-305 | Pass | Partial | Not run | Partial |
| AC-12 | TC-301 | Pass | Partial | Not run | Partial |
| AC-13 | TC-301 | Pass | Pass | Not run | Partial |
| AC-14 | TC-310 | Pass | Pass | Not run | Not run |
| AC-15 | TC-301 | Pass | Partial | Not run | Partial |
| AC-16 | TC-301 | Pass | Partial | Not run | Not run |
| AC-17 | TC-311 | Pass | Pass | Not run | Not run |
| AC-18 | TC-312 | Pass | Partial | Not run | Not run |
| AC-19 | TC-301 | Pass | Partial | Not run | Partial |
| AC-20 | TC-313, TC-314 | Pass | Partial | Not run | Not run |
| AC-21 | TC-315 | Pass | Pass | Not run | Partial |
| AC-22 | TC-316 | Pass | Partial | Not run | Pass |
| AC-23 | TC-317 | Pass | Pass | Not run | Not run |
| AC-24 | TC-318 | Pass | Pass | Not run | Not run |
| AC-25 | TC-319 | Pass | Partial | Not run | Not run |
| AC-26 | TC-320 | Pass | Pass | Not run | Partial |
| AC-27 | TC-321 | Pass | Partial | Not run | Partial |
| AC-28 | TC-302 | Pass | Not run | Not run | Not run |
| AC-29 | TC-322 | Pass | Not run | Not run | Not run |
| AC-30 | TC-323 | Pass | Not run | Not run | Not run |
| AC-31 | TC-322 | Pass | Not run | Not run | Not run |
| AC-32 | TC-302, TC-325 | Pass | Partial | Not run | Not run |
| AC-33 | TC-319 | Pass | Partial | Not run | Not run |
| AC-34 | TC-324 | Pass | Partial | Not run | Not run |
| AC-35 | TC-313 | Pass | Pass | Not run | Not run |
| AC-36 | TC-327 | Pass | Pass | Not run | Not run |
| AC-37 | TC-311 | Pass | Partial | Not run | Not run |
| AC-38 | TC-301 | Pass | Partial | Not run | Partial |
| AC-39 | TC-313 | Pass | Partial | Not run | Not run |
