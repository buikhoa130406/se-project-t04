import { createBrowserRouter, Link, useSearchParams } from 'react-router-dom';
import { BookingConfirmedPage } from '../features/booking/BookingConfirmedPage.jsx';
import { BookingDetailPage } from '../features/booking/BookingDetailPage.jsx';
import { BookingsPage } from '../features/booking/BookingsPage.jsx';
import { CourtSelectionPage } from '../features/booking/CourtSelectionPage.jsx';
import { HoldPage } from '../features/booking/HoldPage.jsx';
import { NotificationsPage } from '../features/booking/NotificationsPage.jsx';
import { FacilityDetailPage } from '../features/discovery/FacilityDetailPage.jsx';
import { FacilitySearchPage } from '../features/discovery/FacilitySearchPage.jsx';
import { HomePage } from '../features/discovery/HomePage.jsx';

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

function OwnerDirectBookingPlaceholderPage() {
  const [searchParams] = useSearchParams();
  const facilityId = searchParams.get('facilityId') ?? '';

  return (
    <main className="cc-main">
      <div className="cc-card">
        <h1>Đặt sân tại quầy (UI-15 — PA5-08 #70 / PR #89)</h1>
        <p>
          Lượt giữ chỗ đặt tại quầy (<code>IN_PERSON</code>)
          {facilityId ? ` cho cơ sở #${facilityId}` : ''} được xử lý và xác nhận tại màn này khi
          ghép với PR #89.
        </p>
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
  { path: '/facilities/:facilityId/select', element: <CourtSelectionPage /> },
  { path: '/holds/:holdId', element: <HoldPage /> },
  { path: '/bookings', element: <BookingsPage /> },
  { path: '/bookings/:bookingId', element: <BookingDetailPage /> },
  { path: '/bookings/:bookingId/confirmed', element: <BookingConfirmedPage /> },
  { path: '/notifications', element: <NotificationsPage /> },
  { path: '/owner/direct-booking', element: <OwnerDirectBookingPlaceholderPage /> },
  { path: '/login', element: <LoginPlaceholderPage /> },
  { path: '*', element: <NotFound /> },
]);
