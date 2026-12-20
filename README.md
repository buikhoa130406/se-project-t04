# T04 CourtConnect — Sports Court Booking

Dự án môn Introduction to Software Engineering: tìm kiếm sân thể thao, đặt sân theo khung giờ và quản lý lịch sân.

## PA5 · đã nộp ngày 20/12/2026

- [Báo cáo, video và slide](pa/PA5/README.md) · [Mã nguồn](https://github.com/buikhoa130406/se-project-t04/tree/pa5-065d8ba) · [Triển khai](docs/deployment/PA5-DEPLOYMENT.md)
- [Nghiệm thu](docs/test/execution/pa5/final-acceptance-065d8ba.md) · [218 ca kiểm thử](docs/test/execution/pa5/T04-PA5-Case-Results.csv) · [Báo cáo tuần](docs/management/weekly/README.md)
- 217 ca đạt, TC-326 chưa đạt. NFR-07 chưa đạt và NFR-01 chưa đủ bằng chứng.

## Tổ chức công việc

- [PA5: phân công, thứ tự tích hợp và bàn giao](https://github.com/buikhoa130406/se-project-t04/issues/74)
- [Test Plan và ca kiểm thử PA4](docs/test/)
- **[PA3 tổng hợp: Word, PDF và nguồn thiết kế để review](pa/PA3/README.md)**
- **[Hướng dẫn PA3: task, phân công, thứ tự và nơi bàn giao](docs/design/README.md)**
- **[Quy tắc nhận task, thực hiện và review](docs/management/WORKING_AGREEMENT.md)**
- [GitHub Project](https://github.com/users/buikhoa130406/projects/1)
- [Issues](https://github.com/buikhoa130406/se-project-t04/issues)
- [Baseline PA2 đã nộp](pa/PA2/T04-PA2-SoftwareRequirementsSpecification.docx)
- [Nhật ký sử dụng AI](docs/ai-usage/README.md)

## Chạy bản phát triển

Yêu cầu Node.js 24 (CI dùng dòng 24), npm và một PostgreSQL 16 có cơ sở dữ liệu mà nhóm có thể truy cập. Có thể dùng bản PostgreSQL local hoặc máy chủ test của nhóm. Với bản nền, endpoint kiểm tra kết nối chỉ chạy `SELECT 1`; các module nghiệp vụ dùng migration và fixture của [#64](https://github.com/buikhoa130406/se-project-t04/issues/64).

1. Sao chép `.env.example` thành `.env` tại root rồi chỉnh `DATABASE_URL` và `API_PORT` theo môi trường. Tệp ví dụ minh họa một DB local tên `courtconnect`.
2. Chạy `npm ci`, rồi `npm run dev` từ root. Mở URL Vite in trong terminal (thường là http://localhost:5173). Trang kiểm tra kết nối gọi Express qua proxy cùng origin.
3. Kiểm tra trực tiếp bằng `curl http://localhost:3001/api/v1/health` nếu dùng cổng mặc định. Kết nối DB thành công trả `200` với `{"status":"ok","database":"ready"}`. Khi DB không truy cập được, API trả `503 DATABASE_UNAVAILABLE`.

Chạy trước khi gửi PR:

```sh
npm run lint
npm run build
npm run test:unit
```

`npm run build` xuất frontend vào `src/web/dist/`. `npm run start:api` chạy backend từ root. Ở môi trường HTTPS, cấu hình reverse proxy để phục vụ frontend và chuyển `/api/v1/` vào API.

- [Hướng dẫn dựng môi trường demo](docs/deployment/PA5-DEPLOYMENT.md)
- [Hồ sơ bản phát hành PA5](docs/deployment/PA5-RELEASE-NOTES.md)

### Gắn thêm module

- API nằm ở `src/api/src/modules/<module>/`. Router dùng đường dẫn tương đối, ví dụ `/auth/login`; Express gắn các router dưới `/api/v1` qua `createApp({ database, routers })`. Dùng `ApiError` trong `src/api/src/http/api-error.js` cho phản hồi lỗi nghiệp vụ. Test API import `createApp` và truyền DB/fixture phù hợp.
- Web nằm ở `src/web/src/features/<feature>/` và đăng ký màn tại `src/web/src/app/routes.jsx`. Dùng `apiRequest(path, { method, body, token, headers, signal })` từ `src/web/src/lib/api-client.js` cho cùng định dạng lỗi và đường dẫn API.
- Repo có một lockfile npm tại root. Khi cần thêm dependency, ghi rõ workspace bị ảnh hưởng và commit lại lockfile cùng PR. Làm trên nhánh riêng, cập nhật từ `origin/main` trước tích hợp và chạy lại các kiểm tra liên quan.

## Tổ chức repository

- `docs/management/`: kế hoạch, quy tắc làm việc và báo cáo tuần.
- `docs/requirements/`: tài liệu làm việc yêu cầu và mockup.
- `docs/design/`: thiết kế PA3 và hướng dẫn thực hiện.
- `docs/test/`: tài liệu kiểm thử.
- `docs/ai-usage/`: AI log theo PA và thành viên.
- `src/`: mã nguồn; thử nghiệm kỹ thuật được tách và mô tả phạm vi.
- `pa/PA0`–`pa/PA5`: tài liệu theo giai đoạn; baseline đã nộp không được âm thầm sửa lại.
