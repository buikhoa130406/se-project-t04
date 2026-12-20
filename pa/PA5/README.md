# T04 CourtConnect — PA5 submission record

**Submitted on Moodle · 20 December 2026.** [Issue #74](https://github.com/buikhoa130406/se-project-t04/issues/74). Moodle deadline: 22 December 2026.

## Technical release and evidence

- Application release: [`065d8ba`](https://github.com/buikhoa130406/se-project-t04/commit/065d8ba4003b170bacd3b0cc1ff8cc7c46130010). PR #98 fixed browser Back, #100 corrected customer-facing UI labels and #101 removed development auth controls from registration/login and #102 synchronized the search navigation with the existing session. Subsequent documentation commits preserve the deployed application.
- [Public HTTPS demo](https://courtconnect-t04.malaysiawest.cloudapp.azure.com/), Azure Ubuntu VM, Docker Compose (web/API/PostgreSQL), Caddy. Both synthetic roles verified. Teaching staff test account details are in the submission report.
- [Release notes](../../docs/deployment/PA5-RELEASE-NOTES.md), [deployment guide](../../docs/deployment/PA5-DEPLOYMENT.md), [repository README](../../README.md).
- [Earlier Azure release and live Back retest](../../docs/test/execution/pa5/azure-fix97-2026-12-19.md): three healthy containers, HTTPS and API HTTP 200, HTTP-to-HTTPS 308, two live #97 Back variants Pass. Seven recorded defects closed. [Prior Azure authentication verification](../../docs/test/execution/pa5/auth-release-2170099.md) and [current discovery verification](../../docs/test/execution/pa5/discovery-nav-065d8ba.md): real authentication, correct navigation, HTTPS and API/database passed.
- [Acceptance report](../../docs/test/execution/pa5/execution-summary.md), [defect register](../../docs/test/execution/pa5/defects.md), [compatibility](../../docs/test/execution/pa5/compatibility.md), [CI run 50581530514](https://github.com/buikhoa130406/se-project-t04/actions/runs/50581530514).

## Submitted materials

- [Report (PDF)](T04-PA5.pdf) · [Editable report (Word)](T04-PA5-Implementation-Testing-Deployment.docx)
- [Source tag](https://github.com/buikhoa130406/se-project-t04/tree/pa5-065d8ba) · [Working software video, 4:32](https://drive.google.com/file/d/1vr5fQivfR1zk0XA2zZAEGfKY7gCXsmLe/view)
- [Presentation and rehearsal materials](https://github.com/buikhoa130406/se-project-t04/tree/0cb03a1f0ee35e948b184d562867ad26907a2460/docs/management/pa5-presentation). Only the slides were submitted. The script and Q&A are for rehearsal.
- [Final acceptance](../../docs/test/execution/pa5/final-acceptance-065d8ba.md) · [Case registry](../../docs/test/execution/pa5/T04-PA5-Case-Results.csv). 217 Pass, 1 Fail (TC-326), 0 Not run. 7/9 NFRs met. NFR-01 inconclusive, NFR-07 unmet.
- Confirmed contribution — Khôi 0%, Khoa 45%, Trí 30%, Vĩ 25%. [AI usage records](../../docs/ai-usage/PA5/) may include later repository maintenance.

Submitted 04.zip · 16,152,184 bytes · SHA-256 **4b42dd691669a0dcde91a6b5739a368ce3aaa788271db28a84953314f34f6e5c**. The archive and individual participants’ media are excluded from this branch.
