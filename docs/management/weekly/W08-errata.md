# W08 Status Report — Errata & Reconciliation Note (PR #83)

> **Policy:** The original `docs/management/weekly/W08-status.docx` committed in integration history is preserved unchanged. This separate errata note reconciles the W08 cutoff metrics (`12/12/2026 23:59 ICT`, `main` at `83261a2`) against the reconciled W06/W07 baseline (`#53`, `#62`, `main` at `92f478f`).

## 1. Reconciled Metrics (`07/12–12/12/2026 23:59 ICT`, `main`: `92f478f` → `83261a2`)

| Metric | Original W08 (`W08-status.docx`) | Reconciled W08 | Verification Basis |
| --- | --- | --- | --- |
| **Completed Tasks** | `9` / `31` | **`9` / `34`** | 8 PA4 issues closed (`#43–#49`, `#51`) + 1 PA5 planning task (`09/12`), chained from reconciled W06/W07 total **`25`** (`#53`, `#62`) → `25 + 9 = 34`. |
| **Commits on `main`** | `11` / `46` | **`42` / `71`** | `git rev-list --count 92f478f..83261a2 = 42` new commits; `git rev-list --count 83261a2 = 71` total commits (original `11/46` omitted source branch commits and used the report-branch SHA `02b0f71` instead of `main` `92f478f`). |
| **Merged PRs (into `main`)** | `8` / `16` | **`8` / `16`** | Confirmed via `git log --first-parent --merges --oneline 92f478f..83261a2` (`#52`, `#54–#58`, `#60`, `#61` merged on `07/12` and `09/12`). |
| **Open Bugs (PA5)** | `0` / `0` | **`0` / `0`** | Unchanged. |

## 2. Additional PA5 Handover PRs Opened by `12/12/2026 23:59 ICT`

In addition to PRs `#75–#80` listed in `W08-status.docx`, the following PA5 PRs were opened as initial/draft handovers by the W08 cutoff (none counted as Done solely by opening a PR):

- **PR `#81`** (`feat(pa5-04): add facility discovery and availability`) — opened `11/12/2026` (draft/review handover).
- **PR `#82`** (`feat(pa5-06): implement player booking screens`) — opened `11/12/2026` (draft/review handover).
- **PR `#84`** (`feat(pa5-05): implement hold and booking services`) — opened `12/12/2026 23:10 ICT` (initial handover).
- **PR `#85`** (`feat(pa5-10): record test execution and defects`) — opened `12/12/2026 23:59:41 ICT` (within minute `23:59`, initial template/matrix handover).
