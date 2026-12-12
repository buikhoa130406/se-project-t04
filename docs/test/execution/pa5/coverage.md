# PA5 Code Coverage Report (`PA5-10` · Issue #72)

- **Owner:** Nguyễn Minh Trí (`@nmt1206`)
- **Tool:** Jest 30.2.0 (`node --experimental-vm-modules ../../node_modules/jest/bin/jest.js --runInBand --coverage`) on Node.js v24.19.0 + PostgreSQL 16.16
- **Target (PA4 Test Plan §2.4):** ≥ 80% statement and branch coverage on core business logic modules (proposed target).

---

## 1. Coverage Summary by Module (Round-1 Booking/DB API — 2026-12-12)

| Module / File | Statements % | Branches % | Functions % | Lines % | Build / Branch | Evidence |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| `src/api/src/modules/booking/booking.service.js` | **96.19%** | **83.14%** | **97.95%** | **96.35%** | `pa5/05-booking-api` | PR `#67` (36/36 passed) |
| `src/api/src/modules/booking/booking.repository.js` | **86.56%** | 50.00% | 82.60% | **87.87%** | `pa5/05-booking-api` | PR `#67` |
| `src/api/src/modules/booking/release-job.js` | 77.27% | 40.00% | 80.00% | **85.00%** | `pa5/05-booking-api` | PR `#67` |
| `src/api/src/modules/notifications/notifications.service.js` | **83.33%** | 68.75% | 80.00% | **88.00%** | `pa5/05-booking-api` | PR `#67` |
| `src/api/src/modules/notifications/notifications.repository.js` | 64.28% | 25.00% | 80.00% | 64.28% | `pa5/05-booking-api` | PR `#67` |
| `src/api/src/app.js` | **100.00%** | **100.00%** | **100.00%** | **100.00%** | `pa5/01-app-ci` | PR `#75` |
| `src/api/src/modules/auth/*` | Pending | Pending | Pending | Pending | `pa5/03-auth` | Awaiting `#65` |
| `src/api/src/modules/discovery/*` | Pending | Pending | Pending | Pending | `pa5/04-discovery` | Awaiting `#66` |
| `src/api/src/modules/owner/*` | Pending | Pending | Pending | Pending | `pa5/07-owner-*` | Awaiting `#69` |
| **Current Measured Total (Booking + DB + App)** | **87.18%** | **72.34%** | **82.45%** | **88.30%** | `pa5/05-booking-api` | 5/5 suites, 36/36 tests |

---

## 2. How to Reproduce Locally & in CI

```powershell
cd src/api
$env:TEST_DATABASE_URL = "postgres://postgres:postgres@127.0.0.1:5432/courtconnect_test"
node --env-file-if-exists=../../.env --experimental-vm-modules ../../node_modules/jest/bin/jest.js --runInBand --coverage
```

Update the remaining module rows (`auth`, `discovery`, `owner`) after integration checkpoints (`15/12` and `18/12`).
