# PA5 smoke evidence

Record the candidate commit/tag, public HTTPS URL, fixture version, browser, tester and time with the results. The foundation probe validates the app-to-database connection; the integrated release additionally requires the two role-based flows below.

| Flow | Verification | Evidence or status |
| --- | --- | --- |
| Foundation via web proxy | Built web serves the landing page and proxies `GET /api/v1/health` to Express and PostgreSQL | Local Vite preview returned HTTP 200 for the web page and health endpoint against PostgreSQL 16.16, foundation commit `a7625c2`. |
| Azure foundation, public HTTPS | Request the web page and `/api/v1/health` from outside the VM and check HTTP redirection | Pass on 10 December 2026 at 17:19 ICT from Windows PowerShell, build `8a60bbe`. Web and API returned HTTP 200; API returned `{"status":"ok","database":"ready"}`. HTTP returned 308 to the HTTPS URL. [Candidate](https://courtconnect-t04.malaysiawest.cloudapp.azure.com/) · [Issue #73](https://github.com/buikhoa130406/se-project-t04/issues/73) |
| Player | Find a facility, sign in, hold and confirm, then view booking history (TC-301) | Pending integrated demo build. |
| Owner | Apply a schedule change and verify the player schedule/notice (TC-302), then test a counter booking (TC-319) | Pending integrated demo build. |

Record the integrated release commit/tag and both role checks after the #72 acceptance run. Repeat the public web and API probes after starting the VM for the next integration session.
