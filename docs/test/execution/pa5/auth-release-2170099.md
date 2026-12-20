# PA5 — Release authentication UI cleanup

Technical release [2170099](https://github.com/buikhoa130406/se-project-t04/commit/21700993aa6c5243aedb2c1258625187c07e7f06), merge of [PR #101](https://github.com/buikhoa130406/se-project-t04/pull/101). The tested source commit `b1dd391` and merge commit have the identical Git tree `646793cca43452c62de81620d3c49f60525a717c`.

## Scope and reason

The registration and login pages still exposed development-only auth controls from the original Auth UI implementation. The sample account buttons activated a browser-local mock mode. Accounts registered in that mode were temporary, and sample tokens were not valid for real booking requests.

- Removed the local sample-data checkbox from registration and login, both mock account buttons, the explanatory mock text and the test-account email placeholder.
- Normal registration/login/profile calls exclusively select the real REST API. Explicit `mock: true` calls remain available to the pre-existing unit tests. The app clears a legacy mock-auth preference and a stale mock-auth session on startup while preserving valid real sessions.
- APIs, migrations, project data and account policy were not changed. The owner UI and its independent development sample mode are outside the two auth pages addressed by this PR.

## Verification

| Check | Result |
| --- | --- |
| ESLint | Pass |
| Vite production build | Pass, `index-CaZcxBDh.js` |
| API unit | 43/43 Pass |
| Web unit | 15/15 Pass, including legacy mock preference/session cleanup |
| Chromium E2E | 18/18 Pass, 0 failure, 0 skip, 0 retry, on production build with isolated PostgreSQL 16.16 |
| Auth flow | No mock controls, real registration HTTP 201, rejected incorrect password HTTP 401, real login HTTP 200, JWT persisted; real owner flows included in regression |
| [GitHub Actions 50577353647](https://github.com/buikhoa130406/se-project-t04/actions/runs/50577353647) | Success, lint/build/unit completed |
| Azure | Verified 10:56 20 December 2026 ICT: release frontend fingerprint, HTTPS 200, API/database ready, HTTP 308, clean login/register pages, legacy mock cleanup, real Player and Owner login and owner schedule. |
| Working software video | 4 min 21 s, 1440×900, one recording scenario passed with no retries on the tested production build and isolated PostgreSQL. Same [Drive file](https://drive.google.com/file/d/1vr5fQivfR1zk0XA2zZAEGfKY7gCXsmLe/view?usp=drivesdk) replaced; MD5 `58c5a428a6852cda9ce8729ea6907fb0` and anyone-with-link Viewer permission verified. Signed-out playback remains to be checked. |
| PA4 consolidated result | 217/218 Must Pass, 0 Fail, TC-326 Not run; 7/9 NFR. Supplementary checks do not artificially change the registry. |

The archive `courtconnect-2170099.tar.gz` has SHA-256 `703d7c4416c0ba1140e09b1c9db6889c48cb3d7bd16863b40136256786fe8dd8`. The promotion script uses the previous `3308e26` deployment, preserves the existing environment and database volume, creates a database backup and retains rollback images.

## Live screenshots and CI

- [Login](evidence/azure-2170099-login.png)
- [Registration](evidence/azure-2170099-register.png)
- [Owner schedule](evidence/azure-2170099-owner-schedule.png)
- [CI summary](evidence/ci-2170099-summary.png) and [CI verify job](evidence/ci-2170099-latest.png)

The recorded scenario passed all 13 UC flows. The final video was trimmed after the last observed notification to remove a redundant closing banner bearing the prior release identifier; no demonstrated scenario was removed. All three TC-326 slots remained AVAILABLE at 10:56 ICT on 20 December. No holds or bookings were created by the public live check.
