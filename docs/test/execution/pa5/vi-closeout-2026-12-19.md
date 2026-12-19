# Tổng hợp bàn giao nghiệm thu cuối PA5 — Lý Sĩ Vĩ (`@Lysivi2005`, 19/12/2026)

- **Nền kỹ thuật đối chiếu:** `ed4031a` (`pa5/integration`, ứng viên release triển khai trên Azure HTTPS)
- **Mục tiêu:** Hoàn tất các đầu việc bàn giao theo [Issue #72](https://github.com/buikhoa130406/se-project-t04/issues/72) và [Issue #74](https://github.com/buikhoa130406/se-project-t04/issues/74) trước mốc `18:00` ngày `19/12/2026`.

---

## 1. Bằng chứng đạt trên môi trường triển khai thật (`NFR-06`: `TC-060`, `TC-061`)

- **URL đích:** `https://courtconnect-t04.malaysiawest.cloudapp.azure.com` (`GET /api/v1/health` → `200 {"status":"ok","database":"ready"}`)
- **Cấu hình:** Azure VM Malaysia West, Docker Compose, Caddy HTTPS, PostgreSQL 16; client đo Windows + Node.js `v26.13.0`, script `tests/performance/discovery-load.js` (`ed4031a`), `100` requests / `50` concurrent users / ngưỡng `P95 <= 2000 ms`.
- **Chi tiết 2 lượt đo (`2026-12-18T21:33+07:00`):**
  - `TC-060` (`GET /api/v1/facilities?sportId=1&district=Thủ Đức`, trả về `2` cơ sở): Lượt 1 `P95 = 427.63 ms` (`0` lỗi), Lượt 2 `P95 = 393.88 ms` (`0` lỗi) → **Pass** *(đã được Khoa đối chứng đạt `490.19 ms`)*.
  - `TC-061` (`GET /api/v1/facilities/1/schedule?date=2026-12-20`, trả về `3` sân × `32` khung giờ): Lượt 1 `P95 = 331.06 ms` (`0` lỗi), Lượt 2 `P95 = 330.07 ms` (`0` lỗi) → **Pass** *(đã được Khoa đối chứng đạt `787.03 ms`)*.
- **Cập nhật file:** `docs/test/execution/pa5/case-results-discovery.csv`, `docs/test/execution/pa5/performance.md`.

---

## 2. Chuẩn hóa 4 file CSV đúng chuẩn 10 cột `#74`

Tất cả 4 file dưới đây đã được kiểm tra bằng `python csv.reader` với **0 dòng sai số cột** (`case_id,level,configuration,build,tested_at,expected,actual,status,defect_url,evidence_url`):

| File CSV | Tổng dòng dữ liệu | Sửa lỗi định dạng | Ghi chú |
| --- | ---: | --- | --- |
| `docs/test/execution/pa5/case-results-account.csv` | 22 | Sửa `TC-014` (11→10 cột) và `TC-018` (12→10 cột) | Giữ nguyên trạng thái `Not run` phía máy Vĩ để tránh đếm trùng với bằng chứng của Khoa (`#92`) |
| `docs/test/execution/pa5/case-results-discovery.csv` | 22 | Đạt chuẩn 10 cột | Cập nhật `TC-060`, `TC-061` sang **Pass** theo số liệu Azure `ed4031a` |
| `docs/test/execution/pa5/case-results-booking-ui.csv` | 24 | Đạt chuẩn 10 cột | Cập nhật SHA `ed4031a` và ghi rõ lý do `Not run` cho `TC-113, TC-127, TC-142, TC-143, TC-168` |
| `docs/test/execution/pa5/case-results-owner-ui.csv` | 14 | Sửa `TC-201` (12→10 cột) và `TC-205` (11→10 cột) | Cập nhật SHA `ed4031a` và ghi rõ lý do `Not run` cho `TC-209` |

- **Kiểm chứng cục bộ trên `ed4031a`:** `npm run lint` (0 lỗi), `npm run test:unit --workspace=@courtconnect/web` (**14/14 Pass**).

---

## 3. Trạng thái trung thực 10 mã UI còn thiếu & ngoại lệ thiết bị

Do máy Windows cá nhân của Vĩ không cài dịch vụ PostgreSQL 16 cục bộ và không có trình duyệt Playwright Chromium cục bộ, đồng thời tuyệt đối không reset/sửa dữ liệu trên Azure Demo DB theo quy tắc `#72`, 10 mã E2E trình duyệt còn thiếu dưới đây được giữ trung thực ở trạng thái **`Not run`** (không tự suy diễn từ unit test):

| Mã ca | Cấp cần bổ sung | Đã có trước đó (không tính là E2E) | Trạng thái & Lý do |
| --- | --- | --- | --- |
| `TC-113` | Browser E2E (mốc 60 phút khi quay lại chọn sân) | Logic lọc mốc 60 phút theo `serverNow` trên `UI-06` (`ed4031a`) | `Not run` — cần DB test riêng + đồng hồ `TEST_NOW` |
| `TC-127` | Browser E2E (nút Confirm khóa tại `5m 0.000s`) | API `409 HOLD_EXPIRED` (`#84`/`#85`) + `hold-timer.test.js` (`ed4031a`) | `Not run` — cần DB test riêng + đồng hồ `TEST_NOW` |
| `TC-142` | Browser E2E (Cancel/Back nhả hold xong mới quay lại `UI-06`) | API `releaseHold` (`#84`/`#85`) + unit UI-07 (`ed4031a`) | `Not run` — cần DB test riêng + trình duyệt E2E |
| `TC-143` | Browser E2E (đổi lựa chọn nhả hold cũ trước) | Unit `executePlayerProceed` (`hold-timer.test.js`, `ed4031a`) | `Not run` — cần DB test riêng + trình duyệt E2E |
| `TC-168` | Browser E2E (đổi đơn phải hủy toàn bộ rồi đặt lại) | UI-10 chỉ có hủy toàn bộ đơn (`3h`) + nút đặt lại (`ed4031a`) | `Not run` — cần DB test riêng + trình duyệt E2E |
| `TC-209` | Browser E2E (hủy sửa giá trước khi lưu trên `UI-13`) | Nút `Hủy chỉnh sửa` không gọi `PUT /price` (`owner.test.js`, `ed4031a`) | `Not run` — không có trình duyệt E2E cục bộ |
| `TC-315` | System E2E (Cancel/Back/đổi lựa chọn + tải lại lịch) | Liên thông `TC-142`/`TC-143` (unit & API) | `Not run` — cần DB test riêng + trình duyệt E2E |
| `TC-317` | Manual/System (đóng tab/mất kết nối, fallback hết hạn cố định) | Heartbeat/fallback API (`#84`/`#85`) | `Not run` — cần DB test riêng + quan sát tiến trình thực |
| `TC-318` | Browser E2E (ranh giới 60 phút vs 59 phút) | API/DB Pass (`#85` trên `ed4031a`) | `Not run` — thiếu phần trình duyệt với đồng hồ `TEST_NOW` |
| `TC-320` | Browser E2E (ranh giới hủy 3h00 vs 2h59) | API/DB Pass (`#85` trên `ed4031a`) | `Not run` — thiếu phần trình duyệt với đồng hồ `TEST_NOW` |

- **Ngoại lệ thiết bị (`NFR-01`):** Vĩ không có thiết bị **Safari thật (macOS/iOS)** và không có môi trường kiểm thử **Chrome Mobile thật** để xác minh bổ sung ma trận AC; giữ nguyên ngoại lệ trung thực theo `#85` (`35/39` ACs Desktop Chrome + `14/14` Playwright WebKit giả lập iPhone 13/iPad Mini của Khoa).
