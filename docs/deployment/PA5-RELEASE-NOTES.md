# CourtConnect PA5 release record

| Item | Current evidence |
| --- | --- |
| Foundation build | [PR #75](https://github.com/buikhoa130406/se-project-t04/pull/75), commit `a7625c2` |
| Foundation CI | [Actions run 48254218295](https://github.com/buikhoa130406/se-project-t04/actions/runs/48254218295) |
| Owner API implementation | [Facility and pricing PR #76](https://github.com/buikhoa130406/se-project-t04/pull/76) and [schedule PR #77](https://github.com/buikhoa130406/se-project-t04/pull/77) |
| Azure foundation HTTPS | [Candidate URL](https://courtconnect-t04.malaysiawest.cloudapp.azure.com/), build `8a60bbe`, checked 10 December 2026. See [smoke evidence](../test/execution/pa5/release-smoke.md). |
| First integrated Azure candidate | [325fc16](https://github.com/buikhoa130406/se-project-t04/commit/325fc163a0255a003ecb398d2e16808dbfd63896) is deployed at the [demo URL](https://courtconnect-t04.malaysiawest.cloudapp.azure.com/). HTTPS and both seeded roles verified on 14–15 December 2026. See [smoke evidence](../test/execution/pa5/release-smoke.md). |
| Integrated release tag and test accounts | Final tag pending #72. Both synthetic roles were checked. Share access to the demo accounts through the team's agreed private handoff. |
| Release acceptance | [#72](https://github.com/buikhoa130406/se-project-t04/issues/72) records the release test verdict |

Record the shipped use cases, known defects and any migration requirements after the integrated build passes acceptance. Use the tag that identifies the exact tested build.
