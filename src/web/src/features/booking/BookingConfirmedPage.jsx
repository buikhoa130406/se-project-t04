import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { formatTimeVn, formatVnd } from '../discovery/discovery-api.js';
import { describeApiError, fetchBooking, isSignedIn } from './booking-api.js';
import { BookingHeader, formatDateTimeVn, formatDateVn, SignInRequired } from './BookingHeader.jsx';

export function BookingConfirmedPage() {
  const { bookingId } = useParams();
  const location = useLocation();
  const signedIn = isSignedIn();
  const summary = location.state?.booking;
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!signedIn) return undefined;
    const controller = new AbortController();
    fetchBooking(bookingId, { signal: controller.signal })
      .then(setBooking)
      .catch((err) => {
        if (err.name !== 'AbortError') setError(describeApiError(err, 'Không tải được chi tiết đơn.'));
      });
    return () => controller.abort();
  }, [bookingId, signedIn]);

  if (!signedIn) {
    return (
      <div className="cc-shell">
        <BookingHeader />
        <main className="cc-main">
          <SignInRequired />
        </main>
      </div>
    );
  }

  const view = { ...(summary ?? {}), ...(booking ?? {}) };
  const items = view.items ?? location.state?.hold?.items ?? [];
  const facilityName = view.facilityName ?? location.state?.facilityName;

  return (
    <div className="cc-shell">
      <BookingHeader />
      <main className="cc-main">
        <section className="cc-card cc-success-card" aria-labelledby="booking-confirmed-heading">
          <span className="cc-badge cc-badge-success">Đã xác nhận</span>
          <h1 id="booking-confirmed-heading" className="cc-title">
            Đặt sân thành công
          </h1>
          <p className="cc-card-meta">
            Mã đơn <strong data-testid="booking-id">#{bookingId}</strong>
            {view.createdAt ? ` · tạo lúc ${formatDateTimeVn(view.createdAt)}` : ''}
          </p>

          {error && !summary && (
            <div role="alert" className="cc-alert-error">
              {error}
            </div>
          )}

          <dl className="cc-summary">
            {facilityName && (
              <div>
                <dt>Cơ sở</dt>
                <dd>{facilityName}</dd>
              </div>
            )}
            {(view.earliestStartTime || items[0]?.startTime) && (
              <div>
                <dt>Ngày chơi</dt>
                <dd>{formatDateVn(view.earliestStartTime ?? items[0].startTime)}</dd>
              </div>
            )}
            <div>
              <dt>Tổng tiền</dt>
              <dd>
                <strong>{formatVnd(view.totalPrice)}</strong>
              </dd>
            </div>
          </dl>

          {items.length > 0 && (
            <ul className="cc-info-list">
              {items.map((item) => (
                <li key={`${item.courtId}|${item.startTime}`} className="cc-info-row">
                  <span>{item.courtName ?? `Sân #${item.courtId}`}</span>
                  <span>
                    {formatTimeVn(item.startTime)} – {formatTimeVn(item.endTime)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <p className="cc-card-meta">
            Thanh toán được xác nhận thủ công tại cơ sở. Bạn có thể hủy toàn bộ đơn khi còn ít nhất 3 giờ trước giờ
            bắt đầu sớm nhất.
          </p>

          <div className="cc-form-actions">
            <Link to={`/bookings/${encodeURIComponent(bookingId)}`} className="cc-btn-primary">
              Xem chi tiết đơn
            </Link>
            <Link to="/bookings" className="cc-btn-secondary">
              Đơn đặt của tôi
            </Link>
            <Link to="/facilities" className="cc-btn-secondary">
              Tiếp tục tìm sân
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
