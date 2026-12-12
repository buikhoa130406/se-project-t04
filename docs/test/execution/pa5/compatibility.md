# PA5 Compatibility & Acceptance Matrix (`NFR-01` · `PA5-10`)

- **Scope:** 39 PA2 Acceptance Criteria (`AC-01`–`AC-39`) × 4 browser/device configurations = **156 planned checks** (PA4 `system-acceptance.md` §2).
- **Rule for Safari (PA4 §2.3 & §2.5.1):** Record exact real Safari version and physical device. Playwright WebKit may be used only as supporting aid; if no real Safari device executes the checks, mark NFR-01 **inconclusive for Safari**.

---

## 1. Test Device & Browser Roster (Finalize before 12/12/2026)

| Code | Configuration | Viewport | Browser & Exact Version | Device / OS | Tester | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `CD` | Chrome Desktop | `1440×900` | TBD | TBD | TBD | Pending confirmation |
| `CM` | Chrome Mobile | `390×844` | TBD | TBD | TBD | Pending confirmation |
| `SD` | Safari Desktop (real) | `1440×900` | TBD | macOS (TBD) | TBD | Pending confirmation |
| `SM` | Safari Mobile (real) | `390×844` | TBD | iOS (TBD) | TBD | Pending confirmation |

---

## 2. Acceptance Criteria Matrix (`AC-01`–`AC-39`)

Status values: `Not run` | `Pass` | `Fail` | `Blocked` | `Inconclusive`. Attach evidence link (screenshot/log/CI) per row.

| PA2 AC | System TC | CD | CM | SD | SM | Evidence / Defect Link |
| --- | --- | --- | --- | --- | --- | --- |
| AC-01 | TC-301 | Not run | Not run | Not run | Not run | — |
| AC-02 | TC-301 | Not run | Not run | Not run | Not run | — |
| AC-03 | TC-301 | Not run | Not run | Not run | Not run | — |
| AC-04 | TC-303 | Not run | Not run | Not run | Not run | — |
| AC-05 | TC-306 | Not run | Not run | Not run | Not run | — |
| AC-06 | TC-307 | Not run | Not run | Not run | Not run | — |
| AC-07 | TC-308 | Not run | Not run | Not run | Not run | — |
| AC-08 | TC-309 | Not run | Not run | Not run | Not run | — |
| AC-09 | TC-304 | Not run | Not run | Not run | Not run | — |
| AC-10 | TC-304 | Not run | Not run | Not run | Not run | — |
| AC-11 | TC-305 | Not run | Not run | Not run | Not run | — |
| AC-12 | TC-301 | Not run | Not run | Not run | Not run | — |
| AC-13 | TC-301 | Not run | Not run | Not run | Not run | — |
| AC-14 | TC-310 | Not run | Not run | Not run | Not run | — |
| AC-15 | TC-301 | Not run | Not run | Not run | Not run | — |
| AC-16 | TC-301 | Not run | Not run | Not run | Not run | — |
| AC-17 | TC-311 | Not run | Not run | Not run | Not run | — |
| AC-18 | TC-312 | Not run | Not run | Not run | Not run | — |
| AC-19 | TC-301 | Not run | Not run | Not run | Not run | — |
| AC-20 | TC-313, TC-314 | Not run | Not run | Not run | Not run | — |
| AC-21 | TC-315 | Not run | Not run | Not run | Not run | — |
| AC-22 | TC-316 | Not run | Not run | Not run | Not run | — |
| AC-23 | TC-317 | Not run | Not run | Not run | Not run | — |
| AC-24 | TC-318 | Not run | Not run | Not run | Not run | — |
| AC-25 | TC-319 | Not run | Not run | Not run | Not run | — |
| AC-26 | TC-320 | Not run | Not run | Not run | Not run | — |
| AC-27 | TC-321 | Not run | Not run | Not run | Not run | — |
| AC-28 | TC-302 | Not run | Not run | Not run | Not run | — |
| AC-29 | TC-322 | Not run | Not run | Not run | Not run | — |
| AC-30 | TC-323 | Not run | Not run | Not run | Not run | — |
| AC-31 | TC-322 | Not run | Not run | Not run | Not run | — |
| AC-32 | TC-302, TC-325 | Not run | Not run | Not run | Not run | — |
| AC-33 | TC-319 | Not run | Not run | Not run | Not run | — |
| AC-34 | TC-324 | Not run | Not run | Not run | Not run | — |
| AC-35 | TC-313 | Not run | Not run | Not run | Not run | — |
| AC-36 | TC-327 | Not run | Not run | Not run | Not run | — |
| AC-37 | TC-311 | Not run | Not run | Not run | Not run | — |
| AC-38 | TC-301 | Not run | Not run | Not run | Not run | — |
| AC-39 | TC-313 | Not run | Not run | Not run | Not run | — |

---

## 3. Summary & NFR-01 Verdict

- **Passed / Executed / Planned:** `0 / 0 / 156`
- **NFR-01 Verdict:** `Pending`
