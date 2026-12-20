# PA5 Compatibility & Acceptance Matrix (`NFR-01` · `PA5-10`)

> **[Final submitted results · 20 December](final-acceptance-065d8ba.md)** — 217 Pass, 1 Fail (TC-326), 0 Not run. NFR-07 unmet. AC-22 passed on iPhone, NFR-01 inconclusive. All seven tracked defects closed. Earlier results below retain their original scope.

## Historical record

- **Scope:** 39 PA2 Acceptance Criteria (`AC-01`–`AC-39`) × 4 browser/device configurations = **156 planned checks** (PA4 `system-acceptance.md` §2).
- **Rule for Safari (PA4 §2.3 & §2.5.1):** Record exact real Safari version and physical device. Playwright WebKit emulation (`iPhone 13`, `iPad Mini`, `dee49bf`) is recorded separately below as **supplementary evidence**; because no physical macOS/iOS Safari device or Chrome Mobile run was executed before the 18/12 lock, `CM`, `SD`, and `SM` remain **`Not run`** at the historical lock. 19 December Chrome Mobile emulation is recorded below; full real Safari and remaining AC variants are still incomplete.

---

## 1. Test Device & Browser Roster (18 December lock and 19 December retest)

| Code | Configuration | Viewport | Browser & Exact Version | Device / OS | Tester | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `CD` | Chrome Desktop | `1440×900` | Google Chrome `159.0.8154.112` & Playwright Chromium | Windows 11 (local) | Khoa / Trí | **Executed (39 / 39 ACs Pass across reviewed builds, including 19 December retests)** |
| `CM` | Chrome Mobile (emulated) | `390×844` | Google Chrome `159.0.8154.112`, Playwright Pixel 7 profile, touch/mobile enabled | Windows, isolated PostgreSQL 16.16 | Khoa | **58/58 regression tests Pass; partial AC-specific coverage** |
| `SD` | Safari Desktop (real) | `1440×900` | No physical macOS Safari recorded | — | — | **Inconclusive / Not run** |
| `SM` | Safari Mobile (real) | `390×844` | No physical iOS Safari recorded | — | — | **Inconclusive / Not run** |
| `WK-M` *(Supp.)* | Playwright WebKit Mobile Emulation | `390×664` (`iPhone 13`) & `768×1024` (`iPad Mini`) | Playwright `1.66.0` / WebKit `27.2` build `2405` | Windows (emulated touch) | Khoa | **Supplementary Pass (14/14 prior; 20/20 on `9e755aa`)** |

---

## 2. Acceptance Criteria Matrix (`AC-01`–`AC-39`)

| PA2 AC | System TC | CD (reviewed builds incl. `bdff666` / `9e755aa`) | CM | SD | SM | Evidence Link |
| --- | --- | --- | --- | --- | --- | --- |
| AC-01 | TC-301 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `5483b66` (`case-results-release-prep-2026-12-18.csv`) |
| AC-02 | TC-301 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `5483b66` (`TC-018` / `TC-301`) |
| AC-03 | TC-301 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `5483b66` (`TC-018` / `TC-301`) |
| AC-04 | TC-303 | **Pass** | **Pass** ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `5483b66` (`TC-001` / `TC-303`) |
| AC-05 | TC-306 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `5483b66` (`TC-306`) |
| AC-06 | TC-307 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `a6d223f` (`case-results-extra-release-2026-12-18.csv`) |
| AC-07 | TC-308 | **Pass** | **Pass** ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `a6d223f` (`case-results-extra-release-2026-12-18.csv`) |
| AC-08 | TC-309 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `a76eafc` (`case-results-extra-round2-2026-12-18.csv`) |
| AC-09 | TC-304 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `5483b66` (`TC-304`) |
| AC-10 | TC-304 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `5483b66` (`TC-304`) |
| AC-11 | TC-305 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `a6d223f` (`case-results-extra-release-2026-12-18.csv`) |
| AC-12 | TC-301 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `5483b66` (`TC-103` / `TC-301`) |
| AC-13 | TC-301 | **Pass** | **Pass** ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `eebe893` (`automation-results.md` + `5483b66`) |
| AC-14 | TC-310 | **Pass** | **Pass** ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `a76eafc` (`case-results-extra-round2-2026-12-18.csv`) |
| AC-15 | TC-301 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `eebe893` (`automation-results.md` + `5483b66`) |
| AC-16 | TC-301 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `eebe893` (`automation-results.md` + `5483b66`) |
| AC-17 | TC-311 | **Pass** | **Pass** ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `eebe893` (`automation-results.md`) |
| AC-18 | TC-312 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `a6d223f` (Chrome 2-player race) + `ed4031a` (10/10 API/DB) |
| AC-19 | TC-301 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `eebe893` (`automation-results.md` + `5483b66`) |
| AC-20 | TC-313, TC-314 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `eebe893` (`automation-results.md`) + `ed4031a` (`hold-timing.md`) + `a76eafc` (`TC-314`) |
| AC-21 | TC-315 | **Pass** | **Pass** ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | [9e755aa #98 retest](https://github.com/buikhoa130406/se-project-t04/blob/6439cb140bfa99e488813751810f5984d8a9c94e/docs/test/execution/pa5/fix97-2026-12-19.md) |
| AC-22 | TC-316 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `5483b66` (`TC-316`) |
| AC-23 | TC-317 | **Pass** | **Pass** ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | [bdff666 heartbeat-loss and fixed-expiry evidence](https://github.com/buikhoa130406/se-project-t04/blob/0b7d65db6c76fb57b9821444fdfbec59cb4b0d9c/docs/test/execution/pa5/closeout-2026-12-19.md) |
| AC-24 | TC-318 | **Pass** | **Pass** ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | [bdff666 exact server-time/UI boundary](https://github.com/buikhoa130406/se-project-t04/blob/0b7d65db6c76fb57b9821444fdfbec59cb4b0d9c/docs/test/execution/pa5/closeout-2026-12-19.md) |
| AC-25 | TC-319 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `84329c4` (`case-results-owner-boundaries.csv`) |
| AC-26 | TC-320 | **Pass** | **Pass** ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | [bdff666 exact cancellation boundary](https://github.com/buikhoa130406/se-project-t04/blob/0b7d65db6c76fb57b9821444fdfbec59cb4b0d9c/docs/test/execution/pa5/closeout-2026-12-19.md) |
| AC-27 | TC-321 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `a6d223f` (`case-results-extra-release-2026-12-18.csv`) + `ed4031a` |
| AC-28 | TC-302 | **Pass** | Not run | Not run | Not run | `5483b66` (`TC-302`) |
| AC-29 | TC-322 | **Pass** | Not run | Not run | Not run | `84329c4` (`case-results-owner-boundaries.csv`) |
| AC-30 | TC-323 | **Pass** | Not run | Not run | Not run | `84329c4` (`case-results-owner-boundaries.csv`) |
| AC-31 | TC-322 | **Pass** | Not run | Not run | Not run | `84329c4` (`case-results-owner-boundaries.csv`) |
| AC-32 | TC-302, TC-325 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `5483b66` (`TC-302`) + `#72` (`TC-325` source inspection) |
| AC-33 | TC-319 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `84329c4` (`case-results-owner-boundaries.csv`) |
| AC-34 | TC-324 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `a76eafc` (`case-results-extra-round2-2026-12-18.csv`) |
| AC-35 | TC-313 | **Pass** | **Pass** ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `eebe893` (`automation-results.md`) |
| AC-36 | TC-327 | **Pass** | **Pass** ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `a6d223f` (`case-results-extra-release-2026-12-18.csv`) + `ed4031a` |
| AC-37 | TC-311 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `eebe893` (`automation-results.md`) |
| AC-38 | TC-301 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `5483b66` (`TC-301`) |
| AC-39 | TC-313 | **Pass** | Partial ([CM evidence](chrome-mobile-2026-12-19.md)) | Not run | Not run | `eebe893` (`automation-results.md`) + `ed4031a` (`hold-timing.md`) |

---

## 3. Summary & NFR-01 Verdict

- **Primary AC matrix:** 39/39 CD Pass across reviewed builds; 11/39 CM Pass, 24 CM partial supporting checks, 4 CM Not run. Both real Safari configurations remain Not run. **50/156 AC/configuration cells Pass**, with no failed cells claimed. Partial CM evidence does not establish a full AC verdict.
- **Supplementary Mobile WebKit:** 14/14 on prior build; **20/20 Pass** on `9e755aa` (10/10 iPhone 13 + 10/10 iPad Mini, 94.3 seconds), see [#98 evidence](https://github.com/buikhoa130406/se-project-t04/blob/6439cb140bfa99e488813751810f5984d8a9c94e/docs/test/execution/pa5/fix97-2026-12-19.md). Emulation is recorded separately from real Safari.
- **NFR-01 Verdict:** **Inconclusive.** Desktop Chrome coverage complete across reviewed builds; 58/58 Chrome mobile emulation tests passed, but additional AC variants and both real Safari configurations remain incomplete.

## 4. Chrome Mobile emulation, 19 December

[Detailed run and limitations](chrome-mobile-2026-12-19.md). Chrome Mobile profile is permitted under the PA4 configuration. Secondary actor contexts in some multi-session tests use the default desktop viewport; those full multi-actor ACs remain Partial in the CM column. All 58 executed tests passed; those tests are supplementary to the 218 unique Must-case total.
