# PA5 Defect Log & Retest Tracking (`PA5-10` · Issue #72)

- **Tracking System:** GitHub Issues in `buikhoa130406/se-project-t04` (labels: `defect` + `severity:critical|high|medium|low`)
- **Lifecycle (PA4 §2.7):** `New` → `Confirmed` → `In progress` → `Fixed` → `Verified` → `Closed` (or `Rejected` with rationale)
- **Exit Rule:** **0 open Critical or High defects** before final lock (`18/12/2026 16:00`).

---

## 1. Defect Summary

| Severity | Total Opened | Open | Fixed (Pending Retest) | Verified / Closed | Rejected |
| --- | ---: | ---: | ---: | ---: | ---: |
| Critical | 0 | 0 | 0 | 0 | 0 |
| High | 0 | 0 | 0 | 0 | 0 |
| Medium | 0 | 0 | 0 | 0 | 0 |
| Low | 0 | 0 | 0 | 0 | 0 |
| **Total** | **0** | **0** | **0** | **0** | **0** |

---

## 2. Defect Register

| Defect ID / Issue | TC ID(s) | Module | Summary | Severity | Priority | Assignee | Status | Found Build | Fix PR | Retest Build & Result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| *(No defects logged yet — record as execution runs begin)* | — | — | — | — | — | — | — | — | — | — |

---

## 3. Standard Defect Issue Template

When opening a defect Issue on GitHub, include:

```markdown
- **Related TC(s):** TC-xxx
- **Severity / Priority:** Critical | High | Medium | Low
- **Environment / Build:** commit `<sha>`, PostgreSQL 16, browser/OS
- **Fixture / Seed:** `npm run db:reset:test` (or custom steps)
- **Steps to Reproduce:**
  1. ...
  2. ...
- **Expected Result:** (cite PA2/PA3/PA4 requirement)
- **Actual Result:** (exact HTTP status, error code, DB rows, screenshot/log)
- **Assignee & Target Retest:** `@username`, before `<date/time>`
```
