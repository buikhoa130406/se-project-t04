import { createBrowserRouter, Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { FacilityDetailPage } from '../features/discovery/FacilityDetailPage.jsx';
import { FacilitySearchPage } from '../features/discovery/FacilitySearchPage.jsx';
import { HomePage } from '../features/discovery/HomePage.jsx';

function CourtSelectionHandoffPage() {
  const { facilityId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const date = searchParams.get('date') ?? '';
  const preselectedCount = location.state?.preselectedSlots?.length ?? 0;

  return (
    <main className="cc-main">
      <div className="cc-card">
        <h1>Màn chọn sân & giữ chỗ 5 phút (UI-06 — PA5-06)</h1>
        <p>
          Điểm nối từ <strong>PA5-04 (#66)</strong> sang <strong>PA5-06 (#68)</strong> cho cơ sở{' '}
          <code>#{facilityId}</code> {date ? `vào ngày ${date}` : ''}.
        </p>
        {preselectedCount > 0 && (
          <p>Đã truyền {preselectedCount} khung giờ dự kiến từ màn chi tiết cơ sở (chưa tạo Hold).</p>
        )}
        <div className="cc-form-actions">
          <Link
            to={`/facilities/${encodeURIComponent(facilityId)}${date ? `?date=${encodeURIComponent(date)}` : ''}`}
            className="cc-btn-primary"
          >
            Quay lại chi tiết cơ sở
          </Link>
          <Link to="/facilities" className="cc-btn-secondary">
            Về trang tìm kiếm
          </Link>
        </div>
      </div>
    </main>
  );
}

function LoginPlaceholderPage() {
  return (
    <main className="cc-main">
      <div className="cc-card">
        <h1>Đăng nhập (UI-03 — PA5-03)</h1>
        <p>Luồng xác thực người chơi và chủ sân được tích hợp từ Task PA5-03 (#65).</p>
        <Link to="/" className="cc-btn-primary">
          Về trang chủ
        </Link>
      </div>
    </main>
  );
}

function NotFound() {
  return (
    <main className="cc-main">
      <div className="cc-card">
        <h1>Không tìm thấy trang</h1>
        <Link to="/" className="cc-btn-primary">
          Về trang chủ
        </Link>
      </div>
    </main>
  );
}

export const router = createBrowserRouter([
  { path: '/', element: <HomePage /> },
  { path: '/facilities', element: <FacilitySearchPage /> },
  { path: '/facilities/:facilityId', element: <FacilityDetailPage /> },
  { path: '/facilities/:facilityId/select', element: <CourtSelectionHandoffPage /> },
  { path: '/login', element: <LoginPlaceholderPage /> },
  { path: '*', element: <NotFound /> },
]);
