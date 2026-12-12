# CourtConnect PostgreSQL 16 Migrations & Fixtures (`PA5-02`)

Thư mục này chứa migration DDL, dữ liệu mẫu (`demo` / `test`) và quy ước đọc/ghi lịch dùng chung cho PostgreSQL 16 theo thiết kế PA3 (`docs/design/data/schema.sql`, `ADR-002`, `API-01`) và ma trận kiểm thử PA4 (`docs/test/test-plan.md` §2.5.2).

## 1. Yêu cầu môi trường

- **PostgreSQL 16** có sẵn extension `btree_gist` (mặc định đi kèm `postgresql-contrib` / image chính thức `postgres:16`).
- **Node.js** >= 20 LTS (`"type": "module"` trong `src/api/package.json`, đồng nhất với `#75`) và gói `pg` trong `src/api/package.json`.
- Biến môi trường (trong `.env` hoặc shell, không commit `.env`):
  - `DATABASE_URL`: kết nối DB phát triển / demo (ví dụ `postgres://postgres:postgres@localhost:5432/courtconnect_dev`).
  - `TEST_DATABASE_URL`: kết nối DB kiểm thử riêng (ví dụ `postgres://postgres:postgres@localhost:5432/courtconnect_test`). **Bắt buộc cấu hình riêng cho chế độ `--test` và test suite** — script sẽ báo lỗi ngay nếu thiếu `TEST_DATABASE_URL` hoặc nếu `TEST_DATABASE_URL === DATABASE_URL` (không bao giờ fallback sang `DATABASE_URL`). Tên DB test phải chứa `test`.

## 2. Lệnh NPM (đã khai báo trong `src/api/package.json`, đồng bộ với `#75`)

```json
{
  "type": "module",
  "scripts": {
    "db:migrate": "node --env-file-if-exists=../../.env scripts/db-migrate.js",
    "db:migrate:test": "node --env-file-if-exists=../../.env scripts/db-migrate.js --test",
    "db:seed": "node --env-file-if-exists=../../.env scripts/db-seed.js --seed=demo",
    "db:seed:test": "node --env-file-if-exists=../../.env scripts/db-seed.js --seed=test --test",
    "db:reset:test": "node --env-file-if-exists=../../.env scripts/db-reset.js --test --seed=test",
    "test:db": "node --env-file-if-exists=../../.env --experimental-vm-modules ../../node_modules/jest/bin/jest.js --runInBand --testPathPatterns=test/integration/schedule-constraints.test.js"
  }
}
```

> Lưu ý: Chạy `npm ci` (hoặc `npm install`) từ thư mục gốc repo (npm workspaces), sau đó chạy các lệnh bên dưới trong `src/api` (hoặc dùng `npm --workspace @courtconnect/api run ...`).

### Quy trình chạy từ DB trống

```bash
# 1. Tạo DB trống (ví dụ)
createdb courtconnect_dev
createdb courtconnect_test

# 2. Chạy migration & seed cho dev/demo
npm run db:migrate
npm run db:seed

# 3. Reset hoàn toàn (DROP SCHEMA public CASCADE -> migrate -> seed test) cho DB test
npm run db:reset:test

# 4. Chạy integration test ràng buộc GiST & rollback toàn bộ
npm run test:db
```

## 3. Danh sách Migration & Quy ước tiến hóa Schema

| File | Nội dung |
| --- | --- |
| `001-initial-schema.sql` | Extension `btree_gist`, 7 enum, 12 bảng nghiệp vụ PA3, ràng buộc `EXCLUDE USING gist` chống trùng lịch (`schedule_entry_no_overlap`), partial unique index `hold_user_active_idx`, các ràng buộc CHECK mốc 30 phút và `expires_at = created_at + 5 minutes`. |
| `002-api-request-result.sql` | Bảng `api_request_result` (idempotency TTL >= 24h theo `API-01`) và hàm `idempotency_lock_key(user_id, method, path, key)` cho advisory lock không chờ (`pg_try_advisory_xact_lock`). |

> **Quy tắc sau khi merge:** Không sửa trực tiếp các file migration đã merge lên `main`. Mọi thay đổi schema tiếp theo phải thêm file đánh số mới (`003-*.sql`, `004-*.sql`, ...).

## 4. Danh sách Fixture cố định cho kiểm thử (`seeds/test.sql`)

Thống nhất giữa các module `PA5-04` (Discovery), `PA5-05` (Booking API) và `PA5-07` (Owner API):

### Tài khoản mẫu (mật khẩu tổng hợp: `TestPass123!`, lưu dạng bcrypt `$2b$10$...`)

| ID | Ký hiệu PA4 | Email | Phone | Role |
| --- | --- | --- | --- | --- |
| `1` | `O1` | `owner1@test.courtconnect.local` | `0900000002` | `FACILITY_OWNER` |
| `2` | `O2` | `owner2@test.courtconnect.local` | `0900000003` | `FACILITY_OWNER` |
| `3` | `P1` | `player1@test.courtconnect.local` | `0900000001` | `PLAYER` |
| `4` | `P2` | `player2@test.courtconnect.local` | `0900000004` | `PLAYER` |

### Cơ sở, Sân & Lịch sử giá

| ID | Ký hiệu | Tên | Chủ sân | Khu vực / Môn | Giờ mở cửa (`Asia/Ho_Chi_Minh`) | Sân & Giá / slot 30 phút |
| --- | --- | --- | --- | --- | --- | --- |
| `1` | `F1` | `CourtConnect Center` | `O1` (1) | Thủ Đức · Badminton (Parking, Showers) | 06:00–22:00 (T2–CN) | `C1` (id=1): 80k (từ 01/01), 100k (từ 01/12), **120k (từ `2026-12-20 18:30+07`)**; `C2` (id=2): 100k; `C3` (id=3): `DELETED` |
| `2` | `F2` | `Eastside Arena` | `O2` (2) | Quận 7 · Football (Parking) | 06:00–22:00 (T2–CN) | `C4` (id=4): 150k |
| `3` | `F3` | `North Badminton Club` | `O1` (1) | Thủ Đức · Badminton (Water) | 06:00–22:00 (T2–T7, **CN đóng cửa** — TC-054) | `C5` (id=5): 90k |
| `4` | `F4` | `South Badminton Hub` | `O2` (2) | Thủ Đức · Badminton (Parking — TC-044) | 06:00–22:00 (T2–CN) | `C6` (id=6): 95k |

### Dữ liệu biên thời gian (Ngày neo `D = 2026-12-20`, múi giờ `Asia/Ho_Chi_Minh`)

- **Slot trống cho đặt mới (`UC-05` / `TC-101`, `TC-102`, `TC-118`):** `C1` và `C2` khung `18:00–20:30` ngày `2026-12-20` hoàn toàn trống; `P1` và `P2` không có `ACTIVE` hold.
- **Booking #1 (`P1`, `CONFIRMED`):** `C1` `2026-12-20 10:00–11:00+07`, `unit_price = 80,000` (giữ giá lịch sử trước đợt tăng 01/12 — phục vụ `TC-151`, `TC-152`).
- **Booking #2 (`P1`, `CONFIRMED`, đa sân):** `C1` `2026-12-21 18:00–19:00+07` + `C2` `2026-12-21 19:00–20:00+07` (`earliestStartTime = 18:00+07` — phục vụ biên hủy 3 giờ `TC-157..161` với `serverNow = 2026-12-21 15:00+07`).
- **Booking #3 (`P2`, `CONFIRMED`):** `C2` `2026-12-20 10:00–11:00+07` (cách ly quyền giữa 2 player — `TC-149`, `TC-153`, `TC-162`).
- **Booking #4 (`P1`, `CANCELLED_BY_OWNER`) + `BLOCK` + Notification #1:** `C2` `2026-12-20 14:00–15:00+07` (`TC-150`, `TC-156`, `TC-275`).
- **Booking #5 (`P1`, `CONFIRMED`, đã qua giờ):** `C1` `2026-12-10 08:00–09:00+07` (trạng thái suy diễn `Completed` — `TC-150`, `TC-164`).

## 5. Quy ước đọc/ghi lịch chung (thống nhất với PA5-04 / PA5-05 / PA5-07)

1. **Múi giờ:** Lưu và truyền API theo ISO-8601 UTC (`timestamptz`). Quy đổi giờ mở cửa `operating_hours` theo `Asia/Ho_Chi_Minh` (`EXTRACT(ISODOW FROM ts AT TIME ZONE 'Asia/Ho_Chi_Minh')`).
2. **Đọc lịch khả dụng (`schedule_entry`):** Luôn lọc `is_active = true`. Một slot `[s, s + 30m)` bị chiếm khi `tstzrange(e.start_time, e.end_time, '[)') && tstzrange(s, s + interval '30 minutes', '[)')`.
3. **Ghi lịch nguyên tử (ADR-002):** Mọi thao tác tạo hold, xác nhận booking, hủy booking, hoặc áp dụng block/thay đổi lịch đều chạy trong một transaction PostgreSQL. Khi PostgreSQL trả `23P01` (`exclusion_violation`) hoặc `40P01` (`deadlock_detected`), rollback toàn bộ transaction và ánh xạ sang HTTP `409 SLOT_CONFLICT`.
4. **Kiểm tra hết hạn Hold:** Dùng `clock_timestamp()` (hoặc clock được tiêm vào trong unit/integration test), không dùng `now()` (vốn cố định đầu transaction).
5. **Idempotency Gate (`API-01`):** Gọi `SELECT pg_try_advisory_xact_lock(idempotency_lock_key($1, $2, $3, $4))` đầu transaction. Nếu trả `false` → trả ngay `409 IDEMPOTENCY_IN_FLIGHT` trước khi so sánh `request_hash`.
