# PA5 Code Coverage Report (`PA5-10` · Issue #72)

- **Owner:** Nguyễn Minh Trí (`@nmt1206`)
- **Tool:** Jest 30.2.0 (`node --experimental-vm-modules ./node_modules/jest/bin/jest.js src/api/test --runInBand --coverage`) on Node.js v24.19.0 + isolated PostgreSQL 16.16 (`btree_gist v1.7`, `courtconnect_test`)
- **Measured Integrated Build:** `ed4031a` (code base `eebe893`, `pa5/integration`) — **13/13 test suites, 93/93 tests passed (99.621 s)**
- **Target (PA4 Test Plan §2.4):** ≥ 80% statement and branch coverage on core business logic modules — **Met across all 4 core modules (`auth`, `booking`, `discovery`, `owner`)**.

---

## 1. Full API Coverage Summary by Module (2026-12-18, `ed4031a` / `eebe893`)

| Module / File | Statements % | Branches % | Functions % | Lines % | Target (≥ 80% Core) |
| --- | ---: | ---: | ---: | ---: | --- |
| **`src/api/src/modules/auth/*`** | **97.05%** | **90.38%** | **100.00%** | **98.43%** | **Pass** |
| `  auth.service.js` | 97.05% | 94.59% | 100.00% | 96.87% | Pass |
| `  auth.repository.js` / `auth.routes.js` | 100.00% | 100.00% | 100.00% | 100.00% | Pass |
| `  auth.middleware.js` | 92.85% | 75.00% | 100.00% | 100.00% | — |
| **`src/api/src/modules/discovery/*`** | **96.46%** | **83.20%** | **92.50%** | **96.29%** | **Pass** |
| `  discovery.service.js` | 97.26% | 83.33% | 92.59% | 97.08% | Pass |
| `  discovery.repository.js` | 92.68% | 85.00% | 87.50% | 92.68% | Pass |
| `  discovery.routes.js` | 100.00% | 66.66% | 100.00% | 100.00% | — |
| **`src/api/src/modules/booking/*`** | **90.82%** | **80.52%** | **90.10%** | **91.31%** | **Pass** |
| `  booking.service.js` | **96.11%** | **84.79%** | **98.03%** | **96.24%** | **Pass** |
| `  booking.repository.js` | 89.85% | 62.50% | 87.50% | 91.17% | — |
| `  release-job.js` | 77.27% | 60.00% | 80.00% | 85.00% | — |
| `  booking.routes.js` | 61.40% | 35.71% | 63.63% | 61.40% | — |
| **`src/api/src/modules/owner/*`** | **90.58%** | **80.42%** | **97.89%** | **95.17%** | **Pass** |
| `  facility-management.service.js` | 100.00% | 100.00% | 100.00% | 100.00% | Pass |
| `  direct-booking.service.js` | 89.28% | 81.25% | 100.00% | 95.65% | Pass |
| `  schedule-change.service.js` | 89.41% | 76.47% | 95.23% | 90.41% | — |
| `  owner.routes.js` | 97.43% | 83.33% | 100.00% | 100.00% | Pass |
| **`src/api/src/modules/notifications/*`** | **65.62%** | **52.08%** | **68.42%** | **66.10%** | Auxiliary |
| `  notifications.service.js` | 84.84% | 68.75% | 80.00% | 89.28% | — |
| `src/api/src/app.js` | 100.00% | 100.00% | 100.00% | 100.00% | Pass |
| `src/api/scripts/*` (`db-migrate`, `db-reset`, `db-seed`) | 68.80% | 46.15% | 35.29% | 71.07% | CLI scripts |
| **All Measured API Files (13 suites, 93/93 tests)** | **87.17%** `(1258/1443)` | **76.46%** `(640/837)` | **87.58%** `(261/298)` | **88.62%** `(1200/1354)` | **Core ≥ 80% Met** |

---

## 2. How to Reproduce Locally

```powershell
Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
$env:TEST_DATABASE_URL = "postgres://postgres:postgres@127.0.0.1:5432/courtconnect_test"
$env:JWT_SECRET = node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
node --experimental-vm-modules ./node_modules/jest/bin/jest.js src/api/test --runInBand --coverage
```

- **Web unit tests (`@courtconnect/web`):** `npm run test:unit -w @courtconnect/web` passed **14/14** on `05cf312` / `ed4031a` (Node native `node --test`, covering `auth`, `hold-timer`, `owner-facility`).
