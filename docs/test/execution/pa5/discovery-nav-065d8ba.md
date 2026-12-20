# PA5 — Discovery navigation reflects the authenticated session

Technical release [065d8ba](https://github.com/buikhoa130406/se-project-t04/commit/065d8ba4003b170bacd3b0cc1ff8cc7c46130010), merge of [PR #102](https://github.com/buikhoa130406/se-project-t04/pull/102). Tested source `af3cd7a` and the merge commit share Git tree `266dbbf62ac845c73f0fb129af48a60dc49cb40c`.

## Scope and reproduction

On Azure release `2170099`, a signed-in Player navigating from Home to facility search saw a hard-coded “Đăng nhập” link. Live checks confirmed the JWT was unchanged; authenticated GET `/auth/me`, `/holds/active` and `/bookings` all returned HTTP 200. Court selection retained the booking and notification navigation. The displayed link was misleading.

PR #102 uses the existing authentication session and change subscription on `FacilitySearchPage`. A guest sees “Đăng nhập”; a signed-in user sees “Đăng xuất”. The logout action uses the existing `clearAuthSession` operation. Searching and selecting a court retain the current session. API contracts, database schema and existing data are unchanged.

## Verification

| Check | Result |
| --- | --- |
| ESLint, Vite production build | Pass; `index-DvU_mJ5y.js` |
| API/web unit tests | 43/43 API and 15/15 web, 58 total Pass |
| Chromium E2E | 19/19 Pass with isolated PostgreSQL 16.16 and production build, 0 fail/skip/retry |
| Added regression | Guest → real login → Home → search → selection retains the same JWT; authentication returns 200; explicit logout restores the guest header and clears the token/user |
| [GitHub CI 50581530514](https://github.com/buikhoa130406/se-project-t04/actions/runs/50581530514) | Success |
| Azure verification | Verified 11:40 20 December 2026 ICT: HTTPS 200, database ready, HTTP 308, guest/signed-in search headers correct, real JWT unchanged through selection, auth/me/holds/bookings HTTP 200, explicit logout restores guest. All three TC-326 account logins and slot checks performed. |
| Recording | 4 min 32 s, 1440×900, 1/1 recording scenario passed without retries on the same production build. Replaced [Drive file](https://drive.google.com/file/d/1vr5fQivfR1zk0XA2zZAEGfKY7gCXsmLe/view?usp=drivesdk); checksum `91a32cd27086e89394f1242620dd7c6e`, same file ID and Viewer permission verified. Signed-out playback pending. |
| PA4 | Consolidated historical count 217/218 Pass, 0 Fail, TC-326 Not run, NFR 7/9 |

Archive SHA-256 `f949f8c87a087df0b0ca1915febdc84bc7bf64366908c98d86d0d43597a6cdbc`. Promotion reuses the existing `2170099` data/environment, saves database backup and retained rollback images.

## Live and CI evidence

- [Guest search](evidence/azure-065d8ba-search-guest.png)
- [Signed-in search](evidence/azure-065d8ba-search-signed-in.png)
- [Booking selection](evidence/azure-065d8ba-booking-selection.png)
- [After deliberate logout](evidence/azure-065d8ba-after-logout.png)
- [CI summary](evidence/ci-065d8ba-summary.png) and [CI verify](evidence/ci-065d8ba-latest.png)

The first promotion attempt stopped at archive validation because the deployment script had two transposed checksum characters. The script checksum was regenerated from the archive itself, then the operator reran promotion. No database operation was performed by the rejected attempt.
