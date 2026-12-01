# Kế hoạch kiểm thử (Test Plan) — CourtConnect · PA4 mục 2

| Mục | Nội dung |
|---|---|
| Dự án / Nhóm | CourtConnect — hệ thống tìm kiếm, đặt và quản lý sân thể thao · Nhóm T04 |
| Người phụ trách | Nguyễn Minh Trí (@nmt1206) — Reviewer: Bùi Nguyễn Đăng Khoa (@buikhoa130406) |
| Phiên bản / ngày | v1.0 (bản đầy đủ, chờ review) — 28/11/2026. Hạn nội bộ 23:00 02/12/2026 (giờ Việt Nam); hạn Moodle 08/12/2026 |
| Đầu vào | PA2 (SRS đã nộp), PA3 (thiết kế đã nộp 22/11/2026), truy vết PA3, hướng dẫn thiết kế PA3, template PA4, Working Agreement |
| Phạm vi tài liệu | Chiến lược và quy ước kiểm thử chung. Chỉ **thiết kế** kiểm thử (PA4); chưa có kết quả thực thi (PA5) |
| Quy ước mã TC | Account/Discovery TC-001–099 · Booking TC-101–199 · Owner TC-201–299 · System/Acceptance TC-301–399 |

---

## 2.1. Mục tiêu và phạm vi kiểm thử

### 2.1.1 Mục tiêu kiểm thử

| # | Mục tiêu | Tiêu chí đo được | Nguồn |
|---|---|---|---|
| M1 | Xác minh toàn bộ yêu cầu Must của PA2 | 32 FR, 9 NFR, 16 BR, 13 UC, 39 AC đều có ≥ 1 TC trong ma trận truy vết | PA2 §5–§7, §9 |
| M2 | Chống đặt trùng khi tranh chấp | 10 lượt đồng thời độc lập: mỗi lượt đúng 1 hold thành công, 0 booking trùng | NFR-02, AC-18, ADR-002, DB-CON-01 |
| M3 | Hold 5 phút và giải phóng đúng hạn | Confirm chỉ hợp lệ khi `serverNow < expiresAt` (`createdAt + 5 phút`); từ chối tại/sau mốc đó; giải phóng ≤ 5,0 giây sau hết hạn | NFR-03, BR-01, BR-07, DB-BV-02/03 |
| M4 | Tính nguyên tử "tất cả hoặc không gì" | Một slot lỗi hoặc xung đột ⇒ 0 slot bị giữ, rollback toàn bộ, không để lại dòng rác | BR-05, FR-13, FR-32, DB-ATOM-02 |
| M5 | Phân quyền phía máy chủ | Guest/player/chủ cơ sở khác bị từ chối 100% thao tác ngoài phạm vi | NFR-04, AC-06, AC-07, ADR-003 |
| M6 | Mật khẩu chỉ lưu dạng băm | Kiểm tra CSDL: `app_user.password_hash` chỉ lưu chuỗi băm | NFR-05, DB-TBL-01 |
| M7 | Hiệu năng, tương thích, dễ dùng | P95 ≤ 2,0 s (50 user, 100 request); Chrome + Safari, desktop + mobile; ≥ 3 người mới hoàn thành ≤ 3 phút | NFR-06, NFR-01, NFR-07 |
| M8 | Kiểm chứng ràng buộc thiết kế PA3 | `DB-CON-01..09`, `DB-ATOM-02..06`, `DB-BV-01..10`, `API-01/HOLD/BOOK/OWN/NTF` được kiểm bằng integration test | PA3 §3.7, §4, §5 |
| M9 | Lặp yêu cầu (idempotency) an toàn | Cùng khóa + cùng payload ⇒ trả lại kết quả cũ, không thực hiện lại; cùng khóa + payload khác ⇒ 422 `IDEMPOTENCY_KEY_REUSED`; đang xử lý ⇒ 409 `IDEMPOTENCY_IN_FLIGHT` | PA3 API-01 |

### 2.1.2 Trong phạm vi (In-scope)

| Tính năng | Use case | Yêu cầu chính (theo PA2) | Ghi chú kiểm thử |
|---|---|---|---|
| F01 Tài khoản & phân quyền | UC-01, UC-02 | FR-01, FR-03, FR-23, FR-24; NFR-04, NFR-05; BR-10, BR-14 | Đăng ký/đăng nhập, guest chọn slot rồi phải đăng nhập và chọn lại từ đầu, RBAC, kiểm tra băm mật khẩu |
| F02 Tìm kiếm & lọc | UC-03 | FR-04, FR-05; NFR-06, NFR-07; BR-14 | Tìm kiếm/lọc theo môn, khu vực, tiện ích không cần đăng nhập; đo P95 |
| F03 Chi tiết sân & lịch trống | UC-04 | FR-06, FR-07, FR-08; NFR-06, NFR-08; BR-03, BR-14 | Giá hiệu lực theo slot, trạng thái slot 30 phút (Available/Held/Booked/Unavailable) |
| F04 Đặt sân & quản lý booking | UC-05, UC-06, UC-07, UC-08 | FR-02, FR-09–FR-16, FR-23, FR-25–FR-28, FR-30–FR-32; NFR-02, NFR-03, NFR-07, NFR-09; BR-01–BR-09, BR-14–BR-16 | Trọng tâm rủi ro: hold 5 phút, nguyên tử, đồng thời, expiry ≤ 5s, F5, heartbeat, hủy ≥ 3 giờ, thông báo hủy |
| F05 Quản lý lịch chủ cơ sở | UC-09–UC-13 | FR-03, FR-10–FR-12, FR-17–FR-22, FR-27, FR-29, FR-30; NFR-04, NFR-08, NFR-09; BR-10–BR-13, BR-16 | Chặn lịch/đổi giờ/xóa sân ≥ 24 giờ, chờ hold, cảnh báo và đối chiếu `expectedBookingIds`, đặt trực tiếp miễn trừ 60 phút |

### 2.1.3 Ngoài phạm vi (Out-of-scope) và lý do

| Hạng mục | Lý do loại khỏi phạm vi |
|---|---|
| Thanh toán trực tuyến, đặt cọc | PA2 loại trừ (BR-15); PA3 CON-05. Không có chức năng để kiểm thử |
| Ứng dụng native iOS/Android | PA2 và PA3 chỉ yêu cầu web responsive (NFR-01, ASR-G8, CON-02) |
| Đánh giá, chat, ghép đội, giải đấu | Ngoài phạm vi Must của PA2 và CON-05 của PA3 |
| Email/SMS/điện thoại | NFR-09, BR-16: chỉ thông báo trong ứng dụng; chỉ kiểm tra **không có** kênh ngoài |
| Mở khóa/sửa khoảng đã chặn | Không có trong thiết kế PA3 (`DB-CON-08`: BLOCK luôn active) |
| Kiểm thử xâm nhập chuyên sâu, tải > 50 người dùng | Không có NFR tương ứng; vượt phạm vi môn học |
| Kết quả thực thi, báo cáo pass/fail | Thuộc PA5; PA4 chỉ thiết kế kiểm thử và không ghi kết quả giả định |

---

## 2.2. Các cấp độ kiểm thử (Test Levels)

Bảng mô tả **chiến lược** (kiểm cái gì, ai chịu trách nhiệm, phương pháp/công cụ). Việc hiện thực hóa test và chạy thực tế thuộc PA5. Phân công dưới đây là **đề xuất**, chốt tại buổi review chung 30/11/2026 (Issue #45).

| Cấp độ | Đối tượng kiểm thử (target) | Người phụ trách (đề xuất) | Phương pháp / công cụ | Việc triển khai ở PA5 |
|---|---|---|---|---|
| Unit | Logic nghiệp vụ thuần: tách giá theo `effective_from`, biên 30 phút/60 phút/3 giờ/24 giờ/5 phút, máy trạng thái STM-01–03, `validateSelection` | Chủ từng nhóm TC (Khôi: 001–099 và 301–399, Trí: 101–199, Vĩ: 201–299) | Jest, repository giả lập (mock), đồng hồ tiêm được (`now`) | Viết unit test, chạy tự động trong CI |
| Integration | REST API `/api/v1/*`, middleware JWT/RBAC, `Idempotency-Key` (`api_request_result`), giao dịch và khóa dòng PostgreSQL, ràng buộc GiST (23P01), deadlock 40P01, `ReleaseJob`, heartbeat | Trí (Booking/Hold, DB), Vĩ (Owner/Schedule), Khôi (Account/Discovery) | Jest + Supertest với PostgreSQL 16 thật (`btree_gist`); `Promise.all` cho đồng thời | Dựng DB kiểm thử, seed fixture, chạy CI |
| System | Luồng đầu-cuối trên React + Express + PostgreSQL (UI-01–UI-15), responsive, hiệu năng | Khôi (TC-301–399) | Playwright (đề xuất, chờ xác nhận), k6/Autocannon cho NFR-06, kiểm thử thủ công | Chạy E2E, đo tải, lưu bằng chứng |
| Acceptance | 39 AC (AC-01–AC-39) và trải nghiệm người dùng mới (NFR-07) | Khôi (TC-301–399); Khoa đối chiếu AC theo ma trận truy vết (4.1.3) | Đối chiếu AC theo ma trận; quan sát ≥ 3 người ngoài nhóm | Chạy buổi nghiệm thu, ghi nhận đo đạc |

Công nghệ nền: React – Node.js/Express – PostgreSQL 16 (CON-01); môi trường Linux cloud cho integration và demo (CON-02); CI: GitHub Actions (Jest chạy mỗi push/PR).

---

## 2.3. Các loại kiểm thử (Test Types)

| Loại | Mục tiêu | Yêu cầu / AC liên quan | Cách thực hiện (thiết kế) | Nhóm TC dự kiến |
|---|---|---|---|---|
| Chức năng (Functional) | Luồng chính, rẽ nhánh, ngoại lệ của 13 UC; mã lỗi chuẩn PA3 (bảng bên dưới) | FR-01–FR-32; AC-01–AC-39 | Dựa trên UC, EP, BVA, bảng quyết định, chuyển trạng thái | 001–299 |
| Đồng thời & nguyên tử | Không đặt trùng, không giữ dở dang, không deadlock treo | NFR-02; AC-17, AC-18, AC-37; DB-ATOM-03 | `Promise.all` ≥ 2 request cùng slot, lặp 10 lượt độc lập; chọn nhiều sân chồng lấn | 1xx, 3xx |
| Hold, khôi phục & hiện diện | Reload giữ thời gian còn lại; heartbeat; nhả sớm; restart | NFR-03; FR-25, FR-26; AC-22, AC-23 | Gọi `GET /holds/active`, `POST /holds/:id/heartbeat`; giả lập mất heartbeat và khởi động lại tiến trình | 1xx |
| Lặp yêu cầu (Idempotency) | Replay an toàn, không tạo trùng | PA3 API-01; FR-10, FR-11 | Gửi lại cùng khóa, khóa khác payload, hai yêu cầu cùng lúc | 1xx, 2xx |
| Hiệu năng & thời gian | P95 tìm kiếm/lịch; độ trễ giải phóng hold | NFR-03, NFR-06 | k6/Autocannon (100 request, 50 user); đo `released_at − expires_at` | 1xx, 3xx |
| Bảo mật & phân quyền | Từ chối 401/403, băm mật khẩu | NFR-04, NFR-05; AC-06, AC-07, AC-36 | Gọi API với token sai vai trò/chủ khác; kiểm tra `password_hash` | 0xx, 1xx, 2xx |
| Tương thích & tiếp cận | Chrome, Safari; desktop 1440×900, mobile 390×844; tương phản 4,5:1, bàn phím | NFR-01; UI-ACC-01 | Playwright (Chromium, WebKit) + thiết bị/trình duyệt thật | 3xx |
| Tính dễ dùng | ≥ 3 người mới hoàn thành ≤ 3 phút | NFR-07 | Quan sát, bấm giờ từ bắt đầu tìm kiếm đến xác nhận (đã đăng nhập sẵn) | 3xx |
| Độ tươi dữ liệu & thông báo | Thay đổi của chủ xuất hiện ở lần tải kế tiếp; chỉ thông báo trong app | NFR-08, NFR-09; AC-32 | Chủ đổi lịch → player tải lại; kiểm tra không có kênh email/SMS | 1xx, 2xx |
| Hồi quy (Regression) | Phát hiện lỗi tái phát | Toàn bộ TC tự động | Jest trong GitHub Actions; smoke test trước mỗi lần nộp | Toàn bộ |

### Mã phản hồi chuẩn của PA3 dùng làm kết quả mong đợi

| Phản hồi | Ý nghĩa | Nhóm TC chính |
|---|---|---|
| 422 `SELECTION_INVALID` | Lựa chọn sai: cơ sở, tính liên tiếp, giờ mở cửa, hạn 60 phút, sân không hoạt động | 1xx (UC-05) |
| 409 `SLOT_CONFLICT` (kèm `conflictedSlots`) | Slot xung đột/không còn hợp lệ; cả lỗi 23P01 và deadlock 40P01 | 1xx |
| 409 `HOLD_EXPIRED` | Confirm tại/sau `expiresAt`; không tạo booking | 1xx (UC-06) |
| 404 `HOLD_NOT_FOUND`, 404 `BOOKING_NOT_FOUND` | Không tồn tại | 1xx |
| 403 `NOT_OWNER` / `NOT_FACILITY_OWNER` | Tài nguyên thuộc người/cơ sở khác | 0xx, 1xx, 2xx |
| 503 `RELEASE_FAILED` (EXPIRED/ReleaseFailed) | Giải phóng thất bại; UI-07 giữ nguyên | 1xx |
| 422 `CANCEL_DEADLINE_PASSED` | Hủy khi còn < 3 giờ | 1xx (UC-08) |
| 409 `BOOKING_INVALID_STATE` | Booking đã hủy/đã qua sử dụng | 1xx |
| 422 `IDEMPOTENCY_KEY_REUSED`, 409 `IDEMPOTENCY_IN_FLIGHT` | Khóa dùng lại với payload khác / đang xử lý | 1xx, 2xx |

### Đối chiếu yêu cầu phi chức năng (NFR)

| NFR | Cách kiểm chứng | Tiêu chí đạt | Nhóm TC |
|---|---|---|---|
| NFR-01 Tương thích | Chạy bộ AC trên Chrome + Safari, desktop + mobile | Tất cả AC đạt trên cả 4 tổ hợp | 3xx |
| NFR-02 Nhất quán đặt sân | Đồng thời cùng slot, lặp 10 lần | Mỗi lượt: 1 hold thành công, 0 booking trùng | 1xx |
| NFR-03 Thời hạn hold | Đo hết hạn và giải phóng; kiểm F5, confirm trước hạn | Từ chối confirm ngay khi hết hạn; giải phóng ≤ 5,0 s | 1xx |
| NFR-04 Phân quyền | Thử bằng guest, player, chủ khác | Từ chối 100%; thông tin công khai vẫn truy cập được | 0xx, 1xx, 2xx |
| NFR-05 Mật khẩu | Truy vấn CSDL | Chỉ có mã băm | 0xx |
| NFR-06 Hiệu năng | 100 request, 50 user đồng thời | P95 ≤ 2,0 s | 3xx |
| NFR-07 Dễ dùng | ≥ 3 người mới, đã đăng nhập sẵn | Tất cả ≤ 3 phút, không cần trợ giúp | 3xx |
| NFR-08 Tươi dữ liệu | Chủ đổi → player tải lại | Thay đổi hiển thị ở lần tải kế tiếp | 2xx |
| NFR-09 Thông báo | Kiểm tra và demo | Chỉ trong app; không có email/SMS | 1xx, 2xx |

---

## 2.4. Kỹ thuật thiết kế kiểm thử (Test Design Techniques)

| Kỹ thuật | Áp dụng cho | Lý do chọn | Tài liệu chi tiết |
|---|---|---|---|
| Dựa trên yêu cầu / UC | Mọi UC, mỗi FR/AC có ≥ 1 TC | Bảo đảm bao phủ và truy vết | Ma trận truy vết từng nhóm |
| Phân vùng tương đương (EP) | Email/SĐT/mật khẩu, bộ lọc, hình thái chọn slot (1/nhiều sân, 1/nhiều cơ sở), `Idempotency-Key`, vai trò | Miền đầu vào lớn, gom nhóm hành vi giống nhau | `test-design/booking.md` §3.1 |
| Phân tích giá trị biên (BVA) | 8 vs 7 ký tự; slot :00/:30; 60 phút; hold 5 phút; giải phóng 5 giây; hủy 3 giờ; chặn lịch 24 giờ | Baseline PA2 nêu mốc chính xác ("đúng 3 giờ được phép", "đúng 24 giờ được phép") | `test-design/booking.md` §3.1 |
| Bảng quyết định | Tạo hold, xác nhận, hủy, giải phóng/reload/heartbeat/restart hold, idempotency | Nhiều điều kiện kết hợp; mỗi rule khả thi có ≥ 1 TC | `test-design/booking.md` §3.2 |
| Chuyển đổi trạng thái | STM-01 (hold), STM-02 (slot), STM-03 (booking) | Phát hiện chuyển trạng thái sai/không hợp lệ | `test-design/booking.md` §3.3 |
| Độ bao phủ đơn vị | Hàm tách giá, validate, tính thời gian | Mục tiêu đề xuất ≥ 80% dòng cho module nghiệp vụ lõi (xác nhận ở PA5) | Jest coverage |

### Ánh xạ kỹ thuật – tính năng

| Tính năng | EP | BVA | Bảng quyết định | Chuyển trạng thái | Đồng thời |
|---|:-:|:-:|:-:|:-:|:-:|
| F01 Tài khoản | ✔ | ✔ | ✔ | — | — |
| F02 Tìm kiếm | ✔ | — | — | — | — |
| F03 Lịch trống | ✔ | — | — | ✔ | — |
| F04 Đặt sân | ✔ | ✔ | ✔ | ✔ | ✔ |
| F05 Chủ cơ sở | ✔ | ✔ | ✔ | ✔ | ✔ |

### Tách tiêu chí nghiệp vụ và thông số thiết kế

Nguyên tắc: tiêu chí nghiệp vụ/NFR là **điều kiện đạt/không đạt**; thông số thiết kế PA3 là **giá trị mục tiêu cần xác nhận bằng đo**, không đưa vào làm tiêu chí nghiệp vụ.

| Nội dung | Tiêu chí nghiệp vụ / NFR (PA2) | Thông số thiết kế (PA3) | Cách kiểm |
|---|---|---|---|
| Thời hạn hold | Tối đa 5 phút, không gia hạn (BR-01, FR-31) | `expiresAt = createdAt + 5 phút`; confirm hợp lệ chỉ khi `clock_timestamp() < expires_at` (DB-BV-02, DB-ATOM-04) | BVA 04:59.999 / 05:00.000 |
| Giải phóng khi hết hạn | ≤ 5 giây (NFR-03) | `ReleaseJob` quét ≤ 1 giây (DB-BV-03); đo để xác nhận | Đo `released_at − expires_at`, 10 mẫu |
| Nhả sớm khi đóng tab/mất kết nối | Cố gắng phát hiện sớm, **không đảm bảo** tức thì (FR-26, AC-23) | Heartbeat mỗi **10 giây**; sau **30 giây** không có heartbeat thì `ReleaseJob` thử nhả; restart tiến trình thì dùng hạn 5 phút ban đầu | Giả lập mất heartbeat < 30 s (giữ) và > 30 s (nhả); restart |
| Reload (F5) | Giữ thời gian còn lại, không reset (FR-25) | `GET /holds/active`, heartbeat ngay sau khi khôi phục; `beforeunload/pagehide` không nhả hold | Dung sai ≤ 2 s (đề xuất) |
| Trạng thái giải phóng trên UI | Từ chối confirm ngay khi hết hạn, cho chọn lại sau khi nhả xong (FR-14) | EXPIRED/Releasing → RELEASED/Released; EXPIRED/ReleaseFailed khi lỗi hoặc > 5 s sau hạn | Kiểm từng trạng thái ở UI-07 |
| Mỗi người dùng | PA2 không nêu giới hạn số hold | `DB-CON-02`: một hold ACTIVE cho mỗi người dùng | TC riêng ở nhóm Booking; ghi điểm mở nếu PA2 chưa rõ |

---

## 2.5. Môi trường kiểm thử và dữ liệu mẫu

### 2.5.1 Môi trường (cần nhóm xác nhận)

| Hạng mục | Đề xuất / Baseline | Trạng thái |
|---|---|---|
| Máy chủ / OS | Linux cloud cho integration test và demo (CON-02); Nginx phục vụ bản build React và chuyển tiếp API tới tiến trình Node.js (C4-DEP). PA3 không nêu bản phân phối Linux cụ thể; đề xuất dùng bản Ubuntu LTS | Cần xác nhận phiên bản |
| Runtime | Node.js với Express **một tiến trình**; `ReleaseJob` quét ≤ 1 giây; bản đồ hiện diện nằm trong bộ nhớ tiến trình (PA3 API-HOLD). PA3 không nêu phiên bản Node.js; đề xuất bản LTS đang hỗ trợ | Cần xác nhận phiên bản |
| Cơ sở dữ liệu | PostgreSQL 16, extension `btree_gist`; `timestamptz` (UTC); giờ mở cửa diễn giải theo `Asia/Ho_Chi_Minh` | Theo PA3 §5 (`API-01`, `DB-TBL-06`, `DB-CON-01`) |
| Trình duyệt | Chrome (mới nhất), Safari (macOS/iOS; có thể dùng WebKit của Playwright thay thế) | Cần xác nhận thiết bị |
| Thiết bị / màn hình | Desktop 1440×900; mobile 390×844 | Theo template / `UI-ACC-01` |
| Công cụ | Jest, Supertest, Playwright (đề xuất), k6/Autocannon, GitHub Actions | Playwright/k6 chờ xác nhận |
| Múi giờ & đồng hồ | API/DB dùng ISO-8601 UTC; giờ mở cửa/UI dùng `Asia/Ho_Chi_Minh`; test biên dùng đồng hồ giả lập, kiểm hạn hold bằng `clock_timestamp()` (không dùng `now()`); không lạm dụng `sleep` thật | Bắt buộc |
| Bảng idempotency | `api_request_result` giữ kết quả ≥ 24 giờ; reset giữa các TC trong fixture | Theo PA3 API-01 |

### 2.5.2 Tài khoản và dữ liệu mẫu (giả lập, không dùng dữ liệu thật)

PA2 và PA3 không quy định tài khoản hay tên cơ sở mẫu. Bảng dưới do Test Plan định nghĩa để các nhóm TC dùng chung. Chỉ ví dụ giá (100.000đ → 120.000đ từ 18:30) lấy từ PA3 DB-ATOM-06.

| Đối tượng | Giá trị mẫu | Mục đích |
|---|---|---|
| Chủ cơ sở 1 | `owner1@test.courtconnect.local` — cơ sở #1 "CourtConnect Center" (Cầu lông, Thủ Đức, 06:00–22:00 `Asia/Ho_Chi_Minh`; bãi đỗ xe, phòng tắm) | Luồng chủ cơ sở |
| Sân của cơ sở #1 | Court 1: 100.000đ/30p trước 18:30, 120.000đ/30p từ 18:30; Court 2: 100.000đ/30p | Tách giá, nhiều sân |
| Chủ cơ sở 2 | `owner2@test.courtconnect.local` — cơ sở #2 "Eastside Arena" | Kiểm thử 403 chủ khác |
| Người chơi | `player1@test.courtconnect.local`, `player2@test.courtconnect.local` | Đặt sân, tranh chấp |
| Khách | Phiên chưa đăng nhập (Guest) | Luồng guest |
| Mật khẩu/token | Sinh trong fixture, không commit giá trị thật | Bảo mật |

### 2.5.3 Quy ước chung cho các nhóm test case (bản ngắn chia sẻ cho nhóm)

| Hạng mục | Quy ước |
|---|---|
| Mã TC | Duy nhất toàn dự án; dãy theo nhóm (Account/Discovery 001–099, Booking 101–199, Owner 201–299, System/Acceptance 301–399); không bắt buộc dùng hết |
| Đặt tên | `Verify <hành động> <chức năng> <điều kiện>` (Action + Function + Condition), tiếng Anh cho tài liệu nộp |
| Danh sách TC | ID · Title · Req./UC · Technique · Priority · Automated? (dự kiến) |
| Ca chi tiết | Thêm Preconditions · Test data · Test steps · Expected result · Postconditions; **Actual result chỉ điền ở PA5** (tổng 18 ca chi tiết toàn nhóm, danh sách đầy đủ không bị giới hạn) |
| Ưu tiên | Critical (vi phạm NFR-02/04/05, mất dữ liệu) · High (chức năng Must chính) · Medium · Low |
| Reset dữ liệu | Mỗi TC tự dựng fixture riêng; `TRUNCATE`/rollback sau mỗi TC; seed cố định ở 2.5.2 |
| Ngày giờ | Ngày kiểm thử `D` là ngày giả lập; mốc tương đối (`D 18:00`, `now + 60m`); không phụ thuộc ngày chạy thật |
| Cách đo thời gian | Dùng đồng hồ CSDL `clock_timestamp()` và `expires_at`/`released_at`; độ chính xác ms; lặp 10 lần, báo max và P95 |
| Dung sai F5 | Thời gian còn lại sau tải lại sai lệch ≤ 2 giây so với trước (đề xuất) |
| Truy vết | Mỗi TC ghi FR/NFR/BR/UC và AC; mỗi rule quyết định khả thi có ≥ 1 TC; điền cột "Test cases (PA4)" của bảng truy vết PA3 |
| Điểm mở | Ghi trong Issue, báo sớm; không tự đổi nghiệp vụ hoặc baseline PA2 |

---

## 2.6. Tiêu chí bắt đầu và kết thúc kiểm thử

| Loại | Tiêu chí | Cách xác nhận |
|---|---|---|
| Bắt đầu (Entry) | Bản build triển khai thành công lên môi trường kiểm thử, gồm API `/api/v1/*` và UI-01–UI-15 | Smoke test chạy qua |
| Bắt đầu (Entry) | Smoke test đạt 100% | Báo cáo CI |
| Bắt đầu (Entry) | Dữ liệu mẫu 2.5.2 và cơ chế đồng hồ giả lập sẵn sàng | Seed chạy lại được |
| Bắt đầu (Entry) | Test Case đã được reviewer xác nhận | Review PA4 hoàn tất |
| Kết thúc (Exit) | 100% TC mức Must (Critical/High) đã thực thi | Báo cáo PA5 |
| Kết thúc (Exit) | Tỷ lệ đạt chung ≥ 90% (gợi ý template); 100% TC Critical đạt | Báo cáo PA5 |
| Kết thúc (Exit) | Không còn lỗi Critical/High mở | Danh sách Issue |
| Kết thúc (Exit) | Đã đo xong NFR-02, NFR-03, NFR-06, NFR-07 và lưu bằng chứng | Log đo, ảnh chụp |
| Tạm dừng | Smoke test thất bại, DB không reset được, hoặc lỗi Critical chặn nhiều TC | Khoa quyết định |
| Tiếp tục | Lỗi chặn đã sửa và smoke test đạt lại | Báo cáo CI |

---

## 2.7. Quản lý lỗi (Defect Management)

| Mức độ | Định nghĩa | Ví dụ | Mục tiêu xử lý (đề xuất) |
|---|---|---|---|
| Critical | Sập hệ thống, mất dữ liệu, **đặt trùng** (NFR-02), lộ mật khẩu thuần (NFR-05), vượt phân quyền (NFR-04) | 2 booking cùng slot | Xử lý ngay, chặn exit |
| High | Chức năng Must chính lỗi, khó có cách tạm | Hold không tạo/không giải phóng trong ≤ 5s; hủy sai quy tắc 3 giờ | Trước hồi quy cuối |
| Medium | Sai lệch nhẹ, có cách tạm | Thông báo lỗi khó hiểu; lệch đếm ngược > 2 s sau F5 | Trước khi nộp nếu kịp |
| Low | Lỗi giao diện nhỏ không ảnh hưởng luồng | Sai chính tả, lệch bố cục | Khi rảnh |

| Mục | Quy ước |
|---|---|
| Nơi ghi nhận | GitHub Issue của repo `se-project-t04`, nhãn `defect` + mức độ |
| Nội dung bắt buộc | Mã TC (TC-xxx), môi trường, payload/log, bước tái hiện, kết quả mong đợi vs thực tế |
| Vòng đời | New → Confirmed → In progress → Fixed → Verified → Closed (hoặc Rejected kèm lý do) |
| Điểm mở/mâu thuẫn baseline | Ghi Issue riêng, không tự đổi nghiệp vụ |

---

## 2.8. Lịch trình, phân công và công cụ

| Hoạt động | Thời gian | Người phụ trách (đề xuất) | Công cụ | Sản phẩm / bằng chứng |
|---|---|---|---|---|
| Chia sẻ bản quy ước ngắn (2.5.3) | 28/11/2026 | Trí (4.1.1) | GitHub Issue | Comment/Issue |
| Review tiến độ chung | 30/11/2026 | Cả nhóm | Issue #45 | Bản nháp, link evidence, phần còn thiếu, chốt phân công PA5 |
| Hoàn thiện Test Plan (PR) | Trước 23:00 02/12/2026 | Trí; reviewer Khoa | Markdown, GitHub PR | `docs/test/test-plan.md` |
| Thiết kế + danh sách TC theo từng nhóm (mỗi người một PR riêng) | Trước 23:00 02/12/2026 | Khôi (4.1.4: `001–099`; 4.1.6: `301–399`), Trí (4.1.2: `101–199`), Vĩ (4.1.5: `201–299`) | Markdown, GitHub PR | `docs/test/test-design/*.md`, `docs/test/test-cases/*.md` (tên file theo issue; Booking: `booking.md`) |
| Điền cột "Test cases (PA4)" của bảng truy vết | Sau khi các nhóm TC chốt | Khoa (4.1.3), từng chủ nhóm TC cung cấp mã TC | Markdown | `docs/design/traceability.md` |
| Sửa theo review, tổng hợp DOCX/PDF | 03–07/12/2026 | Khoa (4.2.1 Integration & Submission) | Word, GitHub | Bản nộp |
| Hạn nộp PA4 | 08/12/2026 | Khoa (4.2.1) | Moodle | Bản nộp |
| Thực thi test PA5 (unit, integration, E2E, tải) | Chưa chốt — thống nhất ở buổi review 30/11 | Từng chủ nhóm TC cho nhóm của mình (Khôi, Trí, Vĩ) | Jest, Supertest, Playwright, k6 | Kết quả thực tế, log, Issue lỗi |

Ghi chú: ngày thực thi PA5 chưa có trong tài liệu nguồn nên không suy đoán. Ước lượng giờ công chỉ để tham chiếu công việc, không phải tỷ lệ đóng góp. Phạm vi thực hiện thực tế của từng thành viên ở PA5 được chốt và ghi nhận trong Issue theo Working Agreement.

---

## 2.9. Rủi ro kiểm thử và biện pháp giảm thiểu

| ID | Rủi ro | Khả năng | Tác động | Biện pháp giảm thiểu | Người theo dõi |
|---|---|---|---|---|---|
| R1 | Test dùng mốc dài (5 phút, 3 giờ, 24 giờ) làm chậm CI | Cao | Trung bình | Tiêm đồng hồ ở tầng Service; dùng mốc tương đối `now ± delta`; chỉ 1 test thời gian thực cho NFR-03 | Trí |
| R2 | Race condition và deadlock khó tái hiện | Trung bình | Cao | `Promise.all` 10–20 request, DB thật, lặp 10 lượt; thêm barrier đồng bộ; chọn nhiều sân chồng lấn để kích 23P01/40P01; kiểm tra bằng truy vấn SQL | Trí |
| R3 | Đo ≤ 5,0 s dễ chập chờn (flaky) trên máy yếu | Trung bình | Trung bình | Đo bằng `clock_timestamp()` và `released_at − expires_at`; báo max/P95 từ 10 mẫu; chạy trên môi trường demo cố định | Trí, Khoa |
| R4 | Thiếu thiết bị Safari | Trung bình | Trung bình | Dùng WebKit của Playwright + thiết bị macOS/iOS của thành viên | Khôi |
| R5 | Trộn thông số thiết kế PA3 (10s/30s, ≤ 1s) với tiêu chí nghiệp vụ/NFR (5 phút, ≤ 5s) | Trung bình | Trung bình | Dùng bảng tách tiêu chí ở 2.4; ghi điểm mở trên Issue; không tự đổi baseline | Trí |
| R6 | Nhân sự thực tế ít hơn dự kiến | Trung bình | Cao | Ưu tiên tự động hóa luồng lõi (hold, confirm, cancel); E2E tập trung AC bắt buộc | Khoa |
| R7 | Các nhóm TC đặt mã hoặc dữ liệu mẫu lệch nhau; cột "Test cases (PA4)" của truy vết PA3 chưa điền | Cao | Trung bình | Chốt quy ước mã TC; cập nhật ma trận truy vết một lần trước khi nộp | Khoa, Trí |
| R8 | Không tuyển đủ 3 người dùng ngoài nhóm cho NFR-07 | Thấp | Trung bình | Lên danh sách sớm; có người dự phòng | Khôi |
| R9 | Rò rỉ bí mật/dữ liệu thật trong repo | Thấp | Cao | Dùng dữ liệu giả; kiểm tra trước khi commit; `.env` không commit | Tất cả |
| R10 | Lỗi giải phóng (`RELEASE_FAILED`) khó mô phỏng (NFR-03 "lỗi xử lý") | Trung bình | Trung bình | Chèn lỗi bằng mock/fault injection ở tầng repository | Trí |
| R11 | Bản đồ hiện diện nằm trong bộ nhớ một tiến trình: restart làm mất dữ liệu, kết quả mất heartbeat khó lặp lại | Trung bình | Trung bình | Kiểm riêng hai trường hợp (mất heartbeat; restart ⇒ dùng hạn 5 phút) bằng đồng hồ giả lập và khởi động lại tiến trình kiểm thử | Trí |
