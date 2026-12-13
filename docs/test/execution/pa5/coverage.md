# PA5 Code Coverage Report (`PA5-10` · Issue #72)

- **Owner:** Nguyễn Minh Trí (`@nmt1206`)
- **Tool:** Jest 30.2.0 (`node --experimental-vm-modules ../../node_modules/jest/bin/jest.js --runInBand --coverage`) on Node.js v24.19.0 + PostgreSQL 16.16 (`btree_gist v1.7`)
- **Measured Run:** PR `#84` (`pa5/05-booking-api`, post-`3914aa9` bidirectional source & owner guard fixes) on base `#75` (`pa5/01-app-ci`) + `#64` (`pa5/02-db-fixtures`) — **4/4 suites, 35/35 tests passed**
- **Target (PA4 Test Plan §2.4):** ≥ 80% statement and branch coverage on core business logic modules (proposed target).

---

## 1. Coverage Summary by Module (2026-12-13)

| Module / File | Statements % | Branches % | Functions % | Lines % | Measured Run / PR | Evidence |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| `src/api/src/modules/booking/booking.service.js` | **96.11%** | **84.12%** | **98.03%** | **96.24%** | PR `#84` (35/35 passed) | Local PG 16.16 run |
| `src/api/src/modules/booking/booking.repository.js` | **89.85%** | 62.50% | **87.50%** | **91.17%** | PR `#84` (35/35 passed) | Local PG 16.16 run |
| `src/api/src/modules/booking/release-job.js` | 77.27% | 40.00% | 80.00% | **85.00%** | PR `#84` (35/35 passed) | Local PG 16.16 run |
| `src/api/src/modules/notifications/notifications.service.js` | **84.84%** | 68.75% | 80.00% | **89.28%** | PR `#84` (35/35 passed) | Local PG 16.16 run |
| `src/api/src/modules/notifications/notifications.repository.js` | 64.28% | 25.00% | 80.00% | 64.28% | PR `#84` (35/35 passed) | Local PG 16.16 run |
| `src/api/src/modules/auth/*` | Pending | Pending | Pending | Pending | `#65` | Awaiting `#65` |
| `src/api/src/modules/discovery/*` | Pending | Pending | Pending | Pending | `#66` | Awaiting `#66` |
| `src/api/src/modules/owner/*` | Pending | Pending | Pending | Pending | `#69` | Awaiting `#69` |
| **Current Measured Total (Booking + Notifications + DB scripts)** | **88.28%** | **74.41%** | **83.03%** | **89.42%** | PR `#84` (4/4 suites, 35/35 tests) | Local PG 16.16 run |

---

## 2. How to Reproduce Locally & in CI

```powershell
cd src/api
$env:TEST_DATABASE_URL = "postgres://postgres:postgres@127.0.0.1:5432/courtconnect_test"
npm run db:reset:test
node --env-file-if-exists=../../.env --experimental-vm-modules ../../node_modules/jest/bin/jest.js --runInBand --coverage
```

Update the remaining module rows (`auth`, `discovery`, `owner`) and final `main` commit SHA after integration checkpoints (`15/12` and `18/12`).
