# Thiết kế kiểm thử — Booking & Hold (PA4 · 4.1.2 · UC-05–UC-08)

| Mục | Nội dung |
|---|---|
| Phạm vi | Mục 3 và 4 của template PA4: UC-05 (chọn sân và giữ chỗ), UC-06 (xác nhận), UC-07 (xem booking, thông báo), UC-08 (hủy booking); NFR-02, NFR-03 và các FR/BR liên quan |
| Người phụ trách | Nguyễn Minh Trí (@nmt1206) — Reviewer: @Lysivi2005 (đối chiếu UI/API, trạng thái, tính khả thi) |
| Phiên bản / ngày | v1.0 (bản đầy đủ, chờ review) — 28/11/2026 |
| Mã TC | TC-101–TC-169 (danh sách và ca chi tiết ở `docs/test/test-cases/booking.md`) |
| Nguồn | PA2 (SRS): UC-05–08, FR, BR, NFR, AC. PA3: ASR-G1–G3, ADR-002, API-01, API-HOLD, API-BOOK, DB-ATOM-02–06, DB-REL, DB-BV, DB-HIS, STM-01–03, UI-06/07/08/09/10 |
| Quy ước chung | `docs/test/test-plan.md` mục 2.5 (mã TC, dữ liệu mẫu, múi giờ, cách đo) |
| Lưu ý | Chỉ **thiết kế** kiểm thử. NFR-02 và NFR-03 là mục tiêu kiểm thử chưa thực thi; kết quả thực tế ở PA5 |

---

## 1. Phạm vi và yêu cầu liên quan

| Use case | Mục đích | FR | BR | NFR | AC |
|---|---|---|---|---|---|
| UC-05 Chọn sân và giữ chỗ | Chọn slot, bấm "Tiến hành đặt sân", giữ toàn bộ lựa chọn tối đa 5 phút | FR-01, FR-09, FR-10, FR-13, FR-23, FR-27, FR-32 | BR-02–BR-05, BR-08, BR-14 | NFR-02 | AC-02, 03, 12–18, 24, 37 |
| UC-06 Xác nhận booking | Xác nhận trước khi hết hạn; hết hạn, F5, đóng tab, hủy, đổi lựa chọn | FR-11, FR-12, FR-14, FR-15, FR-25, FR-26, FR-31 | BR-01, BR-06, BR-07, BR-15 | NFR-02, NFR-03 | AC-19–23, 35, 36, 38, 39 |
| UC-07 Xem booking và thông báo | Danh sách, chi tiết, trạng thái, thông báo hủy trong ứng dụng | FR-02, FR-15, FR-16, FR-30 | BR-16 | NFR-04, NFR-09 | AC-05, 32 |
| UC-08 Hủy booking | Hủy toàn bộ booking ≥ 3 giờ trước giờ bắt đầu sớm nhất | FR-02, FR-16, FR-28 | BR-09 | NFR-04 | AC-26, 27 |

**Phối hợp ngoài phạm vi issue này (chỉ kiểm điểm giao nhau):**

| Điểm giao | Nhóm TC sở hữu | TC của Booking |
|---|---|---|
| Đặt trực tiếp (IN_PERSON) và lịch chung | Owner TC-201–299 (Vĩ) | TC-123 (tranh chấp hold APP và direct hold) |
| Guest bấm "Tiến hành đặt sân" phải đăng nhập | Account/Discovery TC-001–099 (Khôi) | TC-114 |
| Thông báo chủ hủy booking | Owner TC-201–299 (Vĩ) | TC-156, TC-167 |

---

## 2. Dữ liệu, thời gian và quy ước dùng chung

### 2.1 Dữ liệu mẫu (theo Test Plan 2.5.2)

| Ký hiệu | Giá trị |
|---|---|
| F1 | Cơ sở #1 "CourtConnect Center" (Cầu lông, Thủ Đức, mở 06:00–22:00 `Asia/Ho_Chi_Minh`) của `owner1@test.courtconnect.local` |
| C1 | Court 1 của F1: 100.000đ/30 phút trước 18:30, 120.000đ/30 phút từ 18:30 |
| C2 | Court 2 của F1: 100.000đ/30 phút |
| F2 | Cơ sở #2 "Eastside Arena" của `owner2@test.courtconnect.local` (dùng khi cần cơ sở thứ hai) |
| P1, P2 | `player1@test.courtconnect.local`, `player2@test.courtconnect.local` (vai trò PLAYER) |
| G | Phiên Guest (chưa đăng nhập) |
| D | Ngày kiểm thử giả lập (ngày chơi). Ví dụ "D 18:00" là 18:00 ngày D, giờ địa phương (UTC+7) = `D 11:00Z` |
| K1, K2… | `Idempotency-Key` (UUID v4) sinh mới trong fixture |

### 2.2 Cách tạo mốc thời gian chính xác

| Nhu cầu | Cách thực hiện | Lý do |
|---|---|---|
| Biên 60 phút, 3 giờ (tính theo `serverNow`) | Đồng hồ tiêm được (`now`) ở tầng Service (unit) và đồng hồ giả lập ở API (integration) | Không phụ thuộc giờ thật; chính xác đến mili giây |
| Biên 5 phút của hold | Unit: tiêm `now = createdAt + 5:00.000`. Integration: tạo hold có `created_at` lùi (`expires_at = created_at + 5 phút`, DB-CON-04) để `expires_at` nằm cách `clock_timestamp()` một lượng biết trước (±1 s) | PA3 DB-ATOM-04 yêu cầu so với `clock_timestamp()` thật của DB, không dùng `now()` |
| Đo giải phóng ≤ 5,0 s | Dùng `expires_at` và `released_at` trong DB; lặp 10 lần, báo max và P95 | NFR-03 đo từ lúc hết hạn tới lúc DB nhả xong |
| Mất heartbeat | Dừng gọi `POST /holds/:holdId/heartbeat`; kiểm hold ở các mốc 29 s và 31 s | Thông số thiết kế PA3: 10 s / 30 s (xem 3.5) |
| Tạo booking sát giờ chơi | Chèn trực tiếp booking `CONFIRMED` bằng fixture (bỏ qua quy tắc 60 phút) | Quy tắc 60 phút chỉ áp dụng khi tạo hold |

### 2.3 Quy ước kết quả mong đợi

| Hạng mục | Quy ước |
|---|---|
| Mã lỗi | Theo PA3 API-01: 422 `SELECTION_INVALID`, 409 `SLOT_CONFLICT` (kèm `conflictedSlots`), 409 `HOLD_EXPIRED`, 404 `HOLD_NOT_FOUND`, 403 `NOT_OWNER`, 503 `RELEASE_FAILED`, 404 `BOOKING_NOT_FOUND`, 422 `CANCEL_DEADLINE_PASSED`, 409 `BOOKING_INVALID_STATE`, 422 `IDEMPOTENCY_KEY_REUSED`, 409 `IDEMPOTENCY_IN_FLIGHT` |
| Kiểm tra CSDL | Mọi TC ghi trạng thái bảng `hold`, `booking`, `schedule_entry` (cột `is_active`, `entry_type`) sau thao tác; "không đổi" nghĩa là không có dòng nghiệp vụ mới và không thay đổi trạng thái |
| Bản ghi idempotency | `api_request_result` có thể ghi từ chối nghiệp vụ mà không đổi dữ liệu nghiệp vụ (PA3 API-01); không tính vào "dòng nghiệp vụ" |
| Kết quả thực tế | Chỉ điền ở PA5 |

---

## 3. Thiết kế kiểm thử

### 3.1 Phân vùng tương đương (EP) và giá trị biên (BVA)

#### 3.1.1 Phân vùng tương đương

| # | Đầu vào / điều kiện | Phân vùng hợp lệ | Phân vùng không hợp lệ | Lý do áp dụng EP | TC |
|---|---|---|---|---|---|
| EP-01 | Số cơ sở trong một lựa chọn | 1 cơ sở | 2 cơ sở trở lên | Miền nhỏ nhưng nghiệp vụ cấm (BR-03, AC-14) | 102, 106 |
| EP-02 | Số sân trong một lựa chọn | 1 sân; nhiều sân với giờ bắt đầu và số slot khác nhau | Sân không ACTIVE (đã xóa mềm) | Nhiều sân là điểm khác biệt chính của PA2 (AC-13) | 101, 102, 109 |
| EP-03 | Tính liên tiếp trên mỗi sân | Các slot 30 phút liên tiếp | Có khoảng trống (18:00 và 19:00, bỏ 18:30) | Kiểm trước khi tách giá (DB-ATOM-02) | 102, 105 |
| EP-04 | Giờ bắt đầu slot | Đúng :00 hoặc :30, trong giờ mở cửa | Phút lẻ; ngoài giờ mở cửa; quá khứ | DB-CON-05, DB-BV-09 | 107, 109, 112 |
| EP-05 | Trạng thái slot được chọn | AVAILABLE | HELD, BOOKED, BLOCKED (UNAVAILABLE) | Quy tắc BR-02, UC-05 E3 | 103, 104, 115 |
| EP-06 | Vai trò và đăng nhập khi giữ chỗ | PLAYER đã đăng nhập | Guest | BR-14, FR-23 | 114 |
| EP-07 | Hold hiện có của người gọi khi tạo hold mới | Không có hold ACTIVE | Đã có 1 hold ACTIVE | DB-CON-02 (một hold ACTIVE mỗi người dùng) | 120 |
| EP-08 | `Idempotency-Key` | Khóa mới; cùng khóa + cùng payload (replay) | Cùng khóa + payload khác; đang xử lý | PA3 API-01 | 121, 122, 131 |
| EP-09 | Chủ sở hữu hold khi xác nhận | Người tạo hold | Người dùng khác; hold không tồn tại | FR-11, NFR-04 | 128, 129 |
| EP-10 | Trạng thái hold khi xác nhận | ACTIVE | EXPIRED, RELEASED, CONFIRMED | STM-01 | 125, 127, 130, 131 |
| EP-11 | Chủ sở hữu booking khi xem/hủy | Người đặt | Người chơi khác; Guest; booking không tồn tại | FR-02, NFR-04 | 149, 153, 154, 162, 169 |
| EP-12 | Trạng thái booking khi hủy | CONFIRMED (chưa bắt đầu) | CANCELLED_BY_PLAYER, CANCELLED_BY_OWNER, đã dùng/Completed | STM-03, 409 `BOOKING_INVALID_STATE` | 157, 163, 164 |
| EP-13 | Phạm vi hủy | Toàn bộ booking | Hủy riêng một sân | FR-28, AC-27 | 160, 161 |
| EP-14 | Số sân trong booking khi tính hạn hủy | Các sân cùng giờ bắt đầu | Các sân có giờ bắt đầu khác nhau (lấy giờ sớm nhất) | FR-28, DB-ATOM-05 | 157, 159 |
| EP-15 | Hình thái thay đổi giá sau khi đặt | Giá hiệu lực khi xác nhận | Giá hiện hành sau khi chủ đổi | DB-HIS (lưu `unit_price` lịch sử) | 151, 152 |
| EP-16 | Đồng hồ phía client khi tính thời gian hold | Đồng hồ client đúng | Đồng hồ client lệch (nhanh/chậm vài phút) | Hạn hold chỉ tính theo `serverNow`/`expiresAt` của máy chủ (UI-07) | 124 |

#### 3.1.2 Giá trị biên (BVA)

Chọn bước biên theo baseline: PA2/PA3 nêu mốc chính xác ("đúng 3 giờ được phép", "đúng 60 phút", "hold hợp lệ chỉ khi nhỏ hơn `expiresAt`").

| # | Đại lượng | Biên | Giá trị kiểm | Kết quả mong đợi | Lý do chọn biên | TC |
|---|---|---|---|---|---|---|
| BVA-01 | Số slot mỗi sân | 0 / 1 | 0 slot; 1 slot; 2 slot | 0: 422; 1, 2: 201 | Giới hạn dưới hợp lệ của một lựa chọn | 101, 102, 108 |
| BVA-02 | Khoảng cách giữa hai slot | liên tiếp / cách 30 phút | 18:00+18:30 (liên tiếp); 18:00+19:00 | liên tiếp: hợp lệ; cách quãng: 422 | Khoảng trống nhỏ nhất | 102, 105 |
| BVA-03 | Căn chỉnh :00/:30 | đúng mốc / lệch | 18:00, 18:30 hợp lệ; 18:15; 18:30:00.001 | lệch: 422 | DB-CON-05 kiểm cả giây và phần thập phân | 107 |
| BVA-04 | Hạn đặt trước của player (tính từ `serverNow`) | 60 phút | Đúng 60:00.000; 59:59.999; (AC-24: 17:00 và 17:01 cho slot 18:00) | 60:00 chấp nhận (201); dưới 60:00 từ chối (422) | AC-24, DB-BV-04: "≥ 60 phút" | 110, 111 |
| BVA-05 | Thời điểm so với quá khứ | `now` | Slot bắt đầu trước `now` | 422 | Điều kiện biên của FR-27 | 112 |
| BVA-06 | Hạn hold 5 phút | `expiresAt` | `createdAt` + 4:59.999; + 5:00.000; + 5:00.001 | 4:59.999: 201 CONFIRMED; từ 5:00.000: 409 `HOLD_EXPIRED` | DB-BV-02: hợp lệ chỉ khi nhỏ hơn `expiresAt` | 126, 127 |
| BVA-07 | Độ trễ giải phóng | 5,0 giây | 4,9 s; 5,0 s; 5,1 s | ≤ 5,0 s: đạt; 5,1 s: không đạt (ReleaseFailed) | NFR-03, DB-BV-03 | 137, 138 |
| BVA-08 | Hạn hủy 3 giờ | 3 giờ | Đúng 3:00:00.000; 2:59:59.999 (AC-26: 15:00 và 15:01 cho 18:00) | 3:00:00: 200; dưới: 422 `CANCEL_DEADLINE_PASSED` | AC-26, DB-BV-05 | 157, 158 |
| BVA-09 | Giờ bắt đầu sớm nhất khi nhiều sân | sân sớm hơn | C1 từ 18:00, C2 từ 19:00; hủy lúc 15:00:01 | Từ chối (lấy 18:00) | FR-28 "earliest start" | 159 |
| BVA-10 | Ngưỡng mất heartbeat (thông số thiết kế) | 30 giây | 29 s; 31 s | 29 s: giữ hold; 31 s: có thể nhả sớm | PA3 API-HOLD (xem 3.5); FR-26 không đảm bảo tức thì | 144, 145 |
| BVA-11 | Dung sai đếm ngược sau F5 | ≤ 2 giây | Còn 2:00 trước reload | Sau reload còn 2:00 ± 2 s, không về 5:00 | AC-22 "khoảng"; dung sai đề xuất (Test Plan 2.5.3) | 140 |
| BVA-12 | Mốc đổi giá 18:30 của C1 | 18:30 | Hai slot 18:00 và 18:30 | Tổng 220.000đ, tách thành hai khoảng giá | DB-ATOM-06 (ví dụ giá PA3) | 102 |

### 3.2 Bảng quyết định (Decision Tables)

Quy ước: Y = đúng, N = sai, "—" = không áp dụng. Mỗi rule khả thi có ít nhất một TC. Cột "Kết quả" dùng mã lỗi PA3.

#### DT-01 Tiến hành đặt sân / tạo hold (`POST /holds`, APP)

| Điều kiện / Hành động | R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 | R10 |
|---|---|---|---|---|---|---|---|---|---|---|
| C1 Đã đăng nhập | N | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| C2 Lựa chọn hợp lệ (1 cơ sở, ≥ 1 slot, :00/:30, liên tiếp, sân ACTIVE, trong giờ mở) | — | N | Y | Y | Y | Y | Y | Y | Y | Y |
| C3 Đặt trước ≥ 60 phút | — | — | N | Y | Y | Y | Y | Y | Y | Y |
| C4 Chưa có hold ACTIVE khác của người gọi | — | — | — | N | Y | Y | Y | Y | Y | Y |
| C5 Mọi slot còn trống | — | — | — | — | N | N | Y | Y | Y | Y |
| C6 Nguyên nhân slot không trống: người khác (O) / chủ đổi lịch (S) | — | — | — | — | O | S | — | — | — | — |
| C7 Tranh chấp đồng thời cùng slot (với hold APP khác hoặc direct hold của chủ) | — | — | — | — | — | — | Không | Thắng | Thua | — |
| C8 Gửi lại cùng `Idempotency-Key` | — | — | — | — | — | — | — | — | — | Y |
| **Kết quả HTTP** | 401 → chuyển UI-03 | 422 `SELECTION_INVALID` | 422 `SELECTION_INVALID` | Từ chối (mã chưa nêu ở PA3) | 409 `SLOT_CONFLICT` | 409 `SLOT_CONFLICT` hoặc 422 | 201 | 201 | 409 `SLOT_CONFLICT` | Trả lại phản hồi cũ |
| **Dữ liệu** | Không tạo hold | Không đổi | Không đổi | Không hold thứ hai | Rollback toàn bộ | Rollback toàn bộ | Tạo hold + `schedule_entry` HOLD | Chỉ người thắng ghi | Không ghi | Không thực hiện lại |
| **TC** | 114 | 105, 106, 107, 108, 109 | 111, 112, 113 | 120 | 115, 116 | 117 | 101, 102, 110, 124 | 118, 119, 123 | 118, 119, 123 | 121 (và 122 khi payload khác) |

Ghi chú: R7 gồm cả biên "đúng 60 phút" (TC-110) và kiểm `expiresAt` tính theo giờ máy chủ (TC-124). R8–R9: TC-118, 119 là hai người chơi tranh chấp; TC-123 là tranh chấp với direct hold của chủ. TC-103 (chỉ chọn slot, chưa bấm giữ chỗ) không phải một rule của DT-01 mà được kiểm ở STM-02 (X7). R10 với payload khác trả 422 `IDEMPOTENCY_KEY_REUSED` (TC-122).

#### DT-02 Xác nhận hold (`POST /holds/:holdId/confirm`)

| Điều kiện / Hành động | R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|---|
| C1 Hold tồn tại | N | Y | Y | Y | Y | Y | Y | Y | Y |
| C2 Hold thuộc người gọi | — | N | Y | Y | Y | Y | Y | Y | Y |
| C3 Trạng thái hold là ACTIVE | — | — | N | Y | Y | Y | Y | Y | Y |
| C4 `clock_timestamp()` < `expires_at` | — | — | — | N | Y | Y | Y | Y | Y |
| C5 Các khoảng giữ còn hợp lệ (kiểm lại) | — | — | — | — | N | Y | Y | Y | Y |
| C6 Gửi lại cùng khóa | — | — | — | — | — | N | Y | N | N |
| C7 Hai yêu cầu đồng thời / trùng lúc ReleaseJob | — | — | — | — | — | Không | Không | Hai confirm | Confirm + ReleaseJob |
| **Kết quả HTTP** | 404 `HOLD_NOT_FOUND` | 403 `NOT_OWNER` | 409 (đã nhả/hết hạn; `HOLD_EXPIRED`) | 409 `HOLD_EXPIRED` | 409 `SLOT_CONFLICT` | 201 CONFIRMED | 201 (phản hồi cũ) | 1 yêu cầu 201, còn lại bị từ chối | Đúng 1 kết quả nhất quán |
| **Dữ liệu** | Không đổi | Không đổi | Không booking | Không booking | Rollback | Hold→CONFIRMED, tạo booking, HOLD→BOOKING cùng giao dịch | Không tạo booking thứ hai | 1 booking | Hoặc booking, hoặc nhả; không cả hai |
| **TC** | 129 | 128 | 130 | 127, 137 | 134 | 125, 126 | 131 | 132 | 133 |

#### DT-03 Hủy booking (`POST /bookings/:bookingId/cancel`)

| Điều kiện / Hành động | R1 | R2 | R3 | R4 | R5 | R6 | R7 |
|---|---|---|---|---|---|---|---|
| C1 Booking tồn tại | N | Y | Y | Y | Y | Y | Y |
| C2 Booking thuộc người gọi | — | N | Y | Y | Y | Y | Y |
| C3 Trạng thái CONFIRMED và chưa dùng | — | — | N | Y | Y | Y | Y |
| C4 Giờ bắt đầu sớm nhất − `serverNow` ≥ 3 giờ | — | — | — | N | Y | Y | Y |
| C5 Yêu cầu hủy toàn bộ | — | — | — | — | N | Y | Y |
| C6 Hai yêu cầu hủy đồng thời | — | — | — | — | — | Không | Có |
| **Kết quả HTTP** | 404 `BOOKING_NOT_FOUND` | 403 `NOT_OWNER` | 409 `BOOKING_INVALID_STATE` | 422 `CANCEL_DEADLINE_PASSED` | Không hỗ trợ hủy riêng từng sân | 200, CANCELLED_BY_PLAYER | 1 yêu cầu 200, còn lại 409 |
| **Dữ liệu** | Không đổi | Không đổi | Không đổi | Không đổi | Không đổi | Mọi `schedule_entry` của booking `is_active = false` cùng giao dịch | Một lần hủy |
| **TC** | 169 | 162 | 163, 164 | 158, 159 | 161 | 157, 160, 165, 168 | 166, 167 |

#### DT-04 Giải phóng hold (hết hạn, hủy, mất hiện diện, F5, khởi động lại)

| Điều kiện / Hành động | R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 | R10 |
|---|---|---|---|---|---|---|---|---|---|---|
| C1 Hold đang ACTIVE, chưa xác nhận | Y | Y | Y | Y | Y | Y | Y | Y | Y | N (đã CONFIRMED) |
| C2 Sự kiện | Hết 5 phút | Hết 5 phút | Cancel/Back | Đổi lựa chọn | Mất heartbeat > 30 s (máy chủ phát hiện) | Mất heartbeat < 30 s | Mất kết nối nhưng không được phát hiện sớm | F5 | Khởi động lại tiến trình | Tới mốc hết hạn |
| C3 Giải phóng thành công | Y (≤ 5 s) | N | Y | Y | Y | — | Y (khi hết hạn) | — | Y (khi hết hạn) | — |
| **Kết quả** | EXPIRED/Releasing → RELEASED/Released; Confirm bị vô hiệu ngay; cho chọn lại sau khi nhả | EXPIRED/ReleaseFailed; 503 `RELEASE_FAILED`; ở lại UI-07; worker thử lại | 200 RELEASED hoặc 202; về UI-06 | Nhả hold cũ trước khi chọn mới | Nhả sớm (best effort) | Giữ hold | Nhả theo hạn 5 phút | Khôi phục hold, giữ thời gian còn lại | Dùng hạn 5 phút ban đầu | Không nhả; booking giữ BOOKED |
| **TC** | 137, 138 | 139 | 142 | 143 | 144 | 145 | 146 | 140, 141 | 147 | 133, 148 |

Phân biệt R5, R7 và R9: R5 (TC-144) kiểm máy chủ thấy ngừng heartbeat quá 30 giây và nhả sớm (thông số thiết kế, FR-26 không đảm bảo). R7 (TC-146) kiểm trường hợp không phát hiện sớm: hold vẫn phải được nhả muộn nhất lúc hết 5 phút. R9 (TC-147) kiểm khởi động lại tiến trình làm mất bản đồ hiện diện, nên dùng hạn 5 phút ban đầu.

#### DT-05 Xem booking và thông báo (UC-07)

| Điều kiện / Hành động | R1 | R2 | R3 | R4 | R5 | R6 |
|---|---|---|---|---|---|---|
| C1 Đã đăng nhập | N | Y | Y | Y | Y | Y |
| C2 Booking thuộc người gọi | — | Y | N | Y | Y | Y |
| C3 Có booking / thông báo | — | Có | Có | Không | Có | Có (chủ hủy) |
| **Kết quả** | 401, không xem được | Chỉ thấy booking của mình, đúng trạng thái và giá lịch sử | 403 `NOT_OWNER` | Danh sách rỗng | Chi tiết: cơ sở, sân, giờ, giá khi xác nhận | Thông báo trong app: lý do, booking, sân/giờ; không email/SMS |
| **TC** | 154 | 149, 150 | 153 | 155 | 151, 152 | 156 |

### 3.3 Chuyển đổi trạng thái (State Transition)

#### STM-01 Vòng đời hold

| # | Từ | Sự kiện | Đến | Hợp lệ? | TC |
|---|---|---|---|---|---|
| T1 | ACTIVE | Confirm trước hạn | CONFIRMED | Có | 125, 126 |
| T2 | ACTIVE | Hết 5 phút / yêu cầu nhả đã được chấp nhận / mất hiện diện | EXPIRED (Releasing) | Có | 137, 144 |
| T3 | EXPIRED | Nhả thành công | RELEASED (Released) | Có | 137, 138 |
| T4 | EXPIRED | Nhả thất bại | EXPIRED (ReleaseFailed), worker thử lại | Có | 139 |
| T5 | ACTIVE | Cancel/Back/đổi lựa chọn (`POST /release`) | RELEASED (200) hoặc EXPIRED/Releasing (202) | Có | 142, 143 |
| X1 | EXPIRED hoặc RELEASED | Confirm | CONFIRMED | **Không** (409) | 127, 130 |
| X2 | CONFIRMED | ReleaseJob/yêu cầu nhả | EXPIRED hoặc RELEASED | **Không** | 133, 148 |
| X3 | ACTIVE | Gia hạn tự động / reload | ACTIVE với `expiresAt` mới | **Không** (hạn cố định) | 136, 140, 141 |
| X4 | RELEASED | Tái kích hoạt | ACTIVE | **Không** (chọn lại tạo hold mới) | 137 |

#### STM-02 Vòng đời slot (trong phạm vi Booking)

| # | Từ | Sự kiện | Đến | Hợp lệ? | TC |
|---|---|---|---|---|---|
| S1 | AVAILABLE | Hold tạo thành công | HELD | Có | 101, 102 |
| S2 | HELD | Nhả (hết hạn/hủy/mất hiện diện) | AVAILABLE | Có | 137, 142, 144 |
| S3 | HELD | Confirm | BOOKED | Có | 125 |
| S4 | BOOKED | Player hủy | AVAILABLE | Có | 157, 160, 165 |
| X5 | HELD | Người khác chọn/giữ | HELD (cho người khác) | **Không** | 104, 115 |
| X6 | BOOKED | Người khác chọn/giữ | HELD | **Không** | 104 |
| X7 | HELD hoặc BOOKED | Chọn không qua "Tiến hành đặt sân" | Thay đổi trạng thái | **Không** (BR-04) | 103 |

Ghi chú: UNAVAILABLE (chặn, hết giờ mở) thuộc nhóm Owner; Booking chỉ kiểm slot bị chặn không chọn được (TC-104).

#### STM-03 Vòng đời booking

| # | Từ | Sự kiện | Đến | Hợp lệ? | TC |
|---|---|---|---|---|---|
| B1 | (hold ACTIVE) | Confirm | CONFIRMED | Có | 125 |
| B2 | CONFIRMED | Player hủy ≥ 3 giờ | CANCELLED_BY_PLAYER | Có | 157 |
| B3 | CONFIRMED | Chủ hủy do chặn/đổi giờ/xóa sân | CANCELLED_BY_OWNER | Có (phối hợp Owner) | 156, 167 |
| B4 | CONFIRMED | Qua giờ kết thúc slot cuối | Nhãn Completed (suy diễn, không lưu) | Có | 150 |
| X8 | CANCELLED_BY_PLAYER / OWNER | Hủy lần nữa | — | **Không** (409) | 163 |
| X9 | CANCELLED_* | Khôi phục | CONFIRMED | **Không** | 163 |
| X10 | CONFIRMED đã bắt đầu/Completed | Player hủy | — | **Không** | 164 |
| X11 | CONFIRMED | Hủy dưới 3 giờ | — | **Không** (422) | 158 |

### 3.4 Tính nguyên tử, đồng thời và đo thời gian

#### 3.4.1 Tính nguyên tử

| # | Tình huống | Điều phải đúng | Căn cứ | TC |
|---|---|---|---|---|
| AT-01 | Một slot trong lựa chọn bị người khác giữ | 0 slot bị giữ; không dòng `hold`/`schedule_entry` của người gọi | BR-05, FR-13, DB-ATOM-02 | 115 |
| AT-02 | Xung đột ở sân thứ hai trong lựa chọn nhiều sân | Sân thứ nhất cũng không bị giữ | ADR-002 | 116 |
| AT-03 | Lựa chọn bị chủ đổi lịch vô hiệu | Không giữ slot nào, báo slot sai | FR-32 | 117 |
| AT-04 | Xác nhận | Hold→CONFIRMED, tạo booking, HOLD→BOOKING cùng một giao dịch; lỗi giữa chừng thì rollback hết | DB-ATOM-04 | 125, 134 |
| AT-05 | Hủy booking nhiều sân | Tất cả `schedule_entry` của booking `is_active = false` cùng lúc | DB-ATOM-05 | 160 |
| AT-06 | Giải phóng hold | Mọi dòng HOLD bị vô hiệu và hold RELEASED trong cùng giao dịch | DB-REL | 137 |
| AT-07 | Replay | Booking và bản ghi idempotency cùng giao dịch; không có booking mà thiếu kết quả replay | API-01 | 131 |
| AT-08 | Deadlock (40P01) | Rollback toàn bộ và báo xung đột slot, không giữ một phần | DB-ATOM-03 | 119 |

#### 3.4.2 Kịch bản đồng thời

| # | Kịch bản | Cách thực hiện | Điều phải đúng | TC |
|---|---|---|---|---|
| CC-01 | Hai người cùng giữ một slot | `Promise.all` hai `POST /holds` cùng C1 19:00; lặp 10 lượt độc lập (reset giữa các lượt) | Mỗi lượt đúng 1 phản hồi 201 và 1 phản hồi 409; 0 booking trùng; không có lỗi 5xx | 118 |
| CC-02 | Hai lựa chọn nhiều sân chồng lấn thứ tự ngược nhau | A: C1 18:00 + C2 18:00; B: C2 18:00 + C1 18:00, gửi cùng lúc, lặp 10 lượt | Tối đa 1 hold thành công; không treo; không hold một phần (40P01 được xử lý) | 119 |
| CC-03 | Hold APP và direct hold cùng slot | Player và chủ đồng thời giữ C1 19:00 | Đúng 1 hold; bên còn lại 409 | 123 |
| CC-04 | Hai confirm của cùng hold | Hai phiên cùng `POST /confirm`, khóa khác nhau | Đúng 1 booking; không tạo booking thứ hai | 132 |
| CC-05 | Confirm so với ReleaseJob tại biên hết hạn | Gửi confirm sát `expiresAt` khi ReleaseJob chạy | Đúng một kết quả: booking, hoặc hold nhả; không cả hai | 133 |
| CC-06 | Hủy đồng thời | Hai yêu cầu hủy cùng booking; hoặc player hủy cùng lúc chủ hủy | Một lần hủy duy nhất; yêu cầu còn lại 409 `BOOKING_INVALID_STATE` | 166, 167 |

#### 3.4.3 Phương án đo NFR-02 và NFR-03 (mục tiêu kiểm thử, chưa thực thi)

| Hạng mục | NFR-02 | NFR-03 |
|---|---|---|
| Phép đo | Số hold ACTIVE và số booking trên cùng (court, slot) sau mỗi lượt | `released_at − expires_at` của hold hết hạn; thời điểm Confirm bị từ chối so với `expiresAt` |
| Số lượt | 10 lượt độc lập (theo NFR-02) | 10 mẫu (đề xuất) |
| Tiêu chí đạt | Mỗi lượt: đúng 1 hold thành công, 0 booking trùng | Mỗi mẫu ≤ 5,0 s; Confirm bị từ chối ngay từ `expiresAt`; có thông báo hết hạn; chọn lại ngay sau khi nhả |
| Truy vấn kiểm | Đếm `schedule_entry` active theo (court, khoảng) bằng 1; đếm `booking` theo hold | `SELECT released_at − expires_at FROM hold WHERE id = …` |
| Báo cáo | Số lượt đạt/10, mọi lượt thất bại kèm log | Max, P95, danh sách mẫu vượt ngưỡng |

### 3.5 Tiêu chí nghiệp vụ và thông số thiết kế

| Nội dung | Tiêu chí nghiệp vụ / NFR (đạt hay không) | Thông số thiết kế PA3 (giá trị cần đo) | TC |
|---|---|---|---|
| Thời hạn hold | Tối đa 5 phút, không gia hạn (BR-01, FR-31) | `expiresAt = createdAt + 5 phút`; confirm hợp lệ khi `clock_timestamp() < expires_at` | 126, 127, 136 |
| Giải phóng sau hết hạn | ≤ 5 giây (NFR-03) | `ReleaseJob` quét ≤ 1 giây | 137, 138 |
| Phát hiện bỏ tab/mất kết nối | Cố gắng phát hiện sớm, không đảm bảo tức thì (FR-26, AC-23) | Heartbeat mỗi 10 giây; nhả sớm sau 30 giây không có heartbeat | 144, 145, 146 |
| Khởi động lại tiến trình | Không có yêu cầu riêng | Bản đồ hiện diện nằm trong bộ nhớ; mất thì dùng hạn 5 phút | 147 |
| Reload | Giữ thời gian còn lại (FR-25) | `GET /holds/active`; heartbeat ngay sau khi khôi phục | 140, 141 |

TC cho FR-26 chỉ coi "đạt" khi hold được nhả muộn nhất lúc hết hạn; việc nhả sớm sau 30 giây là kỳ vọng thiết kế, ghi nhận riêng khi đo.

---

## 4. Truy vết yêu cầu → test case

| Yêu cầu | TC |
|---|---|
| FR-01 | 114, 154 |
| FR-02 | 149, 153, 162 |
| FR-08 | 104 |
| FR-09 | 101, 102, 103, 105, 106, 107, 108 |
| FR-10 | 101, 102, 118 |
| FR-11 | 125, 126, 128, 129, 130, 134 |
| FR-12 | 125, 131, 148 |
| FR-13 | 105, 115, 116, 118, 119 |
| FR-14 | 124, 127, 137, 139, 142, 143 |
| FR-15 | 125, 150, 151 |
| FR-16 | 149, 150, 151 |
| FR-19 | 152 (chỉ phần giá lịch sử của booking không đổi, DB-HIS; chức năng cập nhật giá thuộc Owner UC-10) |
| FR-21, FR-22 | 123, 165 |
| FR-23 | 114 |
| FR-25 | 140, 141 |
| FR-26 | 144, 145, 146, 147 |
| FR-27 | 110, 111, 112, 113 |
| FR-28 | 157, 158, 159, 160, 161, 163, 164, 165, 168, 169 |
| FR-30 | 156 |
| FR-31 | 135, 136 |
| FR-32 | 109, 115, 117 |
| BR-01 | 126, 127, 136 |
| BR-02 | 103, 104 |
| BR-03 | 102, 105, 106 |
| BR-04 | 101, 103 |
| BR-05 | 115, 116, 117 |
| BR-06 | 125 |
| BR-07 | 127, 137, 142, 144 |
| BR-08 | 110, 111 |
| BR-09 | 157, 158, 161 |
| BR-14 | 114 |
| BR-15 | 125 |
| BR-16 | 156 |
| NFR-02 | 118, 119, 123, 132, 133 |
| NFR-03 | 126, 127, 137, 138, 139, 140, 148 |
| NFR-04 | 128, 153, 162 |
| NFR-09 | 156 |

| AC | TC | AC | TC |
|---|---|---|---|
| AC-02, AC-03 | 114 | AC-21 | 142, 143 |
| AC-05 | 149 | AC-22 | 140 |
| AC-12 | 103 | AC-23 | 144 |
| AC-13 | 102 | AC-24 | 110, 111 |
| AC-14 | 106 | AC-26 | 157, 158 |
| AC-15 | 101, 102 | AC-27 | 161 |
| AC-16 | 104 | AC-32 | 156 |
| AC-17 | 115 | AC-33 | 123 |
| AC-18 | 118 | AC-35 | 127, 130 |
| AC-19 | 125 | AC-36 | 128 |
| AC-20 | 137 | AC-37 | 115, 117 |
| AC-38 | 135 | AC-39 | 136 |

---

## 5. Điểm mở và tự kiểm tra

### 5.1 Điểm mở (ghi trong Issue #44)

| # | Điểm mở | Ảnh hưởng | Cần xác nhận với |
|---|---|---|---|
| 1 | PA3 chưa nêu mã lỗi khi người dùng tạo hold thứ hai trong lúc đã có hold ACTIVE (`DB-CON-02`); PA2 không có quy tắc này | TC-120 ghi kỳ vọng "bị từ chối, không có hold thứ hai", chưa ghi mã | Reviewer, Khoa |
| 2 | Confirm một hold đã RELEASED (do Cancel/Back) hoặc đã CONFIRMED trả mã nào (PA3 chỉ nêu `HOLD_EXPIRED`) | TC-130, TC-131 | Reviewer |
| 3 | Khi owner đổi lịch làm slot trong lựa chọn không hợp lệ: 409 `SLOT_CONFLICT` hay 422 `SELECTION_INVALID` | TC-117 chấp nhận một trong hai, ghi nhận mã thực tế | Reviewer |
| 4 | Thời điểm Completed: PA3 suy diễn khi đến giờ kết thúc slot cuối; PA2 để mở tập trạng thái booking | TC-150, TC-164 | Reviewer, Khoa |
| 5 | Dung sai F5 ≤ 2 giây là đề xuất (Test Plan) | TC-140 | Khoa |
| 6 | Cách mô phỏng lỗi giải phóng (fault injection ở repository) cần xác nhận khả thi trong PA5 | TC-139 | Reviewer |

### 5.2 Tự kiểm tra

| Tiêu chí hoàn thành | Trạng thái |
|---|---|
| Đủ UC-05–08 và yêu cầu liên quan | Đạt (bảng 1, mục 4) |
| Phủ luồng thành công, ngoại lệ, biên, nguyên tử và hold | Đạt (3.1–3.4) |
| Mỗi rule khả thi trong bảng quyết định có ≥ 1 TC | Đạt (DT-01–DT-05) |
| Expected result kiểm tra được, có mã lỗi PA3 | Đạt |
| NFR-02, NFR-03 ghi là mục tiêu kiểm thử chưa thực thi | Đạt (3.4.3) |
| Không có kết quả giả định, không có file thừa | Đạt |
