# CourtConnect PA5 release record

| Item | Current evidence |
| --- | --- |
| Foundation build | [PR #75](https://github.com/buikhoa130406/se-project-t04/pull/75), commit `a7625c2` |
| Foundation CI | [Actions run 48254218295](https://github.com/buikhoa130406/se-project-t04/actions/runs/48254218295) |
| Owner API implementation | [Facility and pricing PR #76](https://github.com/buikhoa130406/se-project-t04/pull/76) and [schedule PR #77](https://github.com/buikhoa130406/se-project-t04/pull/77) |
| Azure foundation HTTPS | [Candidate URL](https://courtconnect-t04.malaysiawest.cloudapp.azure.com/), build `8a60bbe`, checked 10 December 2026. See [smoke evidence](../test/execution/pa5/release-smoke.md). |
| First integrated Azure candidate | [325fc16](https://github.com/buikhoa130406/se-project-t04/commit/325fc163a0255a003ecb398d2e16808dbfd63896) is deployed at the [demo URL](https://courtconnect-t04.malaysiawest.cloudapp.azure.com/). HTTPS and both seeded roles verified on 14–15 December 2026. See [smoke evidence](../test/execution/pa5/release-smoke.md). |
| Previous public release | `bdff666` verified on 19 December. |\n| Current deployed technical release | `9e755aadeab2fb16937b1eb604e6b42cd1a6ff60`, PR #98 merged. 217/218 Must Pass, 0 Fail, 1 Not run; CI [50450987582](https://github.com/buikhoa130406/se-project-t04/actions/runs/50450987582) success. Azure promoted successfully, public HTTPS and API verified, live #97 retest 2/2 Pass. [Release and live evidence](../test/execution/pa5/azure-fix97-2026-12-19.md). [Evidence](https://github.com/buikhoa130406/se-project-t04/blob/6439cb140bfa99e488813751810f5984d8a9c94e/docs/test/execution/pa5/fix97-2026-12-19.md). |
| Integrated release tag and test accounts | Final tag pending #72. Both synthetic roles were checked. Share access to the demo accounts through the team's agreed private handoff. |
| Release acceptance | [#72](https://github.com/buikhoa130406/se-project-t04/issues/72) records the release test verdict |

Record the shipped use cases, known defects and any migration requirements after the integrated build passes acceptance. Use the tag that identifies the exact tested build.
