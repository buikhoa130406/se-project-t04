# Local PA4 load retest on 18 December 2026

Build eebe893. Local Windows, Node 24.15.0, PostgreSQL 16.16 isolated test database. The repository script tests/performance/discovery-load.js called the local real API and PostgreSQL. The public Azure release still requires verification.

| Case ID | Endpoint | Requests | Concurrency | Errors | Min (ms) | Avg (ms) | P50 (ms) | P95 (ms) | Max (ms) | Threshold (ms) | Result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TC-060 | Facility Search (GET /api/v1/facilities) | 100 | 50 | 0 | 26.99 | 91.74 | 91.45 | 150.48 | 178.41 | <= 2000 | PASS |
| TC-061 | Facility Availability (GET /api/v1/facilities/:id/schedule) | 100 | 50 | 0 | 16.96 | 91.55 | 99.43 | 114.67 | 121.79 | <= 2000 | PASS |
