# PA5 smoke evidence

Record the candidate commit/tag, public HTTPS URL, fixture version, browser, tester and time with the results. The foundation probe validates the app-to-database connection; the integrated release additionally requires the two role-based flows below.

| Flow | Verification | Evidence or status |
| --- | --- | --- |
| Foundation via web proxy | Built web serves the landing page and proxies `GET /api/v1/health` to Express and PostgreSQL | Local Vite preview returned HTTP 200 for the web page and health endpoint against PostgreSQL 16.16, foundation commit `a7625c2`. |
| Azure foundation, public HTTPS | Request the web page and `/api/v1/health` from outside the VM and check HTTP redirection | Pass on 10 December 2026 at 17:19 ICT from Windows PowerShell, build `8a60bbe`. Web and API returned HTTP 200; API returned `{"status":"ok","database":"ready"}`. HTTP returned 308 to the HTTPS URL. [Candidate](https://courtconnect-t04.malaysiawest.cloudapp.azure.com/) · [Issue #73](https://github.com/buikhoa130406/se-project-t04/issues/73) |
| Player | Find a facility, sign in, hold and confirm, then view booking history | Passed on the integrated Azure candidate. The browser showed booking #5 in the confirmation screen and in My bookings. |
| Owner | Sign in as owner, hold and confirm a counter booking, then verify it in the player schedule | Passed on the integrated Azure candidate. The browser showed counter booking #6 and the player grid marked both new bookings as Booked. |

## First integrated Azure candidate

- Build [325fc16](https://github.com/buikhoa130406/se-project-t04/commit/325fc163a0255a003ecb398d2e16808dbfd63896) from `pa5/integration`. The [public demo](https://courtconnect-t04.malaysiawest.cloudapp.azure.com/) uses Compose project `courtconnect-pa5-trial` and Caddy upstream `127.0.0.1:8081`.
- On 14 December 2026 (ICT), Docker reported web, API, and PostgreSQL healthy. PostgreSQL 16.16 applied both migrations and loaded the demo seed. External HTTPS checks returned 200 for the web, login page and health endpoint, with `database: ready`. Plain HTTP redirected to HTTPS with 308.
- Browser runs on 14–15 December 2026 used synthetic player and owner accounts and the deployed API. Player booking #5 was for CourtConnect Center, Court 1, 17:30–18:00 ICT on 18 December. Owner counter booking #6 used Court 2 at the same time. Both slots appeared as Booked and could not be selected again in the player grid.
- This is candidate smoke evidence. The Azure owner check used a normal counter-booking slot. The PA4 exact time boundary and schedule-change variants are exercised separately on the local test database.

Record the release tag and its exact commit after the #72 acceptance run. Repeat the public web and API probes after starting the VM for the next integration session.
