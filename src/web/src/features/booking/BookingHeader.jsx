import { Link, NavLink } from 'react-router-dom';
import { isSignedIn } from './booking-api.js';

const VN_TIME_ZONE = 'Asia/Ho_Chi_Minh';

export function BookingHeader() {
  const signedIn = isSignedIn();
  return (
    <header className="cc-header">
      <div className="cc-brand">
        <Link to="/" className="cc-logo">
          CourtConnect
        </Link>
        <nav className="cc-nav" aria-label="Điều hướng người chơi">
          <NavLink to="/facilities" className="cc-nav-link">
            Tìm sân
          </NavLink>
          {signedIn ? (
            <>
              <NavLink to="/bookings" className="cc-nav-link">
                Đơn đặt của tôi
              </NavLink>
              <NavLink to="/notifications" className="cc-nav-link">
                Thông báo
              </NavLink>
            </>
          ) : (
            <Link to="/login" className="cc-btn-outline">
              Đăng nhập
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

export function SignInRequired({ message = 'Bạn cần đăng nhập để xem nội dung này.' }) {
  return (
    <div className="cc-card cc-empty" role="alert">
      <p>{message}</p>
      <Link to="/login" className="cc-btn-primary">
        Đăng nhập
      </Link>
    </div>
  );
}

export function toVietnamDateKey(isoString) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: VN_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(isoString));
  const pick = (type) => parts.find((part) => part.type === type)?.value;
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

export function formatDateVn(isoString) {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VN_TIME_ZONE,
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(isoString));
}

export function formatDateTimeVn(isoString) {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VN_TIME_ZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(isoString));
}
