# Báo cáo tuần T04

Ghi chú đối chiếu sau khi nộp PA5. Biên bản gốc được giữ nguyên. Với W04–W07, mở Files changed của PR để tải bản Word.

| Tuần | Hồ sơ | Ghi chú |
|---|---|---|
| W01 | [Word](W01-status.docx) | Đã lưu |
| W02 | [Word](W02-status.docx) | Đã lưu |
| W03 | [Word](W03-status.docx) | Báo cáo ghi 5 commit, 0 PR. Cuối ngày 01/11 tại 3102ce1 có 6 commit, 1 PR merge. |
| W04 | [#23](https://github.com/buikhoa130406/se-project-t04/pull/23) | Phân biệt hai mốc W03. Tại a9bdfb3 có 21 commit và 5 PR merge. |
| W05 | [#41](https://github.com/buikhoa130406/se-project-t04/pull/41) | Biên bản xác nhận #8 ngày 15/11, đóng ngày 17/11. #21 chuyển sang kỳ tổng hợp W06. |
| W06 | [#53](https://github.com/buikhoa130406/se-project-t04/pull/53) | Đối chiếu #17, #19 và #21 trước khi dùng tổng task cho các tuần sau. |
| W07 | [#62](https://github.com/buikhoa130406/se-project-t04/pull/62) | Sáu commit đến 02b0f71 thuộc nhánh báo cáo, vào main ngày 09/12 qua #61. |
| W08 | [Word](W08-status.docx) · [#83](https://github.com/buikhoa130406/se-project-t04/pull/83) | Đính chính bên dưới. |

## Đính chính mốc Git W07–W08

Chọn commit trên tuyến chính của main lúc cuối ngày theo giờ Việt Nam. Sau đó đếm tất cả commit tổ tiên, kể cả commit nguồn đã merge.

| Mốc | SHA | Commit tăng / tổng | PR merge tăng / tổng |
|---|---|---|---|
| W06 · 27/11 | 92f478f | 8 / 29 | 3 / 8 |
| W07 · 06/12 | 92f478f | 0 / 29 | 0 / 8 |
| W08 · 12/12 | 83261a2 | 42 / 71 | 8 / 16 |

Kiểm tra bằng **git rev-list --count 92f478f..83261a2**, **git rev-list --count 83261a2** và **git log --first-parent --merges --oneline 92f478f..83261a2**.

Ngoài #75–#80, đã mở [#81](https://github.com/buikhoa130406/se-project-t04/pull/81) và [#82](https://github.com/buikhoa130406/se-project-t04/pull/82) ngày 11/12, [#84](https://github.com/buikhoa130406/se-project-t04/pull/84) lúc 23:10 và [#85](https://github.com/buikhoa130406/se-project-t04/pull/85) lúc 23:59:41 ngày 12/12. Mốc mở PR chỉ xác nhận có bàn giao. Xem [bảng nghiệm thu](../../test/execution/pa5/final-acceptance-065d8ba.md).
