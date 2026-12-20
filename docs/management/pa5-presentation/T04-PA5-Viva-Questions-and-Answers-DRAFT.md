# CourtConnect T04 — oral defense preparation

**Working reference, 19 Dec 2026.** The response samples are in English for the course presentation, with Vietnamese study cues where a distinction matters. Every member should understand the common questions, and practise the role-specific questions. Questions are predictions based on the course rubric and repository, not actual questions supplied by the instructor. Recheck final acceptance results and contribution figures before presentation.

## Common questions (all members)

| Question | Suggested answer |
| --- | --- |
| 1. What problem does CourtConnect solve? | Players need a reliable view of available sports courts, and owners need one place to manage online reservations and counter bookings. CourtConnect uses a shared schedule, so the two roles see consistent availability after reload. |
| 2. Who are the actors, and what is the product position? | Guests search facilities. Players register, sign in and make or manage bookings. Facility owners manage the facilities and courts they own, change schedules and create counter bookings. The product is a responsive web application for sports facility reservation and management. |
| 3. How many Must-have use cases are there? | Thirteen: UC-01 registration, UC-02 login, UC-03 search, UC-04 availability/details, UC-05 hold, UC-06 confirm, UC-07 bookings/notices, UC-08 cancel, UC-09 manage facilities/courts, UC-10 price update, UC-11 block slots, UC-12 hours/delete court, UC-13 counter booking. The main implementation exists for all thirteen; specific acceptance cases remain incomplete. |
| 4. Is a hold equivalent to a booking? | A hold temporarily reserves slots for five minutes. Confirmation before expiry creates a booking and converts the schedule entries. If the hold expires or is released, the slots become available. |
| 5. What happens if two players select the same court? | Selection in the UI does not reserve anything. The API processes the hold transaction. The database exclusion constraint rejects overlapping active ranges, so only one competing request can succeed. The loser gets a conflict and must refresh or reselect. |
| 6. What is outside scope? | Payment processing, external email/SMS notifications, native mobile applications and other marketplace features were outside the PA2 baseline. The implementation uses in-app notices. |
| 7. How does the V-model apply? | PA2 requirements and PA3 design were mapped to PA4 cases before PA5 execution. PA5 tests compare implementation behavior against those criteria. This keeps requirements, design, code and evidence traceable. |
| 8. Can you say PA4 acceptance is fully complete? | No. At the 19 December closeout, 217 of 218 Must cases passed, zero failed, and one was not run (TC-326). 217 were executed, NFRs 7/9. |
| 9. Which NFRs remain incomplete? | NFR-01 compatibility requires real desktop/mobile Chrome and Safari evidence. WebKit emulation is supplemental. NFR-07 requires at least three first-time external users completing a booking within 180 seconds without assistance. Both must be recorded honestly if unmet. |
| 10. What did AI contribute? | Codex and Antigravity helped with selected implementation, test creation, debugging, review and documentation. The team checked generated work against the source, PA2/PA3 requirements, database behavior and actual test runs. Significant uses are disclosed in individual and combined PA5 logs. Describe only your own verified use if asked personally. |
| 11. Why waterfall, and what would Scrum change? | Waterfall was the course process and gives clear phase baselines. When work depended on large handovers, some problems appeared late. Smaller increments, frequent integration, sprint feedback and earlier owner checks would reveal them sooner in Scrum. We would retain traceability and acceptance criteria. |
| 12. How do you reproduce the project? | Checkout the release commit, configure the example environment without committing secrets, install the documented Node dependencies and use PostgreSQL 16. Run migration and the appropriate seed for a new demo or separate test database. The Docker Compose deployment and README/runbook describe the container path. Existing demo data requires migration rather than reseeding. |

## Khoa — project management, architecture, deployment and integration

| Question | Suggested answer |
| --- | --- |
| 13. Why was work reassigned? | The team agreed to a checkpoint on December 12 at 20:00. Runnable handovers were not recorded for the assigned account, owner UI and automation scope. We activated the documented contingency on issues #65, #70 and #71, splitting the tasks to Khoa, Trí and Vĩ according to existing dependencies. |
| 14. How did you assess contribution? | We use verified deliverables, PRs, commits, tests and review evidence, with a team confirmation of the final percentages. Original assignment and number of issues alone do not prove completed effort. Use the finalized percentages when published; do not invent a contribution for an unverified task. |
| 15. Why an integration branch rather than merge everything immediately? | We reviewed separate handovers and integrated them in batches on pa5/integration. That allowed conflicts and regressions to be isolated and tested before a final release decision. This follows the team review process and preserves traceability. |
| 16. Why Azure instead of a frontend-only platform? | CourtConnect needs a React frontend, a long-running Express API including the release worker, and PostgreSQL. An Azure Linux VM allows us to run the complete stack with Docker Compose and keeps the demo environment close to the design. The student credit funded the VM. |
| 17. What do Docker, Nginx and Caddy do? | Docker Compose starts the application and database services together. Nginx serves the built frontend and proxies API requests. Caddy terminates HTTPS using the public DNS name, redirects HTTP, and passes requests to the internal web service. Express performs business logic and talks to PostgreSQL. |
| 18. Why restrict SSH but allow HTTPS publicly? | SSH is for administrators, so its source and authentication can be restricted. HTTPS is the demo entry point for graders and users. The API and database do not need public ports in the deployed configuration. |
| 19. How do you know the Azure application really works? | We deployed 065d8ba, confirmed HTTPS, API/database health and correct authenticated search navigation. Real registration/login was verified on 2170099. The earlier release verified the corrected UI labels. Earlier releases passed live smoke groups for player and owner journeys. We also measured discovery performance on the public HTTPS endpoints. The release notes and evidence identify the code SHA. |
| 20. What if Azure becomes unavailable during grading? | The repository contains reproducible run instructions and the Docker configuration. The submission includes a recording of working software and evidence of the deployed build. The local demo can reproduce functionality with the matching application code and a new synthetic database. |
| 21. How does the app protect owner and player operations? | Middleware identifies the authenticated caller and checks the role. Resource-specific business operations additionally check ownership and source. Authorization is done on the server, so changing the URL or frontend state cannot grant access. |

## Trí — PostgreSQL, booking, tests and defects

| Question | Suggested answer |
| --- | --- |
| 22. Why is PostgreSQL important here? | It persists relationships among facilities, courts, holds, bookings and schedule entries. Transactions provide atomic writes and the GiST exclusion constraint protects active court/time ranges from overlap, including counter bookings and blocks. |
| 23. How do row locks differ from the exclusion constraint? | Row locks coordinate operations in consistent order, while the exclusion constraint is the database's final guard against conflicting ranges. Both are useful. Service logic validates the full selection and the database prevents overlapping active records even under concurrency. |
| 24. What happens if one slot in a multi-court booking is invalid? | The operation validates all slots. A conflict or failed constraint aborts the transaction and rolls back writes for every selected slot. The customer cannot receive a partially reserved booking. |
| 25. What is idempotency, and why use it? | A repeated request with the same key is associated with the previous processing result instead of creating another state-changing action. This protects retries or double clicks. The booking and schedule-change flows use keys and a result table with handling of in-flight and completed requests. |
| 26. What happens when the server restarts during a hold? | The actual expiry is stored in PostgreSQL. Restarting the process does not recalculate it. Confirmation still checks the persisted expiry, and the restarted release worker clears expired active entries. The additional TC-147 verification measured a release of 243 ms after restart. |
| 27. How is hold expiry tested without waiting five minutes in every test? | The local E2E launcher supplies a controlled clock to the API and aligns browser test time. This gives reproducible boundary scenarios. To evaluate the real ≤5 second release requirement, we separately measured real-clock samples. Production uses real time. |
| 28. What is the difference between unit, integration, E2E and acceptance testing? | Unit tests isolate logic, integration tests verify interacting services and database behavior, E2E tests exercise the browser through the API, and acceptance tests check the requirements from the user perspective. A case that demands browser evidence cannot be completely passed with only a unit assertion. |
| 29. What is statement vs branch coverage? | Statement coverage measures which executable statements ran; branch coverage measures alternative outcomes of decisions. Our four core API modules exceed 80% in both. The aggregate across all measured API files is 87.17% statement and 76.46% branch coverage. This distinction matters when reporting the target. |
| 30. Why are 93 API tests and 7 E2E tests not simply added to 218 cases? | Automation suite counters report executions. The PA4 acceptance total counts unique case IDs once, including evidence at the required level. Multiple automated scenarios or a repeated device run may verify one case. |
| 31. Explain a defect that was found and fixed. | One authorization defect allowed invalid booking-source/owner context before checks were corrected inside the booking transaction. We reproduced the invalid operation, fixed the bidirectional checks and retested the associated cases. For a second example, a seeded-history expectation in an E2E test was wrong; we corrected the assertion and reran the real flow. |

## Vĩ — Discovery, UI, automation and performance

| Question | Suggested answer |
| --- | --- |
| 32. How does the discovery interface obtain live availability? | The React interface requests facilities and date-specific schedule data from the Express API. The backend derives slot states from the shared schedule and facility operating hours. Filtering and selection use that result. |
| 33. When can UI show stale availability? | Another actor may hold, confirm or block a slot after the interface loaded it. On proceed, the server revalidates the selection. If it conflicts, the operation is rejected and the user must reload or reselect, preventing a stale selection from becoming an invalid booking. |
| 34. How do owner price changes affect booking history? | Prices carry an effective time, and the server uses the appropriate price for a selected slot. Confirmed bookings preserve their price snapshots. Updating a future price changes current availability pricing without retroactively changing historical bookings. |
| 35. Why keep counter booking context when refreshing? | In-person booking has its own booking source and time rules. An active direct hold is recoverable from the server. Reloading must restore its identity and context so confirmation still creates an IN_PERSON booking. The new TC-262 browser test verifies that path. |
| 36. What did your Azure performance run measure? | Two endpoints, facility search and availability, received 100 requests each at concurrency 50 per run. Round one measured P95 427.63 ms and 331.06 ms, round two 393.88 ms and 330.07 ms, all with zero errors. Khoa independently obtained 490.19 ms and 787.03 ms. All meet the 2-second criterion. |
| 37. What does P95 mean? | Sort measured response times and find the 95th percentile. Around 95% of observations are at or below it. A low average alone could hide slow requests. The test characterizes the specified request sample and concurrency, not every possible load. |
| 38. Are the iPhone/iPad Playwright runs actual Safari tests? | They are WebKit emulation using mobile viewport/device settings and passed 14 out of 14. They are useful compatibility evidence, but an actual Safari installation on physical devices must still be verified for the complete PA4 compatibility criterion. |
| 39. Why use a responsive web application rather than native apps? | It runs through browsers for the target player/owner workflows and shares one codebase, consistent with PA2 and PA3. Native mobile functionality is outside scope. Cross-browser and mobile evidence must still be checked. |

## Khôi — requirements, design and participation

Khôi should study the whole system, because the course permits questions about any part of the team work. He should answer personal contribution and AI questions truthfully using his own activity. The answers below are about the project's design and requirements, not a claim of individual authorship.

| Question | Suggested answer |
| --- | --- |
| 40. Why use use cases? | Use cases define how an actor interacts with the system and specify normal and alternative paths. They helped the team trace requirements to design and test cases. |
| 41. How do FRs, NFRs and BRs differ? | A functional requirement defines a function, an NFR defines a quality constraint, and a business rule defines a domain constraint such as the time cutoff. They are linked to acceptance cases. |
| 42. Why is a modular monolith suitable? | The core reservation and owner changes need common transaction logic and one schedule. Separately deployed services would require coordination across services. Modules keep responsibilities separated within one Express server and are simpler for the project's scale. |
| 43. What does the 24-hour restriction apply to? | Owner actions that change a schedule and affect reservations have the specified boundary. Owner preview identifies affected bookings and apply verifies current conditions before changing the schedule. The player cancellation and booking cutoff have different rules. |
| 44. What is your personal contribution to PA5? | Answer using only work you personally delivered or reviewed. If scope was reassigned and no verifiable handover exists, explain what actually happened. Do not claim the code, tests or documents written by Khoa, Trí or Vĩ as your own. |

## Quick evidence map

- Requirements and design: PA2, PA3, ADR-001–003, PA4 catalogues.
- Contingency and reporting: issues [#65](https://github.com/buikhoa130406/se-project-t04/issues/65), [#70](https://github.com/buikhoa130406/se-project-t04/issues/70), [#71](https://github.com/buikhoa130406/se-project-t04/issues/71), [#74](https://github.com/buikhoa130406/se-project-t04/issues/74).
- Data and booking: [#80](https://github.com/buikhoa130406/se-project-t04/pull/80), [#84](https://github.com/buikhoa130406/se-project-t04/pull/84), [#90](https://github.com/buikhoa130406/se-project-t04/pull/90).
- UI and auth: #81, #82, #86, #87, #88, #89.
- Acceptance: [#85](https://github.com/buikhoa130406/se-project-t04/pull/85), [#92](https://github.com/buikhoa130406/se-project-t04/pull/92), [#93](https://github.com/buikhoa130406/se-project-t04/pull/93), [#72](https://github.com/buikhoa130406/se-project-t04/issues/72).
- Azure demo and live evidence: [#73](https://github.com/buikhoa130406/se-project-t04/issues/73), release [065d8ba](https://github.com/buikhoa130406/se-project-t04/commit/065d8ba4003b170bacd3b0cc1ff8cc7c46130010).

For practice, explain each answer without reading the table. If asked an unexpected question, state the requirement, describe the code/data behavior, and identify how it was verified. If a result is unknown, explain the missing evidence and do not guess.
