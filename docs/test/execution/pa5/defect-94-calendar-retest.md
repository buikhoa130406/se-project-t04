# DEF-06 / #94 — Owner calendar toolbar regression

19 December 2026, ICT. Parent release `ed4031a5805815b5acc3095c57f7636c679369cb`. Application source `eebe893` plus the two key changes in this PR.

## Reproduction and correction

On the original release code, changing Monday opening hours and applying the preview causes two copies of the facility/date form to render. Both with real browser time and simulated browser time, form count was 1 before, 2 after update, 1 after full page reload. Data saved correctly. Repeated operations can accumulate copies. The issue also affects direct booking confirmation because both flows share OwnerCalendar. Severity: Low (visual/control duplication).

OwnerCalendar previously used the same revision key on sibling form and section elements. Use distinct `filters:` and `content:` prefixes while retaining revision-based remount behavior. No service, API, database migration, fixture or production configuration change.

## Retest on isolated PostgreSQL 16.16

| Check | Result |
| --- | --- |
| Original reproduction, real browser clock, two consecutive operating-hours updates and two date changes | Pass; one enabled toolbar throughout, saved hours retained |
| Same scenario, simulated browser clock | Pass |
| Direct hold, reload, confirm IN_PERSON booking and view shared BOOKED slot | Pass; one enabled toolbar throughout |
| Production build preview, all three new regression scenarios | 3/3 pass (10.8 s) |
| Full targeted browser regression (3 new + original 7 + #93 3 + 4 prior supplemental checks) | 17/17 pass (44.8 s); 0 fail/skip/retry |
| ESLint scoped to changed component and regression spec | Pass |
| Web production build | Pass |
| Web unit tests | 14/14 pass |

Commands: `npm exec -- eslint src/web/src/features/owner/OwnerCalendar.jsx tests/e2e/owner-calendar-revision.spec.js`; `npm run build`; `npm run test:unit -w @courtconnect/web`. Reuse the isolated E2E launcher and fixture per README, then `npm run test:e2e -- tests/e2e/owner-calendar-revision.spec.js tests/e2e/smoke.spec.js tests/e2e/booking-hold.spec.js tests/e2e/booking-confirm.spec.js --retries=0`. Additional previously recorded specs: #93 and supplemental local test harness used to generate #92 evidence. Production build tested via Vite preview with the same local isolated API.

The new regression scenarios exercise existing behavior and do not increase the number of unique PA4 Must IDs. Azure is still running the original release ed4031a; review and a new pinned release deployment/smoke are required before describing the defect as fixed on Azure. The existing video uses the older release and shows the duplicate controls. Refresh the video on the new approved application SHA to keep it consistent.
