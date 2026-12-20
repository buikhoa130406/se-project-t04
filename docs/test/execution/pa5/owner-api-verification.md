# PA5 owner API checks

Scope: [#69](https://github.com/buikhoa130406/se-project-t04/issues/69), based on the PostgreSQL 16 schema submitted in PA3. Run with `TEST_DATABASE_URL` pointing to a disposable PostgreSQL database:

```sh
npm run test:integration -w @courtconnect/api
```

The HTTP tests use an isolated PostgreSQL schema and inject the session principal in the test app. These runs cover ownership, atomic facility setup, historical prices, schedule deadline/reconfirmation, whole-booking cancellation, snapshot notifications, held ranges, and the direct-booking adapter. The regular server still needs the real authentication middleware (#65), booking transaction service (#67) and migration/seed (#64). Run the PA4 cases again on the shared build and append the actual case outcomes to the report.

## Local run on 09 December 2026

- Node.js 24.15.0 and PostgreSQL 16.16 with the submitted PA3 schema.
- `owner-facilities.test.js`: 5/5 passed.
- `owner-schedule.test.js`: 6/6 passed.
- Direct-booking verification covers the transaction adapter, owner and in-person hold checks, and request replay. The database-backed booking flow is verified after integration with #67.
- [Case-level evidence](case-results-owner-api.csv) records the PA4 cases directly exercised by these local implementation checks. Keep these fixture runs distinct from the final integrated execution.
