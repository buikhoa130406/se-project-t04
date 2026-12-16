import { createBrowserRouter, Link } from 'react-router-dom';
import { FacilityManagementPage } from '../features/owner/FacilityManagementPage.jsx';
import { OwnerDashboardPage } from '../features/owner/OwnerDashboardPage.jsx';

function OwnerSchedulePlaceholderPage() {
  return (
    <main className="cc-main">
      <div className="cc-card">
        <span className="cc-badge">UI-14 · UC-11, UC-12</span>
        <h1 className="cc-title">Lịch sân & thay đổi lịch chủ sân</h1>
        <p className="cc-card-meta">
          Điểm nối cho phần của @buikhoa130406 (giao diện preview/apply đổi lịch, mốc 24 giờ và
          xử lý 409 AFFECTED_BOOKINGS_CHANGED theo API PR #77).
        </p>
        <div className="cc-form-actions">
          <Link to="/owner" className="cc-btn-primary">
            Quay lại bảng điều khiển chủ sân
          </Link>
          <Link to="/owner/facilities" className="cc-btn-secondary">
            Quản lý cơ sở, sân & giá
          </Link>
        </div>
      </div>
    </main>
  );
}

function DirectBookingPlaceholderPage() {
  return (
    <main className="cc-main">
      <div className="cc-card">
        <span className="cc-badge">UI-15 · UC-13</span>
        <h1 className="cc-title">Đặt sân tại quầy (2 bước)</h1>
        <p className="cc-card-meta">
          Điểm nối cho phần của @buikhoa130406 (đặt trực tiếp 2 bước miễn mốc 60 phút trên lịch dùng
          chung theo API PR #77).
        </p>
        <div className="cc-form-actions">
          <Link to="/owner" className="cc-btn-primary">
            Quay lại bảng điều khiển chủ sân
          </Link>
          <Link to="/owner/facilities" className="cc-btn-secondary">
            Quản lý cơ sở, sân & giá
          </Link>
        </div>
      </div>
    </main>
  );
}

function NotFound() {
  return (
    <main className="cc-main">
      <div className="cc-card">
        <h1>Không tìm thấy trang</h1>
        <Link to="/owner" className="cc-btn-primary">
          Về bảng điều khiển chủ sân
        </Link>
      </div>
    </main>
  );
}

export const router = createBrowserRouter([
  { path: '/', element: <OwnerDashboardPage /> },
  { path: '/owner', element: <OwnerDashboardPage /> },
  { path: '/owner/facilities', element: <FacilityManagementPage /> },
  { path: '/owner/schedule', element: <OwnerSchedulePlaceholderPage /> },
  { path: '/owner/direct-booking', element: <DirectBookingPlaceholderPage /> },
  { path: '*', element: <NotFound /> },
]);
