# Bằng chứng đo hiệu năng tìm kiếm & lịch trống (`NFR-06` — Task `PA5-04` / Issue `#66`)

## 1. Mục tiêu và ngưỡng đạt (`PA2 NFR-06` & `PA4 TC-060 / TC-061`)

- **Phạm vi kiểm thử:**
  - `TC-060`: `GET /api/v1/facilities?sportId=1&district=Th%E1%BB%A7%20%C4%90%E1%BB%A9c` (tìm kiếm & lọc cơ sở).
  - `TC-061`: `GET /api/v1/facilities/1/schedule?date=2026-12-20` (xem lịch sân theo khung 30 phút và giá hiệu lực).
- **Thiết kế tải:** `100` yêu cầu HTTP cho mỗi endpoint với `50` người dùng đồng thời (`concurrency = 50`).
- **Ngưỡng đạt (`Pass Threshold`):**
  - Độ trễ phân vị thứ 95 (`P95`, tính theo phương pháp nearest-rank trên 100 mẫu của từng endpoint) **$\le 2000\text{ ms}$ ($2.0\text{ s}$)**.
  - Số lỗi HTTP / JSON payload không hợp lệ: **`0` lỗi**.
- **Công cụ đo trong repo:** `tests/performance/discovery-load.js` (Node.js `fetch` + `node:perf_hooks`).

## 2. Câu lệnh thực thi

1. **Kiểm tra nhanh kịch bản đo tải (Harness Self-Test, không cần PostgreSQL):**
   ```sh
   node tests/performance/discovery-load.js --self-test
   ```
2. **Đo trên môi trường tích hợp PostgreSQL local (sau khi nạp migration & seed từ `#64`):**
   ```sh
   node tests/performance/discovery-load.js --base-url http://localhost:3001 --facility-id 1 --date 2026-12-20
   ```
3. **Đo chính thức trên môi trường Demo (`#73`):**
   ```sh
   node tests/performance/discovery-load.js --base-url <DEMO_BASE_URL> --facility-id 1 --date 2026-12-20
   ```

## 3. Kết quả kiểm tra công cụ đo tải (Build đo thử cục bộ — Harness Verification)

- **Ngày chạy:** `2026-12-11`
- **Build / Commit:** `9a1fa9e` (`pa5/04-discovery`)
- **Cấu hình máy chạy thử:** Windows PowerShell, Node.js `v26.13.0`, npm `11.20.0`, Express `5.1.0` in-process (`--self-test` với fixture repository; máy local hiện chưa cài dịch vụ PostgreSQL).
- **Lưu ý trung thực:** Kết quả bảng dưới chỉ xác nhận script đo tải `50` luồng đồng thời / `100` request và tầng routing/service hoạt động ổn định, **chưa tính là kết quả nghiệm thu `NFR-06` trên PostgreSQL/Demo** (trong `case-results-discovery.csv`, `TC-060` và `TC-061` vẫn giữ trạng thái `Not run` cho đến khi đo trên PostgreSQL `#64` và môi trường Demo `#73`).

| Case ID | Endpoint | Requests | Concurrency | Errors | Min (ms) | Avg (ms) | P50 (ms) | P95 (ms) | Max (ms) | Ngưỡng | Ghi chú |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `TC-060` | `GET /api/v1/facilities` | 100 | 50 | 0 | 81.16 | 165.51 | 166.24 | 243.06 | 251.32 | `<= 2000 ms` | Harness `--self-test` (mocked repo) |
| `TC-061` | `GET /api/v1/facilities/:id/schedule` | 100 | 50 | 0 | 81.93 | 99.43 | 96.47 | 122.39 | 123.48 | `<= 2000 ms` | Harness `--self-test` (mocked repo) |

## 4. Bảng ghi nhận kết quả đo trên môi trường Demo (`#73` — Build đo cuối)

- **Ngày chạy:** `2026-12-18T21:33+07:00` (`Lý Sĩ Vĩ`, client Windows + Node.js `v26.13.0`, đo trọn vòng HTTPS từ Việt Nam → Azure Malaysia West)
- **URL đích:** `https://courtconnect-t04.malaysiawest.cloudapp.azure.com` (`GET /api/v1/health` → `200 {"status":"ok","database":"ready"}`)
- **Xác minh payload thật:** `TC-060` trả về `2` cơ sở (`CourtConnect Center`, …); `TC-061` trả về `3` sân × `32` khung giờ 30 phút.
- **Tham chiếu bàn giao & đối chứng:** [Issue #72 comment #7843579227](https://github.com/buikhoa130406/se-project-t04/issues/72#issuecomment-7843579227) (đã được Khoa chạy đối chứng cùng đạt: `TC-060` P95 `490.19 ms`, `TC-061` P95 `787.03 ms`, `0` lỗi).

| Đợt đo | Build / Tag | Cấu hình môi trường Demo (`#73`) | `TC-060` P95 (ms) | `TC-061` P95 (ms) | Lỗi HTTP | Kết luận `NFR-06` |
| --- | --- | --- | ---: | ---: | ---: | --- |
| Lượt 1 (chính thức) | `ed4031a` (`pa5/integration`) | Azure VM Malaysia West, Docker Compose, Caddy HTTPS, PostgreSQL 16 (100 req / 50 concurrent) | `427.63` (Max `439.03`) | `331.06` (Max `333.91`) | `0 / 200` | **Pass** (`<= 2000 ms`) |
| Lượt 2 (kiểm chứng ổn định) | `ed4031a` (`pa5/integration`) | Azure VM Malaysia West, Docker Compose, Caddy HTTPS, PostgreSQL 16 (100 req / 50 concurrent) | `393.88` (Max `400.84`) | `330.07` (Max `333.97`) | `0 / 200` | **Pass** (`<= 2000 ms`) |
