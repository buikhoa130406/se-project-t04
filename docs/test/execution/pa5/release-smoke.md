# PA5 smoke evidence

Record the candidate commit/tag, public HTTPS URL, fixture version, browser, tester and time with the results. The foundation probe validates the app-to-database connection; the integrated release additionally requires the two role-based flows below.

| Flow | Verification | Evidence or status |
| --- | --- | --- |
| Foundation via web proxy | Built web serves the landing page and proxies `GET /api/v1/health` to Express and PostgreSQL | Local Vite preview returned HTTP 200 for the web page and health endpoint against PostgreSQL 16.16, foundation commit `a7625c2`. |
| Player | Find a facility, sign in, hold and confirm, then view booking history (TC-301) | Pending integrated demo build. |
| Owner | Apply a schedule change and verify the player schedule/notice (TC-302), then test a counter booking (TC-319) | Pending integrated demo build. |

The public release URL and role checks are recorded after the #72 acceptance run.

The local smoke used Vite preview. The Compose/Nginx image and public HTTPS endpoint still need validation on the assigned Linux host.
