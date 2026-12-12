# Hold Release Timing Measurement (`NFR-03` · `TC-137` / `TC-138`)

- **Owner:** Nguyễn Minh Trí (`@nmt1206`)
- **Requirement:** `NFR-03` — Confirm rejected immediately at `serverNow >= expiresAt`; expired hold released within **≤ 5.0 seconds** (`released_at - expires_at <= 5000 ms`) across **10 independent real-clock samples**.
- **Design Parameter:** `ReleaseJob` polls every `500 ms` (≤ 1 s per PA3).
- **Stop Rule (PA4 TC-137 v1.2):** Keep sending `POST /holds/:holdId/heartbeat` every 10 s until `expiresAt` so early-release (FR-26) is not triggered. Poll `GET /holds/:holdId` every 100 ms after `expiresAt`. If `serverNow - expiresAt > 5.0 s` and `status !== 'RELEASED'`, **stop immediately** and record the sample as **Failed** with the observed state (`EXPIRED/Releasing` or `EXPIRED/ReleaseFailed`).

---

## 1. Environment & Build Metadata

| Field | Value |
| --- | --- |
| Build Commit | `TBD` |
| PostgreSQL Version | `PostgreSQL 16 (btree_gist)` |
| Node.js Version | `TBD` |
| `ReleaseJob` Interval | `500 ms` |
| Run Date (UTC+7) | `TBD` |

---

## 2. Ten-Sample Measurement Table (`TC-137`)

| Sample # | Hold ID | `expires_at` (DB) | `released_at` (DB) | Latency `released_at - expires_at` (ms) | Confirm at Expiry | Observed State | Result (`Pass ≤ 5000ms` / `Fail`) |
| ---: | --- | --- | --- | ---: | --- | --- | --- |
| 1 | — | — | — | — | — | — | Not run |
| 2 | — | — | — | — | — | — | Not run |
| 3 | — | — | — | — | — | — | Not run |
| 4 | — | — | — | — | — | — | Not run |
| 5 | — | — | — | — | — | — | Not run |
| 6 | — | — | — | — | — | — | Not run |
| 7 | — | — | — | — | — | — | Not run |
| 8 | — | — | — | — | — | — | Not run |
| 9 | — | — | — | — | — | — | Not run |
| 10 | — | — | — | — | — | — | Not run |

---

## 3. Summary Statistics & NFR-03 Verdict

- **Samples Passed:** `0 / 10`
- **Max Latency (ms):** `TBD`
- **P95 Latency (ms):** `TBD`
- **SQL Verification Query:**

```sql
SELECT id,
       expires_at,
       released_at,
       ROUND(EXTRACT(EPOCH FROM (released_at - expires_at)) * 1000, 2) AS release_latency_ms
FROM hold
WHERE status = 'RELEASED'
ORDER BY id DESC
LIMIT 10;
```

- **NFR-03 Verdict:** `Pending`
