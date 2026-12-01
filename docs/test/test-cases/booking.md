# Danh sách và đặc tả test case — Booking & Hold (PA4 · 4.1.2 · TC-101–TC-169)

| Mục | Nội dung |
|---|---|
| Phạm vi | UC-05 (giữ chỗ), UC-06 (xác nhận), UC-07 (xem booking), UC-08 (hủy booking); NFR-02, NFR-03 |
| Người phụ trách | Nguyễn Minh Trí (@nmt1206) — Reviewer: @Lysivi2005 |
| Phiên bản / ngày | v1.0 (bản đầy đủ, chờ review) — 28/11/2026 |
| Thiết kế liên quan | `docs/test/test-design/booking.md` (EP/BVA §3.1, bảng quyết định §3.2, chuyển trạng thái §3.3, nguyên tử/đồng thời §3.4) |
| Quy ước | `docs/test/test-plan.md` mục 2.5; tên TC theo mẫu Action + Function + Condition; "Automated?" là dự kiến; kết quả thực tế chỉ ở PA5 |
| Dữ liệu | F1, C1, C2, P1, P2, D, K1… như `test-design/booking.md` mục 2.1 (tài khoản và dữ liệu giả lập) |

Ký hiệu ưu tiên: **C** = Critical, **H** = High, **M** = Medium, **L** = Low.

---

## 1. Danh sách test case

### 1.1 UC-05 — Chọn sân và giữ chỗ (TC-101–TC-124)

| ID | Title | Req. / UC | Technique | Priority | Automated? |
|---|---|---|---|---|---|
| TC-101 | Verify Proceed to booking holds one slot on one court | FR-09, FR-10, BR-04, AC-15 / UC-05 | EP, BVA | H | Yes |
| **TC-102** | Verify Proceed to booking holds multi-court selection with different start times and slot counts | FR-09, FR-10, BR-03, AC-13, AC-15 / UC-05 | EP, BVA, Decision table | C | Yes |
| TC-103 | Verify slot selection alone creates no hold and leaves slots selectable by others | FR-09, BR-02, BR-04, AC-12 / UC-05 | State transition | H | Yes |
| TC-104 | Verify held, booked or blocked slots cannot be selected | FR-08, BR-02, AC-16 / UC-05 (E3) | EP, State transition | H | Yes |
| TC-105 | Verify Proceed to booking rejects non-consecutive slots on one court | FR-09, FR-13, BR-03 / UC-05 | EP, BVA | H | Yes |
| TC-106 | Verify Proceed to booking rejects selection spanning two facilities | FR-09, BR-03, AC-14 / UC-05 | EP | H | Yes |
| TC-107 | Verify Proceed to booking rejects start time not aligned to 30 minutes | FR-09, DB-CON-05 / UC-05 | EP, BVA | M | Yes |
| TC-108 | Verify Proceed to booking rejects empty selection | FR-09 / UC-05 | BVA | M | Yes |
| TC-109 | Verify Proceed to booking rejects slot outside operating hours or on inactive court | FR-32, DB-BV-09 / UC-05 | EP | H | Yes |
| TC-110 | Verify player Proceed to booking is accepted exactly 60 minutes before start | FR-27, BR-08, AC-24 / UC-05 | BVA | H | Yes |
| TC-111 | Verify player Proceed to booking is rejected 59 minutes 59 seconds before start | FR-27, BR-08, AC-24 / UC-05 | BVA | H | Yes |
| TC-112 | Verify Proceed to booking rejects slot starting in the past | FR-27 / UC-05 | EP | M | Yes |
| TC-113 | Verify returning to selection applies the current time cutoff | FR-27 / UC-05, UC-06 | BVA | M | Yes |
| TC-114 | Verify guest Proceed to booking requires login and creates no hold | FR-01, FR-23, BR-14, AC-02, AC-03 / UC-02, UC-05 | Decision table | H | Yes |
| **TC-115** | Verify Proceed to booking rejects all slots when one slot is held by another user | FR-13, FR-32, BR-05, AC-17, AC-37 / UC-05 | Decision table | C | Yes |
| TC-116 | Verify Proceed to booking rejects all courts when one court's slot conflicts in a multi-court selection | FR-13, BR-05, ADR-002 / UC-05 | Decision table | C | Yes |
| TC-117 | Verify Proceed to booking rejects selection invalidated by owner schedule change | FR-32, BR-05, AC-37 / UC-05 | Decision table | H | Yes |
| **TC-118** | Verify concurrent Proceed to booking on one slot yields exactly one hold in 10 runs | FR-13, NFR-02, AC-18 / UC-05 | Concurrency | C | Yes |
| TC-119 | Verify concurrent Proceed to booking on overlapping multi-court selections leaves no partial hold | NFR-02, DB-ATOM-03 / UC-05 | Concurrency | C | Yes |
| TC-120 | Verify second Proceed to booking is rejected while own hold is active | DB-CON-02 / UC-05 | EP, State transition | M | Yes |
| TC-121 | Verify repeated Proceed to booking with same Idempotency-Key returns one hold | FR-10, API-01 / UC-05 | EP | H | Yes |
| TC-122 | Verify reused Idempotency-Key with different payload is rejected | API-01 / UC-05 | EP | M | Yes |
| TC-123 | Verify player hold and owner direct hold on one slot yield exactly one hold | NFR-02, FR-21, BR-13, AC-33 / UC-05, UC-13 | Concurrency | C | Yes |
| TC-124 | Verify hold expiry follows server time despite client clock skew | FR-14, API-01 / UC-05, UC-06 | EP | M | Yes |

### 1.2 UC-06 — Xác nhận booking (TC-125–TC-148)

| ID | Title | Req. / UC | Technique | Priority | Automated? |
|---|---|---|---|---|---|
| TC-125 | Verify Confirm booking succeeds for own active hold and auto-confirms atomically | FR-11, FR-12, FR-15, BR-06, BR-15, AC-19 / UC-06 | Decision table, State transition | C | Yes |
| TC-126 | Verify Confirm booking is accepted at 4 minutes 59.999 seconds after hold creation | FR-11, BR-01, NFR-03, DB-BV-02 / UC-06 | BVA | C | Yes |
| **TC-127** | Verify Confirm booking is rejected at 5 minutes 0.000 seconds with HOLD_EXPIRED | FR-14, BR-01, BR-07, NFR-03, AC-20, AC-35 / UC-06 | BVA, State transition | C | Yes |
| TC-128 | Verify Confirm booking rejects hold of another user | FR-11, NFR-04, AC-36 / UC-06 | Decision table | H | Yes |
| TC-129 | Verify Confirm booking rejects unknown hold identifier | FR-11 / UC-06 (E3) | EP | M | Yes |
| TC-130 | Verify Confirm booking rejects released hold | FR-11, FR-14, AC-35 / UC-06 | State transition | H | Yes |
| TC-131 | Verify repeated Confirm with same Idempotency-Key creates one booking | FR-12, API-01 / UC-06 | EP | H | Yes |
| TC-132 | Verify concurrent Confirm from two sessions creates one booking | NFR-02, DB-ATOM-04 / UC-06 | Concurrency | H | Yes |
| TC-133 | Verify concurrent Confirm and ReleaseJob at expiry yield one consistent outcome | NFR-02, NFR-03, DB-ATOM-04 / UC-06 | Concurrency, State transition | C | Yes |
| TC-134 | Verify Confirm booking rejects hold when held ranges are no longer valid | FR-11, DB-ATOM-04 / UC-06 | Decision table | M | Yes |
| TC-135 | Verify confirmation screen shows facility, courts, times and remaining time | FR-31, AC-38 / UC-06 | EP | M | No |
| TC-136 | Verify hold is not extended and expires at five minutes | FR-31, BR-01, AC-39 / UC-06 | State transition, BVA | H | Yes |
| **TC-137** | Verify expiry disables Confirm, shows notice, releases within 5 seconds and allows reselection | FR-14, BR-07, NFR-03, AC-20 / UC-06 | BVA, State transition | C | Yes |
| TC-138 | Verify release latency at 4.9, 5.0 and 5.1 seconds boundary | NFR-03, DB-BV-03 / UC-06 | BVA | H | Yes |
| TC-139 | Verify release failure shows error and blocks continuation | FR-14, NFR-03 / UC-06 | State transition | M | Yes |
| TC-140 | Verify reload preserves remaining hold time | FR-25, NFR-03, AC-22 / UC-06 | State transition, BVA | H | Yes |
| TC-141 | Verify reload after expiry shows expiry and does not restart timer | FR-25, FR-14 / UC-06 | State transition | H | Yes |
| TC-142 | Verify Cancel or Back releases hold immediately | FR-14, BR-07, AC-21 / UC-06 | State transition | H | Yes |
| TC-143 | Verify changing selection releases previous hold | FR-14, AC-21 / UC-06 | State transition | M | Yes |
| TC-144 | Verify missing heartbeat beyond 30 seconds triggers early release | FR-26, BR-07, AC-23 / UC-06 | State transition, BVA | M | Yes |
| TC-145 | Verify heartbeat gap shorter than 30 seconds keeps the hold | FR-26 / UC-06 | BVA | M | Yes |
| TC-146 | Verify disconnection without early detection releases hold at expiry | FR-26 / UC-06 | State transition | M | Yes |
| TC-147 | Verify server restart with active holds falls back to five-minute expiry | FR-26, DB-REL / UC-06 | State transition | H | Yes (script) |
| TC-148 | Verify confirmed booking slots remain booked after the hold period | FR-12, NFR-03 / UC-06 | State transition | H | Yes |

### 1.3 UC-07 — Xem booking và thông báo (TC-149–TC-156)

| ID | Title | Req. / UC | Technique | Priority | Automated? |
|---|---|---|---|---|---|
| TC-149 | Verify player views only own bookings | FR-02, FR-16, AC-05 / UC-07 | EP | H | Yes |
| TC-150 | Verify booking list shows confirmed, cancelled and derived Completed statuses | FR-15, FR-16 / UC-07, STM-03 | State transition, EP | H | Yes |
| TC-151 | Verify booking detail shows facility, courts, times and price at confirmation | FR-15, FR-16 / UC-07 | EP | H | Yes |
| TC-152 | Verify owner price change does not alter price of existing booking | FR-19 (chỉ hệ quả lên booking; chức năng cập nhật giá thuộc Owner UC-10), DB-HIS / UC-07 | State transition | H | Yes |
| TC-153 | Verify player cannot open another player's booking | FR-02, NFR-04 / UC-07 | Decision table | H | Yes |
| TC-154 | Verify guest cannot access booking list | FR-01 / UC-07 | EP | M | Yes |
| TC-155 | Verify empty booking and notification lists show an empty state | UC-07 (E1) | EP | L | No |
| TC-156 | Verify owner-cancelled booking notification shows reason, booking and slots in-app only | FR-30, NFR-09, BR-16, AC-32 / UC-07, UC-09 | EP | H | Yes |

### 1.4 UC-08 — Hủy booking (TC-157–TC-169)

| ID | Title | Req. / UC | Technique | Priority | Automated? |
|---|---|---|---|---|---|
| TC-157 | Verify cancel is accepted exactly 3 hours before earliest start | FR-28, BR-09, AC-26 / UC-08 | BVA | C | Yes |
| **TC-158** | Verify cancel is rejected 2 hours 59 minutes 59 seconds before earliest start | FR-28, BR-09, AC-26 / UC-08 | BVA, Decision table | C | Yes |
| TC-159 | Verify cancel uses earliest start across courts with different start times | FR-28, DB-ATOM-05 / UC-08 | BVA | H | Yes |
| TC-160 | Verify cancel of multi-court booking releases all slots atomically | FR-28, BR-09, DB-ATOM-05 / UC-08 | Decision table, State transition | C | Yes |
| TC-161 | Verify cancelling a single court of a booking is not allowed | FR-28, BR-09, AC-27 / UC-08 | EP | H | Yes |
| TC-162 | Verify cancel is rejected for another player's booking | FR-02, NFR-04 / UC-08 | Decision table | H | Yes |
| TC-163 | Verify cancel is rejected for already cancelled booking | FR-28 / UC-08, STM-03 | State transition | H | Yes |
| TC-164 | Verify cancel is rejected for booking already used or completed | FR-28 / UC-08, STM-03 | State transition | M | Yes |
| TC-165 | Verify cancelled slots become available and selectable immediately | FR-22, FR-28 / UC-08 | State transition | H | Yes |
| TC-166 | Verify concurrent cancel requests yield exactly one cancellation | FR-28, DB-ATOM-05 / UC-08 | Concurrency | H | Yes |
| TC-167 | Verify player cancel and owner cancel race yields one consistent outcome | FR-28, DB-ATOM-05, DB-ATOM-06 / UC-08, UC-09 | Concurrency | M | Yes |
| TC-168 | Verify changing a booking requires cancel and a new booking | FR-28 / UC-08 (A1) | State transition | M | Yes |
| TC-169 | Verify cancel is rejected for unknown booking | FR-28 / UC-08 | EP, Decision table | M | Yes |

### 1.5 Thống kê

| Nhóm | Số TC | Critical | High | Medium | Low |
|---|---|---|---|---|---|
| UC-05 (101–124) | 24 | 6 | 11 | 7 | 0 |
| UC-06 (125–148) | 24 | 5 | 11 | 8 | 0 |
| UC-07 (149–156) | 8 | 0 | 6 | 1 | 1 |
| UC-08 (157–169) | 13 | 3 | 6 | 4 | 0 |
| **Tổng** | **69** | **14** | **34** | **20** | **1** |

Các TC in đậm (TC-102, 115, 118, 127, 137, 158) có đặc tả chi tiết ở mục 2.

---

## 2. Đặc tả chi tiết các ca ưu tiên

### TC-102 — Verify Proceed to booking holds multi-court selection with different start times and slot counts

| Thuộc tính | Nội dung |
|---|---|
| Req. / UC | FR-09, FR-10, BR-03, BR-04, AC-13, AC-15 / UC-05 |
| Technique / Priority / Automated? | EP, BVA, Decision table (DT-01 R7) / Critical / Yes (Playwright + Jest) |
| Preconditions | P1 đã đăng nhập, không có hold ACTIVE. `serverNow` = D 15:00 (≥ 60 phút trước 18:00). F1 mở 06:00–22:00; C1 và C2 trống ngày D. Giá C1: 100.000đ trước 18:30, 120.000đ từ 18:30; C2: 100.000đ |
| Test data | Facility = F1. Lựa chọn: C1 [18:00, 18:30]; C2 [19:00, 19:30, 20:00] (giờ địa phương; UTC: `11:00Z, 11:30Z` và `12:00Z, 12:30Z, 13:00Z`). Idempotency-Key = K1 |
| Test steps | 1. P1 mở UI-06 ngày D của F1, chọn 5 slot nói trên.<br>2. Trước khi bấm tiếp, đếm dòng `hold` và `schedule_entry` mới; đăng nhập P2 mở UI-06 và quan sát 5 slot.<br>3. P1 bấm "Tiến hành đặt sân" (`POST /api/v1/holds`, K1).<br>4. Kiểm tra phản hồi, màn hình UI-07 và CSDL.<br>5. P2 tải lại UI-06. |
| Expected result | Bước 2: chưa có hold nào; P2 thấy 5 slot AVAILABLE (BR-04).<br>Bước 3–4: 201 Created; hold `status = ACTIVE`, `source = APP`; `expiresAt = createdAt + 5 phút`. Một cơ sở, hai sân. Tổng tiền 520.000đ (C1: 100.000 + 120.000; C2: 3 × 100.000); C1 tách hai khoảng giá tại 18:30, C2 gộp một khoảng 19:00–20:30 theo `unit_price` (DB-ATOM-06). `schedule_entry` HOLD: 3 dòng `is_active = true`. UI-07 hiển thị cơ sở, các sân, khung giờ, tổng tiền, đếm ngược ≈ 05:00; không có bước thanh toán (BR-15).<br>Bước 5: P2 thấy 5 slot HELD và không chọn được. Không có dòng `booking`. |
| Postconditions | 5 slot ở trạng thái HELD đến khi xác nhận hoặc hết hạn; hold ACTIVE của P1 duy nhất |
| Actual result | Chỉ điền ở PA5 |

### TC-115 — Verify Proceed to booking rejects all slots when one slot is held by another user

| Thuộc tính | Nội dung |
|---|---|
| Req. / UC | FR-13, FR-32, BR-05, AC-17, AC-37 / UC-05 |
| Technique / Priority / Automated? | Decision table (DT-01 R5), nguyên tử (AT-01) / Critical / Yes |
| Preconditions | P2 đang có hold ACTIVE trên C1 18:30–19:00 ngày D. P1 đã mở UI-06 **trước đó** (lưới của P1 vẫn hiển thị 18:30 trống). `serverNow` = D 15:00. P1 không có hold |
| Test data | Facility = F1. P1 chọn C1 [18:00, 18:30, 19:00]; K1 |
| Test steps | 1. Ghi số dòng `hold` và `schedule_entry` ACTIVE hiện có (chỉ của P2).<br>2. P1 bấm "Tiến hành đặt sân" (`POST /holds`, K1) với lựa chọn trên.<br>3. Kiểm tra phản hồi, màn hình UI-06 và CSDL.<br>4. Kiểm tra hold của P2. |
| Expected result | 409 `SLOT_CONFLICT` kèm `conflictedSlots` chứa C1 18:30. Không có hold nào cho P1; `schedule_entry` ACTIVE vẫn chỉ gồm dòng của P2 (18:00 và 19:00 **không** bị giữ). UI báo slot 18:30 bị chiếm, bỏ toàn bộ lựa chọn và làm mới lưới (18:30 HELD; 18:00, 19:00 AVAILABLE). Hold của P2 vẫn ACTIVE, `expiresAt` không đổi |
| Postconditions | Dữ liệu nghiệp vụ không đổi; có thể có một bản ghi idempotency của lần bị từ chối |
| Actual result | Chỉ điền ở PA5 |

### TC-118 — Verify concurrent Proceed to booking on one slot yields exactly one hold in 10 runs

| Thuộc tính | Nội dung |
|---|---|
| Req. / UC | FR-13, NFR-02, AC-18 / UC-05 |
| Technique / Priority / Automated? | Concurrency (CC-01), DT-01 R8–R9 / Critical / Yes (Jest + Supertest, PostgreSQL thật) |
| Preconditions | P1 và P2 có token hợp lệ, không có hold ACTIVE. C1 19:00–19:30 ngày D trống. `serverNow` = D 15:00. Môi trường integration với `btree_gist` |
| Test data | Facility = F1; cả hai chọn C1 [19:00]; mỗi yêu cầu dùng khóa riêng (K1 cho P1, K2 cho P2); 10 lượt, reset fixture trước mỗi lượt |
| Test steps | Lặp lượt 1…10:<br>1. Reset dữ liệu (xóa hold/schedule_entry của lượt trước).<br>2. Đặt rào đồng bộ rồi gửi đồng thời `POST /holds` của P1 và P2 (`Promise.all`).<br>3. Ghi mã HTTP và thân phản hồi của hai yêu cầu.<br>4. Truy vấn: số `schedule_entry` active theo (C1, 19:00), số hold ACTIVE, số `booking`.<br>Sau lượt 10: tổng hợp kết quả. |
| Expected result | Mỗi lượt: đúng một yêu cầu 201 và một yêu cầu 409 `SLOT_CONFLICT`; không có 5xx (lỗi ràng buộc 23P01 và 40P01 được ánh xạ thành 409). Số `schedule_entry` active tại (C1, 19:00) = 1; số hold ACTIVE = 1; số `booking` = 0. Đạt NFR-02 khi cả 10/10 lượt thỏa |
| Postconditions | Mỗi lượt chỉ còn dữ liệu của người thắng; fixture được reset |
| Actual result | Chỉ điền ở PA5 (ghi số lượt đạt trên 10, log lượt lỗi nếu có) |

### TC-127 — Verify Confirm booking is rejected at 5 minutes 0.000 seconds with HOLD_EXPIRED

| Thuộc tính | Nội dung |
|---|---|
| Req. / UC | FR-14, BR-01, BR-07, NFR-03, AC-20, AC-35 / UC-06 |
| Technique / Priority / Automated? | BVA (BVA-06), State transition (STM-01 X1), DT-02 R4 / Critical / Yes |
| Preconditions | P1 có hold H ACTIVE trên C1 [18:00, 18:30] ngày D; `expiresAt = createdAt + 5 phút` (DB-CON-04). ReleaseJob **tạm dừng** để chứng minh từ chối là do thời gian, không do hold đã bị nhả |
| Test data | Unit: `createdAt = T0`, `now` tiêm = T0 + 5:00.000 và T0 + 5:00.001. Integration: hold có `created_at` lùi sao cho `expires_at = clock_timestamp() − 1 s`; Idempotency-Key = K3 |
| Test steps | 1. (Unit) Gọi `confirmHold(H, now = T0 + 5:00.000)`; lặp với T0 + 5:00.001.<br>2. (Integration) `POST /holds/H/confirm` (K3) với hold đã quá `expires_at` 1 s.<br>3. Kiểm tra CSDL.<br>4. (E2E) Mở UI-07 khi đếm ngược về 0 và bấm "Xác nhận". |
| Expected result | Bước 1–2: 409 `HOLD_EXPIRED`. Bước 3: không có dòng `booking`; hold **không** CONFIRMED (còn ACTIVE hoặc EXPIRED); `schedule_entry` không chuyển sang BOOKING. Bước 4: nút xác nhận bị vô hiệu ngay khi hết hạn, hiện thông báo hết hạn (UI-07). Đối chứng TC-126: ở T0 + 4:59.999 xác nhận thành công (201) |
| Postconditions | Không có booking; các slot được ReleaseJob nhả khi chạy lại (xem TC-137) |
| Actual result | Chỉ điền ở PA5 |

### TC-137 — Verify expiry disables Confirm, shows notice, releases within 5 seconds and allows reselection

| Thuộc tính | Nội dung |
|---|---|
| Req. / UC | FR-14, BR-07, NFR-03, AC-20 / UC-06 |
| Technique / Priority / Automated? | BVA (BVA-07), State transition (STM-01 T2–T3), DT-04 R1 / Critical / Yes (Jest + Playwright) |
| Preconditions | P1 có hold H ACTIVE trên C1 [18:00, 18:30] ngày D, đang mở UI-07; P2 đang mở UI-06 cùng ngày. ReleaseJob chạy (quét ≤ 1 s, PA3) |
| Test data | Facility = F1; 10 mẫu (10 hold tạo lần lượt); đo bằng `expires_at` và `released_at` trong DB; Idempotency-Key = K4 cho lần chọn lại |
| Test steps | Mỗi mẫu:<br>1. Chờ đến `serverNow ≥ expiresAt` (đồng hồ hold hiển thị 00:00).<br>2. Quan sát UI-07 và gọi `POST /holds/H/confirm`.<br>3. Truy vấn `hold` mỗi 100 ms đến khi `status = RELEASED`; ghi `released_at − expires_at`.<br>4. P2 tải lại UI-06.<br>5. P1 quay lại chọn sân và chọn lại cùng slot (`POST /holds`, K4).<br>Sau 10 mẫu: tính max và P95. |
| Expected result | Bước 2: nút xác nhận bị vô hiệu ngay khi hết hạn, có thông báo hết hạn; confirm trả 409 `HOLD_EXPIRED`. Bước 3: hold đi qua EXPIRED/Releasing sang RELEASED/Released; mọi `schedule_entry` HOLD `is_active = false`; `released_at − expires_at ≤ 5,0 s` ở **cả 10 mẫu** (NFR-03). Bước 4: P2 thấy slot AVAILABLE. Bước 5: chọn lại thành công (201), hold mới là bản ghi khác (không tái dùng hold cũ) |
| Postconditions | Hold cũ RELEASED; hold mới ACTIVE ở bước 5 (cần dọn trước mẫu kế tiếp) |
| Actual result | Chỉ điền ở PA5 (ghi max, P95, mẫu vượt ngưỡng) |

### TC-158 — Verify cancel is rejected 2 hours 59 minutes 59 seconds before earliest start

| Thuộc tính | Nội dung |
|---|---|
| Req. / UC | FR-28, BR-09, AC-26 / UC-08 |
| Technique / Priority / Automated? | BVA (BVA-08), Decision table (DT-03 R4) / Critical / Yes |
| Preconditions | P1 có booking BK `CONFIRMED` trên C1 [18:00, 18:30] ngày D (tạo bằng fixture, bỏ qua quy tắc 60 phút). Đồng hồ giả lập `serverNow` = D 15:00:01 (còn 2 giờ 59 phút 59 giây) |
| Test data | Booking BK; biến thể B: `serverNow` = D 15:01:00 (AC-26). Đối chứng TC-157: `serverNow` = D 15:00:00.000 thì hủy được |
| Test steps | 1. P1 mở chi tiết BK (UI-10).<br>2. Bấm "Hủy booking" và xác nhận.<br>3. Kiểm tra phản hồi, UI và CSDL.<br>4. Lặp bước 1–3 với biến thể B. |
| Expected result | 422 `CANCEL_DEADLINE_PASSED`; UI-10 hiển thị lý do từ chối (dưới 3 giờ). `booking.status` vẫn `CONFIRMED`, `cancelled_at` rỗng; `schedule_entry` BOOKING vẫn `is_active = true`; không tạo thông báo; slot vẫn BOOKED với người khác |
| Postconditions | Dữ liệu không đổi |
| Actual result | Chỉ điền ở PA5 |

---

## 3. Điểm mở và tự kiểm tra

### 3.1 Điểm mở

| # | Điểm mở | TC liên quan |
|---|---|---|
| 1 | Mã lỗi khi tạo hold thứ hai lúc đã có hold ACTIVE (`DB-CON-02`) chưa nêu ở PA3; PA2 không có quy tắc | TC-120 |
| 2 | Mã khi Confirm hold đã RELEASED hoặc đã CONFIRMED (PA3 chỉ nêu `HOLD_EXPIRED`) | TC-130, TC-131 |
| 3 | Owner đổi lịch làm lựa chọn không hợp lệ: 409 `SLOT_CONFLICT` hay 422 `SELECTION_INVALID` | TC-117 |
| 4 | Thời điểm Completed của booking | TC-150, TC-164 |
| 5 | Dung sai F5 ≤ 2 giây (đề xuất Test Plan) | TC-140 |
| 6 | Mô phỏng lỗi giải phóng (fault injection) ở PA5 | TC-139 |

Chi tiết xem `docs/test/test-design/booking.md` mục 5.1.

### 3.2 Tự kiểm tra

| Tiêu chí | Trạng thái |
|---|---|
| Đủ UC-05–08, có luồng thành công, ngoại lệ, biên, nguyên tử, đồng thời, hold | Đạt |
| 69 TC (TC-101–169), mã duy nhất, tên theo Action + Function + Condition | Đạt |
| Mỗi rule trong DT-01–DT-05 có ≥ 1 TC (xem `test-design/booking.md` mục 3.2) | Đạt |
| 6 ca chi tiết ưu tiên (TC-102, 115, 118, 127, 137, 158) có preconditions, test data, steps, expected, postconditions | Đạt |
| NFR-02 (10 lượt) và NFR-03 (≤ 5,0 s) là mục tiêu kiểm thử, chưa thực thi | Đạt |
| Không có kết quả thực tế giả định | Đạt |
