# Run the booking E2E tests against a local API

Use a disposable PostgreSQL database on the local machine. Its name must end in `_test`. The E2E API listens only on loopback and advances a simulated business clock at real speed. The normal API entry point keeps the system clock regardless of `TEST_NOW`.

In both the API and Playwright terminals, set `TEST_DATABASE_URL` to the same local test database and leave `DATABASE_URL` unset. Use the PA5 test seed before starting the API. The fixture may reset this database between scenarios.

```powershell
Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
$env:TEST_DATABASE_URL = 'postgresql://test_user:local_test_password@127.0.0.1:5432/courtconnect_test'
$env:JWT_SECRET = node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
$env:TEST_NOW = '2026-12-20T09:00:00+07:00'
$env:API_PORT = '3001'
npm run db:reset:test -w @courtconnect/api
npm run start:e2e -w @courtconnect/api
```

Start Vite in another terminal with the same `API_PORT`. In the Playwright terminal keep `E2E_BOOKING_DATE=2026-12-20` to match the price and availability fixtures. Set `E2E_SIMULATED_NOW` to the same initial value as `TEST_NOW`. Confirm the schedule API returns an advancing `serverNow` near that date before running #90.

JWT timestamps and PostgreSQL replay-retention timestamps continue to use real time. The injected clock controls discovery availability, booking and hold deadlines, the release worker, owner schedule checks, and notification response time. Exact time boundaries in the API acceptance tests use a fixed clock.
