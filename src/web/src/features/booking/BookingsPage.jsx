import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatVnd } from '../discovery/discovery-api.js';
import {
  BOOKING_STATUS_LABELS,
  bookingIdOf,
  deriveBookingStatus,
  describeApiError,
  fetchBookings,
  isSignedIn,
} from './booking-api.js';
import { BookingHeader, formatDateTimeVn, SignInRequired } from './BookingHeader.jsx';

export function BookingsPage() {
  const signedIn = isSignedIn();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    if (!signedIn) return undefined;
    const controller = new AbortController();
    fetchBookings({ signal: controller.signal })
      .then(setData)
      .catch((err) => {
        if (err.name !== 'AbortError') setError(describeApiError(err, 'Không tải được danh sách đơn.'));
      });
    return () => controller.abort();
  }, [signedIn]);

  if (!signedIn) {
    return (
      <div className="cc-shell">
        <BookingHeader />
        <main className="cc-main">
          <SignInRequired message="Bạn cần đăng nhập để xem đơn đặt sân của mình." />
        </main>
      </div>
    );
  }

  const serverNow = data?.serverNow;
  const items = (data?.items ?? []).map((booking) => ({
    ...booking,
    displayStatus: deriveBookingStatus(booking, serverNow),
  }));
  const visible =
    statusFilter === 'ALL' ? items : items.filter((booking) => booking.displayStatus === statusFilter);

  return (
    <div className="cc-shell">
      <BookingHeader />
      <main className="cc-main">
        <section className="cc-card" aria-labelledby="bookings-heading">
          <div className="cc-schedule-toolbar">
            <h1 id="bookings-heading" className="cc-title">
              Đơn đặt sân của tôi
            </h1>
            <label className="cc-field">
              <span>Trạng thái</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="ALL">Tất cả</option>
                {Object.entries(BOOKING_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {error && (
            <div role="alert" className="cc-alert-error">
              {error}
            </div>
          )}

          {!data && !error ? (
            <p role="status" className="cc-empty">
              Đang tải danh sách đơn…
            </p>
          ) : data && visible.length === 0 ? (
            <div className="cc-empty" role="status">
              <p>{items.length === 0 ? 'Bạn chưa có đơn đặt sân nào.' : 'Không có đơn ở trạng thái này.'}</p>
              <Link to="/facilities" className="cc-btn-primary">
                Tìm sân để đặt
              </Link>
            </div>
          ) : (
            <ul className="cc-booking-list">
              {visible.map((booking) => {
                const id = bookingIdOf(booking);
                return (
                  <li key={id} className="cc-booking-row" data-testid="booking-row">
                    <div>
                      <strong>{booking.facilityName ?? `Đơn #${id}`}</strong>
                      <p className="cc-card-meta">
                        Mã đơn #{id}
                        {booking.earliestStartTime ? ` · Bắt đầu ${formatDateTimeVn(booking.earliestStartTime)}` : ''}
                        {booking.source === 'IN_PERSON' ? ' · Đặt tại quầy' : ''}
                      </p>
                    </div>
                    <span className={`cc-status cc-status-${String(booking.displayStatus).toLowerCase()}`}>
                      {BOOKING_STATUS_LABELS[booking.displayStatus] ?? booking.displayStatus}
                    </span>
                    <span className="cc-price">{formatVnd(booking.totalPrice)}</span>
                    <Link to={`/bookings/${encodeURIComponent(id)}`} className="cc-btn-secondary">
                      Xem chi tiết
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
