# CourtConnect T04 — final presentation rehearsal script

**PA5 working draft, 19 December 2026.** English speaking script for the 18-slide deck. Total 15 minutes including a 95-second live demo, followed by up to 10 minutes Q&A. Current closeout: 217/218 Pass, 0 Fail, 1 Not run (TC-326), 7/9 NFR. Technical release 065d8ba deployed on Azure. Synchronize the deck before export.

| Speaker | Slides | Time | Scope |
| --- | --- | --- | --- |
| Khoa | 1–4, 17–18 | 5:00 | Product, project management, deployment, demo |
| Trí | 5–12 | 6:30 | Requirements, design, data, booking service and acceptance |
| Vĩ | 13–16 | 3:30 | Interface, load, remaining NFR and retrospective |
| Total | 18 | 15:00 | Each participant has at least two minutes in the proposed allocation |

The proposed allocation covers the three contributing members. Instructor permission for the fourth member to omit speaking has not yet been obtained. If the exception is denied, revise the timing so every member speaks for at least two minutes within the 15-minute limit.

## Contingency allocation if four members must speak

Use the same 18 slides and unchanged 15-minute timeline. If the instructor requires all four members to present and Khôi participates, transfer slides 5–7 (2:45–5:15) to Khôi. He can explain the team's documented requirements and design without claiming authorship of implementation. Trí retains slides 8–12. Update the slide footers and speaker notes after the team chooses this allocation.

| Speaker | Slides | Time |
| --- | --- | --- |
| Khoa | 1–4, 17–18 | 5:00 |
| Khôi | 5–7 | 2:30 |
| Trí | 8–12 | 4:00 |
| Vĩ | 13–16 | 3:30 |
| Total | 18 | 15:00 |

## Khoa — introduction and management (0:00–2:45)

**Slide 1, 0:00–0:30**

“Good morning. We are Team T04, and our project is CourtConnect, a web application for sports court reservations. Our goal is to let players and facility owners work with the same schedule, so a time slot cannot be booked twice. Today we will explain our requirements, implementation, testing and deployment, followed by a short demonstration. This is the application we deployed on Azure.”

**Slide 2, 0:30–1:10**

“Our target users are people looking for sports courts and the owners who operate those facilities. players need to see which courts are available, compare prices and reserve an eligible time. Owners need to manage prices, operating hours and bookings made in person. CourtConnect addresses both needs through a shared schedule. We kept the scope appropriate for this course. Features such as payment and external notification channels were outside our required baseline.”

**Slide 3, 1:10–1:50**

“We divided work using GitHub issues and pull requests. I coordinated integration, implemented the authentication and owner APIs, schedule and counter interfaces, and prepared deployment. Trí worked on PostgreSQL, booking services, automated testing and acceptance. Vĩ implemented discovery and player and owner interfaces, with additional automation and load tests. The original allocation included Khôi's account, owner UI and automation tasks. At our December 12 checkpoint the relevant runnable handovers were missing, so the remaining work was reassigned as agreed.”

**Slide 4, 1:50–2:45**

“The project follows a waterfall process with V-model test planning. PA2 defined requirements, PA3 defined design and PA4 established the test plan before implementation. In PA5, we planned an integrated candidate on December 15, a technical release on December 18, and report preparation before the Moodle deadline on December 22. Late dependencies and reassignment reduced the testing buffer. We integrated reviewed PRs in batches on a separate branch, so the individual changes and defects could be traced. We deployed our technical build on December 18. The remaining acceptance evidence was tracked separately. Now Trí will introduce the team's requirements and design choices.”

## Trí — requirements and design (2:45–5:15)

**Slide 5, 2:45–3:35**

“The requirements define thirteen Must-have use cases. Public visitors can search for facilities and view available courts. Players register, sign in, select time slots, hold them, confirm a booking, view booking history and notifications, and cancel an eligible booking. Facility owners manage the facilities and courts they own, update prices, block slots, change operating hours, and accept bookings at the counter. The key interaction between these actors is the common court schedule. A confirmed booking or block must be reflected when the other role reloads the schedule.”

**Slide 6, 3:35–4:25**

“Several business rules protect that schedule. A player selects thirty-minute slots and normally must proceed at least sixty minutes before their start. A hold gives the customer five minutes to confirm. Expired holds cannot be confirmed and their slots must be released within five seconds. Player cancellation has a three-hour boundary, and owner schedule changes have their own twenty-four-hour restriction when affecting reservations. Authorization checks are also required, because a player can only manage their own reservations and an owner can only change the facilities they own.”

**Slide 7, 4:25–5:15**

“The PA3 design records three architectural decisions. ADR-001 proposes one React web client, one modular Express API and PostgreSQL, suitable for the shared schedule. ADR-002 describes atomic reservations and database overlap prevention. ADR-003 specifies server-side authentication, roles and resource ownership. These decisions reflect the core booking risks. I will now explain how the team implemented and tested them.”

## Trí — implementation and testing (5:15–9:15)

**Slide 8, 5:15–6:00**

“The database uses a common schedule entry table for holds, confirmed bookings and blocks. In a reservation transaction, the service validates the whole selection, locks the relevant courts in a consistent order, then writes all time ranges atomically. PostgreSQL uses a partial GiST exclusion constraint for active ranges, so overlapping active entries cannot coexist. If a competing request conflicts, it fails and the transaction rolls back. The application therefore avoids partial reservations when a customer selects several courts. We tested synchronized competing requests to verify this behavior.”

**Slide 9, 6:00–6:45**

“The five-minute expiry is persisted in the database. The interface displays a countdown, but the server checks expiry before confirmation. The release worker clears the occupied schedule entries. In our additional verification, an expired hold still marked active rejected confirmation with HTTP 409 and released in 526 milliseconds. A restart preserved the expiry and released the hold in 243 milliseconds. The role checks and ownership rules are applied at the API. Passwords are stored as bcrypt hashes, and idempotency protects repeated state-changing requests.”

**Slide 10, 6:45–7:40**

“PA4 defines 218 unique Must test cases. We reviewed 207 Pass from PR #85 and added ten Pass through PR #98. The closeout is 217 Pass, zero Fail, one Not run, for a 99.5 percent pass rate and 217 cases executed. PR #98 fixed browser Back and the associated TC-142 and TC-315 passed. TC-326 needs first-time external users. The 90 percent pass-rate criterion is met, while full execution and all NFRs remain incomplete.”

**Slide 11, 7:40–8:30**

“We used Jest, Supertest, PostgreSQL integration tests and Playwright. The latest Chromium regression passed 20/20, including all seven original system tests, covering multicourt holds, stale selection, successful confirmation and expiry. The API report shows 93 passing tests across 13 suites. The four core modules meet the 80 percent statement and branch coverage target. Overall API coverage is 87.17 percent for statements and 76.46 percent for branches. The latter is lower because it covers all measured API files. GitHub Actions also performs lint, build and unit tests. These counts supplement the unique acceptance cases.”

**Slide 12, 8:30–9:15**

“During review we identified five defects. For example, an invalid bcrypt fixture prevented demo login, and a booking-source authorization issue required correction inside the transaction. We also found a false test expectation about seeded history, and a mismatch in schedule-change idempotency replay. We reproduced the issues, recorded them in the defect log, made the corrections and retested the relevant flows. That is why we distinguish evidence from assumptions. The five original defects, owner calendar defect #94 and browser Back defect #97 were fixed and retested. Vĩ will now explain how the UI and the deployed performance tests work.”

## Vĩ — interface, performance and retrospective (9:15–12:45)

**Slide 13, 9:15–10:00**

“The discovery screen allows users to filter by sport, district and facility amenities. The result cards display the facility, typical prices and operating hours. The detail and selection screens show the schedule for the requested date. The client consumes the API instead of maintaining a separate reservation store. A slot can be available, held, booked or blocked. Only eligible slots can be selected. This is a screenshot of the actual deployed implementation with synthetic demonstration data.”

**Slide 14, 10:00–10:50**

“Owners have a separate interface for managing their facilities, courts and prices. Management changes use the protected API, and the calendar lets owners preview a schedule change before applying it when reservations are affected. Counter booking uses the same availability and hold mechanism as player booking, with its own in-person context. In the integrated release, a direct hold can be recovered after a reload. When the owner confirms it, a player who reloads the same date sees that slot as occupied. Vĩ and Khoa implemented different parts of these owner workflows.”

**Slide 15, 10:50–11:40**

“For NFR-06, our target was a 95th-percentile response time of no more than two seconds for each of two endpoints. I used the discovery load script against the Azure HTTPS deployment, with 100 requests and 50 concurrent requests for each endpoint. In round one, facility search was 427.63 milliseconds at P95, and availability was 331.06 milliseconds. Round two was also below the threshold, with zero errors. Khoa independently verified the result, and Trí incorporated it into the acceptance report. P95 describes the sampled workload, so we are not claiming performance at arbitrary scale.”

**Slide 16, 11:40–12:45**

“Seven of nine non-functional requirements are currently confirmed. One remaining compatibility criterion requires real desktop and mobile Chrome and Safari coverage. WebKit emulation passed twenty tests, and Chrome mobile emulation passed fifty-eight tests; actual Safari and remaining mobile acceptance variants are incomplete. The other remaining NFR requires at least three new external users to complete their booking within three minutes without help. We document the exceptions honestly. In retrospect, waterfall made the requirements and tests traceable, yet the late handovers increased our integration pressure. In a Scrum approach, we would deliver smaller increments, use frequent feedback and integrate early. AI helped with implementation, explanations and review, but output still needed evidence and human understanding. Khoa will close with deployment and a short live demonstration.”

## Khoa — deployment and live demo (12:45–15:00)

**Slide 17, 12:45–13:25**

“We deployed release 065d8ba to an Ubuntu Azure virtual machine using Azure for Students credit. Docker Compose runs the web, API and PostgreSQL services. Caddy terminates HTTPS while Nginx serves React and forwards API requests. We verified HTTPS, database readiness and session-aware search navigation on 065d8ba. The previous release verified real authentication. Earlier UI copy verification was on 3308e26. Both live browser Back cases, including delayed release, passed on 9e755aa. The prior release passed the live owner calendar fix and nine live smoke groups. AI tools assisted with implementation, testing and documentation. We verified the work with actual runs and recorded significant use in our AI usage logs.”

**Slide 18, 13:25–15:00**

Pre-open the player and owner sessions, with one future free synthetic slot and a corresponding schedule date. In the live demo, use the public HTTPS release.

- 13:25–13:45: “A player can search the facility and inspect its schedule.” Open the prepared facility date and highlight an available slot.
- 13:45–14:15: “The player selects a free slot, receives a temporary hold, checks the price and confirms.” Click through the hold and confirm, then show the confirmation.
- 14:15–14:40: “The owner's calendar and the player's availability view share the same persisted schedule.” Reload the owner calendar on the same date, show the confirmed slot. If a second staged free slot and sufficient time are available, show a counter hold/confirmation. Otherwise use the already recorded counter-booking excerpt and identify it clearly.
- 14:40–15:00: “This is the technical release and the public demo URL. Our test evidence is linked in the report. Thank you. We are ready for questions.”

Rehearse three times: first for understanding, second for English and transitions, third with a stopwatch and the exact demo fixture. All members should review the common Q&A bank, because questions are not limited to their assigned section.
