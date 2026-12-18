# PA5 Compatibility & Acceptance Matrix (`NFR-01` · `PA5-10`)

- **Scope:** 39 PA2 Acceptance Criteria (`AC-01`–`AC-39`) × 4 browser/device configurations = **156 planned checks** (PA4 `system-acceptance.md` §2).
- **Rule for Safari (PA4 §2.3 & §2.5.1):** Record exact real Safari version and physical device. Because no physical macOS/iOS Safari device or mobile Chrome run was recorded before the 18/12 lock, `CM`, `SD`, and `SM` remain **`Not run`** and **NFR-01 is marked `Inconclusive` for Safari & mobile**.

---

## 1. Test Device & Browser Roster (2026-12-18 Lock)

| Code | Configuration | Viewport | Browser & Exact Version | Device / OS | Tester | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `CD` | Chrome Desktop | `1440×900` | Google Chrome `159.0.8154.112` & Playwright Chromium | Windows 11 (local) | Khoa / Trí | **Executed (26 / 39 ACs Pass)** |
| `CM` | Chrome Mobile | `390×844` | Not executed | — | — | Not run |
| `SD` | Safari Desktop (real) | `1440×900` | No physical macOS Safari recorded | — | — | **Inconclusive / Not run** |
| `SM` | Safari Mobile (real) | `390×844` | No physical iOS Safari recorded | — | — | **Inconclusive / Not run** |

---

## 2. Acceptance Criteria Matrix (`AC-01`–`AC-39`)

| PA2 AC | System TC | CD (`eebe893` / `84329c4`) | CM | SD | SM | Evidence Link |
| --- | --- | --- | --- | --- | --- | --- |
| AC-01 | TC-301 | **Pass** | Not run | Not run | Not run | `5483b66` (`case-results-release-prep-2026-12-18.csv`) |
| AC-02 | TC-301 | **Pass** | Not run | Not run | Not run | `5483b66` (`TC-018` / `TC-301`) |
| AC-03 | TC-301 | **Pass** | Not run | Not run | Not run | `5483b66` (`TC-018` / `TC-301`) |
| AC-04 | TC-303 | **Pass** | Not run | Not run | Not run | `5483b66` (`TC-001` / `TC-303`) |
| AC-05 | TC-306 | **Pass** | Not run | Not run | Not run | `5483b66` (`TC-306`) |
| AC-06 | TC-307 | Not run | Not run | Not run | Not run | API verified (`eebe893`); browser pending |
| AC-07 | TC-308 | Not run | Not run | Not run | Not run | API verified (`eebe893`); browser pending |
| AC-08 | TC-309 | Not run | Not run | Not run | Not run | — |
| AC-09 | TC-304 | **Pass** | Not run | Not run | Not run | `5483b66` (`TC-304`) |
| AC-10 | TC-304 | **Pass** | Not run | Not run | Not run | `5483b66` (`TC-304`) |
| AC-11 | TC-305 | Not run | Not run | Not run | Not run | — |
| AC-12 | TC-301 | **Pass** | Not run | Not run | Not run | `5483b66` (`TC-103` / `TC-301`) |
| AC-13 | TC-301 | **Pass** | Not run | Not run | Not run | `eebe893` (`automation-results.md` + `5483b66`) |
| AC-14 | TC-310 | Not run | Not run | Not run | Not run | API/DB verified (`ed4031a`); browser pending |
| AC-15 | TC-301 | **Pass** | Not run | Not run | Not run | `eebe893` (`automation-results.md` + `5483b66`) |
| AC-16 | TC-301 | **Pass** | Not run | Not run | Not run | `eebe893` (`automation-results.md` + `5483b66`) |
| AC-17 | TC-311 | **Pass** | Not run | Not run | Not run | `eebe893` (`automation-results.md`) |
| AC-18 | TC-312 | Not run | Not run | Not run | Not run | API/DB 10/10 races Pass (`ed4031a`); browser pending |
| AC-19 | TC-301 | **Pass** | Not run | Not run | Not run | `eebe893` (`automation-results.md` + `5483b66`) |
| AC-20 | TC-313, TC-314 | **Pass** | Not run | Not run | Not run | `eebe893` (`automation-results.md`) + `ed4031a` (`hold-timing.md`) |
| AC-21 | TC-315 | Not run | Not run | Not run | Not run | — |
| AC-22 | TC-316 | **Pass** | Not run | Not run | Not run | `5483b66` (`TC-316`) |
| AC-23 | TC-317 | Not run | Not run | Not run | Not run | — |
| AC-24 | TC-318 | Not run | Not run | Not run | Not run | API/DB verified (`ed4031a`); browser pending |
| AC-25 | TC-319 | **Pass** | Not run | Not run | Not run | `84329c4` (`case-results-owner-boundaries.csv`) |
| AC-26 | TC-320 | Not run | Not run | Not run | Not run | API/DB verified (`ed4031a`); browser pending |
| AC-27 | TC-321 | Not run | Not run | Not run | Not run | API/DB verified (`ed4031a`); browser pending |
| AC-28 | TC-302 | **Pass** | Not run | Not run | Not run | `5483b66` (`TC-302`) |
| AC-29 | TC-322 | **Pass** | Not run | Not run | Not run | `84329c4` (`case-results-owner-boundaries.csv`) |
| AC-30 | TC-323 | **Pass** | Not run | Not run | Not run | `84329c4` (`case-results-owner-boundaries.csv`) |
| AC-31 | TC-322 | **Pass** | Not run | Not run | Not run | `84329c4` (`case-results-owner-boundaries.csv`) |
| AC-32 | TC-302, TC-325 | **Pass** | Not run | Not run | Not run | `5483b66` (`TC-302` in-app notice) |
| AC-33 | TC-319 | **Pass** | Not run | Not run | Not run | `84329c4` (`case-results-owner-boundaries.csv`) |
| AC-34 | TC-324 | Not run | Not run | Not run | Not run | — |
| AC-35 | TC-313 | **Pass** | Not run | Not run | Not run | `eebe893` (`automation-results.md`) |
| AC-36 | TC-327 | Not run | Not run | Not run | Not run | API/DB verified (`ed4031a`); browser pending |
| AC-37 | TC-311 | **Pass** | Not run | Not run | Not run | `eebe893` (`automation-results.md`) |
| AC-38 | TC-301 | **Pass** | Not run | Not run | Not run | `5483b66` (`TC-301`) |
| AC-39 | TC-313 | **Pass** | Not run | Not run | Not run | `eebe893` (`automation-results.md`) + `ed4031a` (`hold-timing.md`) |

---

## 3. Summary & NFR-01 Verdict

- **Passed / Executed / Planned:** **`26 / 26 / 156`** (`26 / 39` on Desktop Chrome `CD`; `0 / 39` on `CM`, `SD`, `SM`)
- **NFR-01 Verdict:** **`Inconclusive` (Desktop Chrome partially verified 26/39 ACs with 0 failures; real Safari Desktop/Mobile and Chrome Mobile not executed before 18/12 lock)**
