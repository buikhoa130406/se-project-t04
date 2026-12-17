# T04 CourtConnect — PA5 working report

Working draft for [#74](https://github.com/buikhoa130406/se-project-t04/issues/74), prepared 09 December 2026. The Moodle deadline is 22 December. The technical evidence closes on 18 December at 18:00 ICT, and the package is scheduled for review and release on 19–21 December.

## 1. Member contribution assessment

| Member | PA5 responsibilities | Evidence to confirm at close |
| --- | --- | --- |
| Vương Gia Khôi | Account and role access, owner UI, system automation | [#65](https://github.com/buikhoa130406/se-project-t04/issues/65), [#70](https://github.com/buikhoa130406/se-project-t04/issues/70), [#71](https://github.com/buikhoa130406/se-project-t04/issues/71) |
| Bùi Nguyễn Đăng Khoa | Foundation, owner API, deployment, final evidence package | [#63](https://github.com/buikhoa130406/se-project-t04/issues/63), [#69](https://github.com/buikhoa130406/se-project-t04/issues/69), [#73](https://github.com/buikhoa130406/se-project-t04/issues/73), [#74](https://github.com/buikhoa130406/se-project-t04/issues/74) |
| Nguyễn Minh Trí | Migration, booking service and test execution | [#64](https://github.com/buikhoa130406/se-project-t04/issues/64), [#67](https://github.com/buikhoa130406/se-project-t04/issues/67), [#72](https://github.com/buikhoa130406/se-project-t04/issues/72) |
| Lý Sĩ Vĩ | Facility discovery and player booking UI | [#66](https://github.com/buikhoa130406/se-project-t04/issues/66), [#68](https://github.com/buikhoa130406/se-project-t04/issues/68) |

At close, each member checks the actual contribution and PR evidence. The percentages must total 100%.

## 2. Implementation

### Source code and architecture

The foundation has separate React and Express workspaces in `src/web` and `src/api`. Express exposes `/api/v1` and uses PostgreSQL. API controllers, services and repositories follow the PA3 modular monolith. The training/demo layout serves the built React workspace and proxies the API through a single origin. See the [foundation PR](https://github.com/buikhoa130406/se-project-t04/pull/75) and the [PA3 architecture](../../docs/design/architecture/architecture-design.md).

Record the exact release tag, commit and installation link in the submission version.

### Feature status

| Use case | Evidence owner | Status at this checkpoint |
| --- | --- | --- |
| UC-01 Register | #65 | Feature evidence pending |
| UC-02 Sign in | #65 | Feature evidence pending |
| UC-03 Search/filter facilities | #66 | Feature evidence pending |
| UC-04 View details and availability | #66 | Feature evidence pending |
| UC-05 Select slots and hold | #67 / #68 | Integrated evidence pending |
| UC-06 Confirm a booking | #67 / #68 | Integrated evidence pending |
| UC-07 View booking history/notifications | #67 / #68 | Integrated evidence pending |
| UC-08 Cancel a booking | #67 / #68 | Integrated evidence pending |
| UC-09 Manage facility and court information | #69 / #70 | Owner API verified locally; UI/auth integration pending |
| UC-10 Update court price | #69 / #70 | Owner API verified locally; UI/availability integration pending |
| UC-11 Block a range | #69 / #70 | Owner API verified locally; UI/auth integration pending |
| UC-12 Change hours or delete a court | #69 / #70 | Owner API verified locally; UI/auth integration pending |
| UC-13 Create a counter booking | #69 / #70 / #67 | Owner transaction adapter verified; actual booking service and UI integration pending |

### Conventions, review and static analysis

Describe the branch-to-PR workflow in the [working agreement](../../docs/management/WORKING_AGREEMENT.md). The foundation uses ESLint, npm lockfile checks via `npm ci`, Vite build and Jest in [CI run 48254218295](https://github.com/buikhoa130406/se-project-t04/actions/runs/48254218295). At close, add PR/review totals, 1–2 examples of review feedback that changed the code, and the latest static analysis screenshot.

### Deviations from PA3

Compare the integrated release with PA3 and record the decision, reason and affected requirements/tests for each deviation. The foundation health view is a development probe. Verify the production routes, release worker and hosting configuration on the adopted release.

## 3. Testing

| Evidence | Observed result | What to use for the final verdict |
| --- | --- | --- |
| Foundation tests | 4/4 Jest checks passed; ESLint and web build passed | CI run for the final release |
| Owner API on PostgreSQL 16.16 | 11/11 isolated HTTP/database checks passed across [#76](https://github.com/buikhoa130406/se-project-t04/pull/76) and [#77](https://github.com/buikhoa130406/se-project-t04/pull/77) | Repeat on integrated authentication, migrations and booking service |
| Local foundation smoke | Built web page and proxied PostgreSQL readiness returned HTTP 200. [PR #78](https://github.com/buikhoa130406/se-project-t04/pull/78) | Repeat on the release candidate |
| Azure foundation HTTPS | Build `8a60bbe` passed from Windows PowerShell on 10 December 2026 at 17:19 ICT. Web and API returned HTTP 200, PostgreSQL reported `ready`, and HTTP redirected with 308. [Candidate URL](https://courtconnect-t04.malaysiawest.cloudapp.azure.com/) · [Evidence in #73](https://github.com/buikhoa130406/se-project-t04/issues/73) | Repeat on the integrated build with player and owner accounts |

### Execution, defect and exit criteria

Use the [PA4 Test Plan](../../docs/test/test-plan.md) and [traceability matrix](../../docs/test/traceability.md). Collect Planned, Executed, Passed, Failed and Blocked counts by Unit, Integration, System and Acceptance. Capture actual outcome by TC, defect severity and priority, the related PR fix and retest. Evaluate PA4 exit criteria using the exact release candidate. The checks above cover implementation and foundation deployment. Test execution counts, coverage and the acceptance verdict are pending the integrated candidate and #72.

### Unit coverage, automated system tests and CI

- Unit: record test count and statement/branch coverage for the business layer.
- System automation: #71 supplies two UC-05 scenarios (TC-301/311) and two UC-06 scenarios (TC-301/313), the scripts and the run result.
- CI: include the workflow path, the final successful PR run and a screenshot.
- NFR: attach browser/device, load, release timing, permissions and usability evidence from #72. Mark the outcome using the PA4 criteria.

## 4. Deployment and working software

The [deployment PR](https://github.com/buikhoa130406/se-project-t04/pull/78) provides the container topology and runbook. The assigned [HTTPS URL](https://courtconnect-t04.malaysiawest.cloudapp.azure.com/) has passed foundation smoke. Record the accepted release commit/tag, role-based smoke results and access instructions for two synthetic accounts after #72.

### Working software video outline

| Target time | Demonstration |
| --- | --- |
| 0:00–0:30 | Product and sample accounts |
| 0:30–2:10 | Register, sign in, search/filter and inspect facility availability (UC-01–04) |
| 2:10–4:30 | Select slots, hold, confirm, view history and cancel (UC-05–08) |
| 4:30–7:20 | Create/update a facility and price, block a slot, change hours or remove a court (UC-09–12) |
| 7:20–9:15 | Enter an in-person booking and show the same schedule in the player view (UC-13); show cancellation notice where exercised |
| 9:15–9:45 | Release URL and end |

Record from the shipped build and verify playback from an accessible link. Use staged fixtures to show each Must feature without waiting for live boundaries.

## 5. Retrospective

Compare actual schedule, effort and scope with the [PA1 plan](../PA1/T04-PA1-ProjectProposal-Plan.docx). Record concrete issues, fixes, what the team would change, how the waterfall process contributed, and what would differ in Scrum. Use actual AI verification examples from the team logs.

## 6. Presentation and demo

Prepare 15–20 slides and 15 minutes of speaking, followed by up to 10 minutes of Q&A. Proposed division for rehearsal:

| Member | Time | Coverage |
| --- | ---: | --- |
| Khoa | 4 min | Problem, users and product position, management overview and live demo setup |
| Trí | 4 min | Requirements, booking consistency and boundaries, test/defect outcomes |
| Vĩ | 4 min | PA3 architecture, ADRs and UI decisions, discovery and player sequence |
| Khôi | 3 min | Account and owner flows as shipped, system automation and retrospective input |

Each member checks their timing and owns the evidence for the part they present.

## 7. AI Usage Log

Use the individual [PA5 AI logs](../../docs/ai-usage/PA5/). Each member supplies the tool, purpose and verification of significant uses. Assemble the final table from confirmed entries.

## Handoff and packaging

- On 18 December, record the release commit/tag, URL, role accounts delivery, CI runs, full test/defect numbers and evidence.
- On 19–20 December, assemble Word and PDF, check the video link and review the report with Trí and Vĩ.
- On 21 December, verify the final PDF and editable source, update this README with the release evidence, and inspect the archive for the agreed source package. Deliver `T04-PA5.pdf` and `T04-PA5-Implementation-Testing-Deployment.docx` together.
