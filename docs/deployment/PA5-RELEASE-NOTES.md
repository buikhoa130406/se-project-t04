# CourtConnect PA5 release record

| Item | Current evidence |
| --- | --- |
| Foundation build | [PR #75](https://github.com/buikhoa130406/se-project-t04/pull/75), commit `a7625c2` |
| Foundation CI | [Actions run 48254218295](https://github.com/buikhoa130406/se-project-t04/actions/runs/48254218295) |
| Owner API implementation | [Facility and pricing PR #76](https://github.com/buikhoa130406/se-project-t04/pull/76) and [schedule PR #77](https://github.com/buikhoa130406/se-project-t04/pull/77) |
| Azure foundation HTTPS | [Candidate URL](https://courtconnect-t04.malaysiawest.cloudapp.azure.com/), build `8a60bbe`, checked 10 December 2026. See [smoke evidence](../test/execution/pa5/release-smoke.md). |
| First integrated Azure candidate | [325fc16](https://github.com/buikhoa130406/se-project-t04/commit/325fc163a0255a003ecb398d2e16808dbfd63896) was deployed at the [demo URL](https://courtconnect-t04.malaysiawest.cloudapp.azure.com/). HTTPS and both seeded roles verified on 14–15 December 2026. See [smoke evidence](../test/execution/pa5/release-smoke.md). |
| Previous public release | `bdff666` verified on 19 December. |
| Previous verified technical release | `9e755aadeab2fb16937b1eb604e6b42cd1a6ff60`, PR #98 merged. 217/218 Must Pass, 0 Fail, 1 Not run; CI [50450987582](https://github.com/buikhoa130406/se-project-t04/actions/runs/50450987582) success. Azure promoted successfully, public HTTPS and API verified, live #97 retest 2/2 Pass. [Release and live evidence](../test/execution/pa5/azure-fix97-2026-12-19.md). [Evidence](https://github.com/buikhoa130406/se-project-t04/blob/6439cb140bfa99e488813751810f5984d8a9c94e/docs/test/execution/pa5/fix97-2026-12-19.md). |
| Previous verified technical release | [`3308e26895f166c9bd7d2026993e14ef38905d4f`](https://github.com/buikhoa130406/se-project-t04/commit/3308e26895f166c9bd7d2026993e14ef38905d4f), PR #100 merged. [CI 50520031559](https://github.com/buikhoa130406/se-project-t04/actions/runs/50520031559) success; 57 unit and 17 Chromium E2E checks passed. Azure promoted and verified 20 December ICT; HTTPS, API and copy checks passed. [Evidence](../test/execution/pa5/ui-copy-3308e26.md). |
| Current deployed technical release | [`21700993aa6c5243aedb2c1258625187c07e7f06`](https://github.com/buikhoa130406/se-project-t04/commit/21700993aa6c5243aedb2c1258625187c07e7f06), PR #101 merged. [CI 50577353647](https://github.com/buikhoa130406/se-project-t04/actions/runs/50577353647) success; 58 unit and 18 Chromium E2E checks passed. Azure verifies real auth and clean login/register UI on 20 December ICT. [Release evidence](../test/execution/pa5/auth-release-2170099.md). |
| Integrated release tag and test accounts | Final tag pending acceptance and submission confirmation. Both synthetic roles were checked. Share access to the demo accounts through the team's agreed private handoff. |
| Release acceptance | [#72](https://github.com/buikhoa130406/se-project-t04/issues/72) records the release test verdict |

All 13 Must-have use cases are implemented and demonstrated. All seven recorded defects are verified closed. No new database migration is required for PR #98, PR #100 or PR #101. TC-326 and full real-device compatibility evidence remain outstanding. Use a final tag pointing to the exact deployed technical SHA after acceptance is recorded.

