# PA4 Design Review

Repository evidence reviewed on 5 December 2026 (Vietnam time). This entry records asynchronous pull request reviews and a traceability check.

## Reviewed handovers

| Issue and deliverable | Contributor | Current evidence | Peer review and action |
| --- | --- | --- | --- |
| [#43 Test Plan](https://github.com/buikhoa130406/se-project-t04/issues/43) | Nguyễn Minh Trí | [Test Plan](https://github.com/buikhoa130406/se-project-t04/blob/44c46709d9d4f73ed125beedde7746e90338f6df/docs/test/test-plan.md) · [PR #54](https://github.com/buikhoa130406/se-project-t04/pull/54) | NFR-06 is stated per endpoint. Review of current commit pending. [Previous approval](https://github.com/buikhoa130406/se-project-t04/pull/54#pullrequestreview-6204413370). |
| [#44 Booking and Hold](https://github.com/buikhoa130406/se-project-t04/issues/44) | Nguyễn Minh Trí | [72 cases and 7 detailed specifications](https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md) | Approved by [buikhoa130406](https://github.com/buikhoa130406/se-project-t04/pull/55#pullrequestreview-6203615959), [Lysivi2005](https://github.com/buikhoa130406/se-project-t04/pull/55#pullrequestreview-6204350157). |
| [#46 Account and Facility Discovery](https://github.com/buikhoa130406/se-project-t04/issues/46) | Nguyễn Minh Trí (Account), Lý Sĩ Vĩ (Discovery and integration) | [44 cases and 4 detailed specifications](https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md) · [Account contribution review #59](https://github.com/buikhoa130406/se-project-t04/pull/59#pullrequestreview-6203786217) | Integrated version approved by [buikhoa130406](https://github.com/buikhoa130406/se-project-t04/pull/58#pullrequestreview-6203312021), [nmt1206](https://github.com/buikhoa130406/se-project-t04/pull/58#pullrequestreview-6204403149). |
| [#47 Owner Management and Schedule](https://github.com/buikhoa130406/se-project-t04/issues/47) | Lý Sĩ Vĩ | [75 cases and 7 detailed specifications](https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md) | Approved by [buikhoa130406](https://github.com/buikhoa130406/se-project-t04/pull/52#pullrequestreview-6201294480), [nmt1206](https://github.com/buikhoa130406/se-project-t04/pull/52#pullrequestreview-6204458263). |
| [#48 System and Acceptance](https://github.com/buikhoa130406/se-project-t04/issues/48) | Bùi Nguyễn Đăng Khoa | [27 cases and 2 detailed specifications](https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md) | Approved by [Lysivi2005](https://github.com/buikhoa130406/se-project-t04/pull/56#pullrequestreview-6200256902), [nmt1206](https://github.com/buikhoa130406/se-project-t04/pull/56#pullrequestreview-6204417454). |
| PA4 AI usage evidence | Contributors | [Vĩ’s log](https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/ai-usage/PA4/24127587-vi.md), [Trí’s log](https://github.com/buikhoa130406/se-project-t04/blob/2f126e121856edd824e0d7d5288b09955543c076/docs/ai-usage/PA4/24127569_TRI.md), [Khoa’s log](https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/ai-usage/PA4/24127421-khoa.md) | One current file per contributor in the reviewed inputs. Trí’s log contents are included from #57; the repository file naming follow-up remains attached to his PR. |

## Consistency findings and handoff

| Area | Finding and disposition | Owner / follow-up |
| --- | --- | --- |
| Scope and IDs | 218 unique IDs in the four assigned ranges and 20 detailed specifications. The new PA4 matrix links 57 FR/NFR/BR rows, 13 Must UCs and 39 ACs to existing case evidence. | Khoa prepared the matrix. Trí reviews the mapping and coverage on #45. |
| Acceptance browser matrix | 39 criteria × four configurations. All 156 entries remain planned. The browser matrix covers NFR-01 and distinguishes real Safari evidence from WebKit. | Khoa supplies the matrix. Browser execution belongs to PA5. |
| Search and availability performance | Test Plan and Discovery specify independent endpoint P95 and 100 requests per endpoint under 50 concurrent users. | Trí and Vĩ confirm the same parameters in the compiled text. |
| Hold expiry reporting | TC-137 treats an unfinished release past 5 s as a failure. Record each incomplete release separately as > 5 s and identify which observed durations contribute to max/P95. | Trí owns Booking. Khoa carries the clarified reporting rule into #49. |
| Account to system references | TC-018, TC-040, TC-044 and TC-050 now exist in the reviewed integrated source. Use them for the supporting references in the acceptance set. | Khoa reconciles the references for #49. |
| Evidence and ownership | The design uses independent synthetic fixtures and describes expected results. The PA4 report records contributions of Khôi (0%), Khoa (27%), Trí (35%), and Vĩ (38%). | Trí and Vĩ reviewed the [PA4 report (PR #61)](https://github.com/buikhoa130406/se-project-t04/pull/61). The report includes contribution evidence and AI usage. |

The 30 November review checkpoint is described in [Issue #45](https://github.com/buikhoa130406/se-project-t04/issues/45). The evidence for this handover is the published work and the linked asynchronous reviews.

## AI assistance for this update

Khoa used OpenAI Codex to check the pinned input versions, associate case IDs with the submitted requirement identifiers, compare coverage and review evidence, and prepare this traceability handoff. The case catalog, baseline IDs, browser matrix and repository review records were checked directly. All validation here concerns test design, document structure and references.
