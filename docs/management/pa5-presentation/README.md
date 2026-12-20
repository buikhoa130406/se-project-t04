# CourtConnect T04 — Bàn giao tài liệu luyện thuyết trình PA5

Bản pa5-065d8ba ngày 20/12/2026. Đã chạy đủ 218 ca Must, 217 Pass, TC-326 Fail vì P03 được gợi ý. Đạt 7/9 NFR. Safari iPhone có AC-22 Pass, 13 Partial, 25 Not run. NFR-01 chưa kết luận. NFR-07 chưa đạt. Tỷ lệ đã chốt theo MSSV là Khôi 0%, Khoa 45%, Trí 30%, Vĩ 25%.

## Tài liệu

- [Slide PowerPoint (18 slide)](T04-PA5-Presentation.pptx) — tải bằng nút Download raw file trên GitHub để mở trong PowerPoint.
- [Kịch bản thuyết trình tiếng Anh](T04-PA5-Presentation-Script-DRAFT.md) — lời thoại, phân chia người trình bày, thời lượng từng slide, chuyển đoạn và demo trực tiếp.
- [Bộ câu hỏi vấn đáp](T04-PA5-Viva-Questions-and-Answers-DRAFT.md) — 44 câu dự kiến, câu trả lời tiếng Anh và phần luyện tập theo vai trò.
- [Website demo](https://courtconnect-t04.malaysiawest.cloudapp.azure.com/) và [video working software](https://drive.google.com/file/d/1vr5fQivfR1zk0XA2zZAEGfKY7gCXsmLe/view).

## Phân chia hiện tại

| Thành viên | Slide | Thời lượng | Nội dung |
| --- | --- | --- | --- |
| Khoa | 1–4 và 17–18 | 5:00 | Giới thiệu, quản lý project, kiến trúc triển khai, AI usage và demo |
| Trí (@nmt1206) | 5–12 | 6:30 | Requirements, business rules, ADR, PostgreSQL, Booking/Hold, phân quyền, PA4 nghiệm thu, automation/CI và defect |
| Vĩ (@Lysivi2005) | 13–16 | 3:30 | Discovery, giao diện Player/Owner, load test Azure, NFR còn thiếu và retrospective |
| Tổng | 18 | 15:00 | Bao gồm 95 giây demo trực tiếp; sau đó tối đa 10 phút vấn đáp |

Phương án trên đang dự kiến ba người nói, chờ giảng viên đồng ý ngoại lệ cho Khôi. Nếu phải đủ bốn người, kịch bản có phương án dự phòng đổi slide 5–7; Khoa sẽ thông báo khi có quyết định.

## Việc Trí và Vĩ cần chuẩn bị

**Trí:** Ôn slide 5–12 theo lời thoại 2:45–9:15. Đối chiếu các yêu cầu, ADR và cơ chế kiểm soát trùng lịch với PA2/PA3; chuẩn bị giải thích migration/seed PostgreSQL, transaction, GiST, hold expiry/release, quyền truy cập, Playwright, coverage, cách tổng hợp 218 TC, CI và các lỗi đã sửa. Luyện phần Common questions và phần Trí trong bộ vấn đáp. Giải thích đúng phạm vi mình đã thực hiện và các kết quả nghiệm thu theo release.

**Vĩ:** Ôn slide 13–16 theo lời thoại 9:15–12:45. Chuẩn bị giải thích luồng tìm kiếm/lọc sân, UI đặt sân, lịch chủ sân, giao diện responsive, UC-06 E2E và cách đọc P95 đo tải Azure. Phân biệt rõ kết quả Chrome/WebKit emulation, Safari trên thiết bị thật và các tiêu chí NFR còn thiếu. Luyện phần Common questions và phần Vĩ trong bộ vấn đáp.

**Cả hai:** Tải PowerPoint, đọc lời thoại trước, tập nói tiếng Anh tự nhiên theo đúng thời lượng, mở demo để quen điều hướng và chuẩn bị trả lời vấn đáp chung. Nếu phát hiện sai claim kỹ thuật hoặc lời thoại chưa phù hợp với phần mình, ghi rõ slide/câu hỏi và dẫn chứng trên [issue #74](https://github.com/buikhoa130406/se-project-t04/issues/74) để Khoa đồng bộ.

Đề nghị phản hồi xác nhận đã nhận được tài liệu và góp ý trong ngày 20/12. Hoàn thành luyện phần cá nhân trước mốc chốt báo cáo/gói PA5 lúc 18:00 ngày 21/12 (ICT), sau đó tập chuyển đoạn và demo cùng nhóm.

Tài liệu luyện tập phục vụ buổi thuyết trình và vấn đáp. Slide PowerPoint được giữ trong gói PA5, còn lời thoại và bộ câu hỏi được lưu ở nhánh chuẩn bị thuyết trình để mọi người luyện tập.
