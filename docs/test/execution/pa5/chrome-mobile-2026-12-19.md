# Chrome Mobile emulation regression — 19 December 2026

- Technical SHA: `9e755aadeab2fb16937b1eb604e6b42cd1a6ff60` (PR #98). Google Chrome 159.0.8154.112, Playwright Pixel 7 descriptor overridden to CSS viewport 390×844, browserName chromium, channel chrome, mobile and touch enabled. Isolated PostgreSQL 16.16 and authoritative server clock when required.
- 44/44 Playwright cases passed, 168.621 s wall-clock. Includes core booking and expiry, 3 Back regressions, UI/role checks, source authorization, notifications and owner workflows.
- 14/14 controlled-clock cases passed, 66.854 s wall-clock. Includes Cancel/Back/change-selection independent fixtures, whole-hold expiry, disconnection/closure/fallback, exact 60 vs 59 minute booking and 3h vs 2h59m cancellation boundaries.
- Total 58/58 executed checks, 0 failed, 0 flakes, no retries.
- The main page was mobile emulated. Some secondary actor contexts (P2) in shared booking tests use the default viewport, and several ACs require additional independently observable variants. Only 11 ACs have sufficient explicit CM evidence for a complete Pass here; 24 are Partial, four Not run. Both actual Safari configurations remain incomplete. The 218 Must registry remains 217 Pass, 0 Fail, TC-326 Not run. NFR-01 Inconclusive.

## Reproducibility

- [44-case outcomes](evidence/chrome-mobile-44-results.txt)
- [14-case outcomes](evidence/chrome-mobile-controlled-14-results.txt)
- [Mobile config](evidence/playwright.chrome-mobile.config.js.txt)
- [Controlled config](evidence/playwright.chrome-mobile-controlled.config.js.txt)

The existing isolated run scripts executed real web/API behavior; no Azure production data was edited.
