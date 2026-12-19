# T04 CourtConnect — PA5 submission preparation

**Review snapshot · 19 December 2026.** [Issue #74](https://github.com/buikhoa130406/se-project-t04/issues/74). Moodle deadline: 22 December 2026.

## Technical release and evidence

- Application release: [`9e755aa`](https://github.com/buikhoa130406/se-project-t04/commit/9e755aadeab2fb16937b1eb604e6b42cd1a6ff60). PR #98 fixed browser Back before hold release; the subsequent evidence commits do not change the deployed application.
- [Public HTTPS demo](https://courtconnect-t04.malaysiawest.cloudapp.azure.com/), Azure Ubuntu VM, Docker Compose (web/API/PostgreSQL), Caddy. Both synthetic roles verified. Teaching staff test account details are in the submission report.
- [Release notes](../../docs/deployment/PA5-RELEASE-NOTES.md), [deployment guide](../../docs/deployment/PA5-DEPLOYMENT.md), [repository README](../../README.md).
- [Azure release and live retest](../../docs/test/execution/pa5/azure-fix97-2026-12-19.md): three healthy containers, HTTPS and API HTTP 200, HTTP-to-HTTPS 308, two live #97 Back variants Pass. Seven recorded defects closed.
- [Acceptance report](../../docs/test/execution/pa5/execution-summary.md), [defect register](../../docs/test/execution/pa5/defects.md), [compatibility](../../docs/test/execution/pa5/compatibility.md), [CI run 50450987582](https://github.com/buikhoa130406/se-project-t04/actions/runs/50450987582).

## Current acceptance

| Measure | Verified result |
| --- | --- |
| Must use cases | 13/13 implemented |
| Must test cases (unique IDs) | 217/218 Pass (99.5%), 0 Fail, 1 Not run (TC-326) |
| NFRs | 7/9 Pass; NFR-01 inconclusive, NFR-07 pending |
| Defects | 7/7 verified closed |
| Supplementary regression | Chromium 20/20, WebKit emulation 20/20, Chrome Mobile emulation 58/58 (11 of 39 ACs full Pass) |

The PA4 exit criteria with remaining evidence are documented in the report. A final tag must identify the deployed technical commit above.

## Submission items

| Item | Status |
| --- | --- |
| Implementation, Testing & Deployment Word and PDF | Local review draft, 34 pages; contribution and final evidence awaiting confirmation |
| Case results CSV | 218 unique Must IDs, verified |
| Working software video | Recorded from the same release using isolated synthetic fixtures, covers UC-01–13, 2 min 32 s. Private upload; instructor viewing access pending |
| Presentation | 18 slides and English 15-minute script; export and rehearsal pending. Confirm instructor permission for any speaker exception |
| Contribution | Proposed percentages awaiting team discussion and confirmation |
| [AI usage](../../docs/ai-usage/PA5/) | Individual logs of contributing members, consolidated table in report. Khôi has no verified handover or reported log |
| Final package | Stage locally for review. Publish matching `T04-PA5-Implementation-Testing-Deployment.docx` and `T04-PA5.pdf` on submission branch after confirmation |

Before final packaging, record external first-time participant results for TC-326, remaining real-device compatibility evidence, contribution decision, video signed-out access, reviewer feedback and final tag. Record unresolved exceptions explicitly if they remain at submission. Moodle submission and receipt are tracked in #74.
