import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { formatTimeVn, formatVnd } from '../discovery/discovery-api.js';
import {
  BOOKING_STATUS_LABELS,
  canPlayerCancel,
  cancelBooking,
  CANCEL_REASON_LABELS,
  deriveBookingStatus,
  describeApiError,
  fetchBooking,
  isSignedIn,
} from './booking-api.js';
import {
  BookingHeader,
  formatDateTimeVn,
  formatDateVn,
  SignInRequired,
  toVietnamDateKey,
} from './BookingHeader.jsx';

export function BookingDetailPage() {
  const { bookingId } = useParams();
  const signedIn = isSignedIn();
  const [booking, setBooking] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [success, setSuccess] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    (signal) =>
      fetchBooking(bookingId, { signal })
        .then((data) => {
          setBooking(data);
          setLoadError('');
        })
        .catch((err) => {
          if (err.name !== 'AbortError') setLoadError(describeApiError(err, 'Không tải được chi tiết đơn.'));
        }),
    [bookingId],
  );

  useEffect(() => {
    if (!signedIn) return undefined;
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [signedIn, load]);

  async function handleCancel() {
    setBusy(true);
    setActionError('');
    try {
      await cancelBooking(bookingId, reason);
      setSuccess('Đã hủy toàn bộ đơn đặt sân. Các khung giờ đã được trả lại lịch chung.');
      setConfirming(false);
      setReason('');
    } catch (err) {
      setActionError(describeApiError(err));
    } finally {
      setBusy(false);
      load();
    }
  }

  if (!signedIn) {
    return (
      <div className="cc-shell">
        <BookingHeader />
        <main className="cc-main">
          <SignInRequired message="Bạn cần đăng nhập để xem chi tiết đơn." />
        </main>
      </div>
    );
  }

  const serverNow = booking?.serverNow;
  const displayStatus = deriveBookingStatus(booking, serverNow);
  const cancellable = canPlayerCancel(booking, serverNow);
  const items = booking?.items ?? [];

  return (
    <div className="cc-shell">
      <BookingHeader />
      <main className="cc-main">
        <nav aria-label="Breadcrumb" className="cc-card-meta">
          <Link to="/bookings">← Đơn đặt của tôi</Link>
        </nav>

        {loadError && !booking ? (
          <div className="cc-card cc-empty" role="alert">
            <p>{loadError}</p>
            <Link to="/bookings" className="cc-btn-primary">
              Về danh sách đơn
            </Link>
          </div>
        ) : !booking ? (
          <p role="status" className="cc-empty">
            Đang tải chi tiết đơn…
          </p>
        ) : (
          <section className="cc-card" aria-labelledby="booking-detail-heading">
            <div className="cc-card-top">
              <h1 id="booking-detail-heading" className="cc-title">
                Đơn #{bookingId}
              </h1>
              <span
                className={`cc-status cc-status-${String(displayStatus).toLowerCase()}`}
                data-testid="booking-status"
              >
                {BOOKING_STATUS_LABELS[displayStatus] ?? displayStatus}
              </span>
            </div>

            {success && (
              <div role="status" className="cc-alert-success">
                {success}
              </div>
            )}
            {actionError && (
              <div role="alert" className="cc-alert-error">
                {actionError}
              </div>
            )}

            <dl className="cc-summary">
              <div>
                <dt>Cơ sở</dt>
                <dd>{booking.facilityName ?? `#${booking.facilityId}`}</dd>
              </div>
              {booking.earliestStartTime && (
                <div>
                  <dt>Bắt đầu sớm nhất</dt>
                  <dd>{formatDateTimeVn(booking.earliestStartTime)}</dd>
                </div>
              )}
              {booking.createdAt && (
                <div>
                  <dt>Ngày tạo</dt>
                  <dd>{formatDateTimeVn(booking.createdAt)}</dd>
                </div>
              )}
              <div>
                <dt>Hình thức</dt>
                <dd>{booking.source === 'IN_PERSON' ? 'Đặt tại quầy' : 'Đặt qua ứng dụng'}</dd>
              </div>
              {booking.status === 'CANCELLED_BY_OWNER' && (
                <div>
                  <dt>Lý do hủy</dt>
                  <dd data-testid="cancel-reason">
                    {CANCEL_REASON_LABELS[booking.cancelReason] ?? booking.cancelReason ?? 'Chủ sân thay đổi lịch'}
                  </dd>
                </div>
              )}
              {booking.status === 'CANCELLED_BY_PLAYER' && booking.cancelNote && (
                <div>
                  <dt>Ghi chú hủy</dt>
                  <dd>{booking.cancelNote}</dd>
                </div>
              )}
            </dl>

            <table className="cc-table">
              <caption className="cc-visually-hidden">Sân và khung giờ trong đơn</caption>
              <thead>
                <tr>
                  <th scope="col">Sân</th>
                  <th scope="col">Ngày</th>
                  <th scope="col">Khung giờ</th>
                  <th scope="col">Giá (tại thời điểm giữ chỗ)</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={`${item.courtId}|${item.startTime}`}>
                    <td>{item.courtName ?? `Sân #${item.courtId}`}</td>
                    <td>{formatDateVn(item.startTime)}</td>
                    <td>
                      {formatTimeVn(item.startTime)} – {formatTimeVn(item.endTime)}
                    </td>
                    <td>{formatVnd(item.price ?? item.unitPrice)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" colSpan={3}>
                    Tổng tiền
                  </th>
                  <td>
                    <strong>{formatVnd(booking.totalPrice)}</strong>
                  </td>
                </tr>
              </tfoot>
            </table>

            {booking.status === 'CONFIRMED' && displayStatus !== 'COMPLETED' && (
              <div className="cc-cancel-box">
                <h2 className="cc-subtitle">Hủy đơn</h2>
                <p className="cc-card-meta">
                  Chỉ hủy được toàn bộ đơn (không hủy riêng từng sân) khi còn ít nhất 3 giờ trước giờ bắt đầu sớm
                  nhất. Muốn đổi lịch, hãy hủy đơn này rồi đặt đơn mới.
                </p>
                {!cancellable ? (
                  <p role="status" className="cc-alert-info" data-testid="cancel-unavailable">
                    Đã quá hạn hủy: còn dưới 3 giờ trước giờ bắt đầu sớm nhất.
                  </p>
                ) : confirming ? (
                  <div className="cc-confirm-panel" role="group" aria-label="Xác nhận hủy đơn">
                    <label className="cc-field">
                      <span>Lý do hủy (không bắt buộc)</span>
                      <input value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)} />
                    </label>
                    <div className="cc-form-actions">
                      <button type="button" className="cc-btn-danger" disabled={busy} onClick={handleCancel}>
                        {busy ? 'Đang hủy…' : 'Xác nhận hủy toàn bộ đơn'}
                      </button>
                      <button
                        type="button"
                        className="cc-btn-secondary"
                        disabled={busy}
                        onClick={() => setConfirming(false)}
                      >
                        Giữ lại đơn
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="cc-btn-danger" onClick={() => setConfirming(true)}>
                    Hủy đơn đặt sân
                  </button>
                )}
              </div>
            )}

            {booking.status !== 'CONFIRMED' && booking.facilityId && items[0]?.startTime && (
              <div className="cc-form-actions">
                <Link
                  to={`/facilities/${encodeURIComponent(booking.facilityId)}/select?date=${toVietnamDateKey(items[0].startTime)}`}
                  className="cc-btn-primary"
                >
                  Đặt lại tại cơ sở này
                </Link>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
