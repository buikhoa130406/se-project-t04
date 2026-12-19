# PA5 Hold Expiry & Release Latency Measurement (`NFR-03` · `TC-137` / `TC-313`)

- **Owner:** Nguyễn Minh Trí (`@nmt1206`)
- **Build / Commit:** `ed4031a` (code base `eebe893`, `pa5/integration`)
- **Environment:** Node.js v24.19.0, PostgreSQL 16.16 (`btree_gist v1.7`, dedicated `courtconnect_test`), `ReleaseJob` default poll interval `500 ms` on real system wall-clock (`() => new Date()`)
- **Requirement (PA2 `NFR-03` / PA4 `TC-137`, `TC-313`):**
  1. Late confirmation at or after `expires_at` is rejected (`409`).
  2. Expired holds are released automatically within **≤ 5.0 s (5,000 ms)** across **10 real-clock samples** (all `schedule_entry.is_active = false`, slot reselectable).
- **Method:** For each sample, a real `ACTIVE` hold was created via `BookingService.createHold`, then `created_at` and `expires_at` were shifted together preserving the exact `#80` `CHECK (expires_at = created_at + interval '5 minutes')` invariant so `expires_at` fell `1.5 s` ahead of real `now()`. The live `ReleaseJob` (`500 ms` interval) detected and released each hold under real wall-clock time; `latency_ms = db_released_at - expires_at` and `observed_latency_ms = client_observed_at - expires_at` were recorded, followed by a late `confirmBooking` probe.

---

## 1. Real-Clock Measurement Results (2026-12-17, 10 Samples)

| Sample | Hold ID | `expires_at` (UTC) | `released_at` (UTC, DB) | Release Latency (`ms`) | Observed Latency (`ms`) | Late Confirm Probe | Verdict (`≤ 5,000 ms`) |
| ---: | ---: | --- | --- | ---: | ---: | --- | --- |
| 1 | 6 | `2026-12-17T13:24:51.527Z` | `2026-12-17T13:24:51.844Z` | **317 ms** | 459 ms | `409 HOLD_INVALID_STATE` | **Pass** |
| 2 | 7 | `2026-12-17T13:24:53.511Z` | `2026-12-17T13:24:53.875Z` | **364 ms** | 398 ms | `409 HOLD_INVALID_STATE` | **Pass** |
| 3 | 8 | `2026-12-17T13:24:55.428Z` | `2026-12-17T13:24:55.917Z` | **489 ms** | 505 ms | `409 HOLD_INVALID_STATE` | **Pass** |
| 4 | 9 | `2026-12-17T13:24:57.449Z` | `2026-12-17T13:24:57.944Z` | **495 ms** | 513 ms | `409 HOLD_INVALID_STATE` | **Pass** |
| 5 | 10 | `2026-12-17T13:24:59.480Z` | `2026-12-17T13:24:59.979Z` | **499 ms** | 547 ms | `409 HOLD_INVALID_STATE` | **Pass** |
| 6 | 11 | `2026-12-17T13:25:01.538Z` | `2026-12-17T13:25:02.025Z` | **487 ms** | 520 ms | `409 HOLD_INVALID_STATE` | **Pass** |
| 7 | 12 | `2026-12-17T13:25:03.568Z` | `2026-12-17T13:25:04.072Z` | **504 ms** | 521 ms | `409 HOLD_INVALID_STATE` | **Pass** |
| 8 | 13 | `2026-12-17T13:25:05.604Z` | `2026-12-17T13:25:06.110Z` | **506 ms** | 553 ms | `409 HOLD_INVALID_STATE` | **Pass** |
| 9 | 14 | `2026-12-17T13:25:07.672Z` | `2026-12-17T13:25:08.148Z` | **476 ms** | 525 ms | `409 HOLD_INVALID_STATE` | **Pass** |
| 10 | 15 | `2026-12-17T13:25:09.711Z` | `2026-12-17T13:25:10.191Z` | **480 ms** | 512 ms | `409 HOLD_INVALID_STATE` | **Pass** |

---

## 2. Summary & `NFR-03` Verdict

- **Samples Passed:** **10 / 10 (100%)**
- **Min / Avg / Max DB Release Latency:** **317 ms / 462 ms / 506 ms** (`0.506 s` max vs `5.000 s` threshold — **9.8× faster** than target)
- **Max Client-Observed Latency:** **553 ms (`0.553 s`)**
- **Late Confirm Rejection:** **10 / 10** returned `409 HOLD_INVALID_STATE` with `0` bookings created and `0` active `schedule_entry` rows remaining.
- **Verdict (`NFR-03`):** **Pass** (paired with controlled-clock Playwright E2E `TC-313` on `eebe893`, recorded separately in `automation-results.md`).

---

## 3. Additional Hold Lifecycle Verification (`TC-146` & `TC-147` · `ed4031a`, 2026-12-18)

| Case ID | Scenario | Build / DB | Observed Result | Verdict |
| --- | --- | --- | --- | --- |
| **`TC-146`** | Confirm expired hold while still `ACTIVE` in DB (before `ReleaseJob` runs), then verify automatic release ≤ 5 s & re-hold | `ed4031a` / PG 16.16 (`courtconnect_test`) | `confirmBooking` rejected with **`409 HOLD_EXPIRED`** (`bookings=0`); starting `ReleaseJob` released hold in **`526 ms` (≤ 5,000 ms)**; P2 re-hold succeeded (`201`, `holdId=7`). | **Pass** |
| **`TC-147`** | Full server/pool/`ReleaseJob` restart preserves exact `expires_at` and releases expired hold ≤ 5 s | `ed4031a` / PG 16.16 (`courtconnect_test`) | `expiresAt` remained identical across full restart (`2026-12-18T15:12:41.396Z`); restarted `ReleaseJob` released hold `#6` in **`243 ms` (≤ 5,000 ms)** with `active_entries=0`. | **Pass** |
