import { OwnerSchedulePage } from '../features/owner/OwnerSchedulePage.jsx';
import { DirectBookingPage } from '../features/owner/DirectBookingPage.jsx';
import { FacilityManagementPage } from '../features/owner/FacilityManagementPage.jsx';
import { OwnerDashboardPage } from '../features/owner/OwnerDashboardPage.jsx';
import { LoginPage } from '../features/auth/LoginPage.jsx';
import { RegisterPage } from '../features/auth/RegisterPage.jsx';
import { createBrowserRouter, Link } from 'react-router-dom';
import { BookingConfirmedPage } from '../features/booking/BookingConfirmedPage.jsx';
import { BookingDetailPage } from '../features/booking/BookingDetailPage.jsx';
import { BookingsPage } from '../features/booking/BookingsPage.jsx';
import { CourtSelectionPage } from '../features/booking/CourtSelectionPage.jsx';
import { HoldPage } from '../features/booking/HoldPage.jsx';
import { NotificationsPage } from '../features/booking/NotificationsPage.jsx';
import { FacilityDetailPage } from '../features/discovery/FacilityDetailPage.jsx';
import { FacilitySearchPage } from '../features/discovery/FacilitySearchPage.jsx';
import { HomePage } from '../features/discovery/HomePage.jsx';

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
  { path: '/owner/direct-booking', element: <DirectBookingPage /> },
  { path: '/owner/schedule', element: <OwnerSchedulePage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/owner', element: <OwnerDashboardPage /> },
  { path: '/owner/facilities', element: <FacilityManagementPage /> },
  { path: '*', element: <NotFound /> },
]);
