import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatTimeVn } from '../discovery/discovery-api.js';
import {
  CANCEL_REASON_LABELS,
  describeApiError,
  fetchNotifications,
  isSignedIn,
  markNotificationRead,
} from './booking-api.js';
import { BookingHeader, formatDateTimeVn, formatDateVn, SignInRequired } from './BookingHeader.jsx';

const PAGE_SIZE = 20;

export function NotificationsPage() {
  const signedIn = isSignedIn();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(
    (signal) =>
      fetchNotifications({ unreadOnly, page, limit: PAGE_SIZE }, { signal })
        .then((result) => {
          setData(result);
          setError('');
        })
        .catch((err) => {
          if (err.name !== 'AbortError') setError(describeApiError(err, 'Không tải được thông báo.'));
        }),
    [unreadOnly, page],
  );

  useEffect(() => {
    if (!signedIn) return undefined;
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [signedIn, load]);

  async function handleMarkRead(notificationId) {
    try {
      await markNotificationRead(notificationId);
      setData((previous) => ({
        ...previous,
        unreadCount: Math.max(0, (previous?.unreadCount ?? 1) - 1),
        items: (previous?.items ?? [])
          .map((item) => (String(item.id) === String(notificationId) ? { ...item, isRead: true } : item))
          .filter((item) => !unreadOnly || !item.isRead),
      }));
    } catch (err) {
      setError(describeApiError(err));
    }
  }

  if (!signedIn) {
    return (
      <div className="cc-shell">
        <BookingHeader />
        <main className="cc-main">
          <SignInRequired message="Bạn cần đăng nhập để xem thông báo." />
        </main>
      </div>
    );
  }

  const items = data?.items ?? [];

  return (
    <div className="cc-shell">
      <BookingHeader />
      <main className="cc-main">
        <section className="cc-card" aria-labelledby="notifications-heading">
          <div className="cc-schedule-toolbar">
            <div>
              <h1 id="notifications-heading" className="cc-title">
                Thông báo trong ứng dụng
              </h1>
              <p className="cc-card-meta" data-testid="unread-count">
                {data ? `${data.unreadCount ?? 0} thông báo chưa đọc` : ''}
              </p>
            </div>
            <label className="cc-checkbox">
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(event) => {
                  setUnreadOnly(event.target.checked);
                  setPage(1);
                }}
              />
              Chỉ hiện chưa đọc
            </label>
          </div>

          {error && (
            <div role="alert" className="cc-alert-error">
              {error}
            </div>
          )}

          {!data && !error ? (
            <p role="status" className="cc-empty">
              Đang tải thông báo…
            </p>
          ) : data && items.length === 0 ? (
            <p role="status" className="cc-empty">
              {unreadOnly ? 'Không có thông báo chưa đọc.' : 'Bạn chưa có thông báo nào.'}
            </p>
          ) : (
            <ul className="cc-notification-list">
              {items.map((item) => {
                const affected = item.affectedSummary?.affectedItems ?? [];
                return (
                  <li
                    key={item.id}
                    className={`cc-notification ${item.isRead ? '' : 'cc-notification-unread'}`}
                    data-testid="notification-item"
                  >
                    <div className="cc-card-top">
                      <strong>{CANCEL_REASON_LABELS[item.reason] ?? item.reason}</strong>
                      <span className="cc-card-meta">{formatDateTimeVn(item.createdAt)}</span>
                    </div>
                    <p>{item.message}</p>
                    {item.affectedSummary?.facilityName && (
                      <p className="cc-card-meta">Cơ sở: {item.affectedSummary.facilityName}</p>
                    )}
                    {affected.length > 0 && (
                      <ul className="cc-info-list">
                        {affected.map((slot) => (
                          <li key={`${slot.courtId}|${slot.startTime}`} className="cc-info-row">
                            <span>{slot.courtName ?? `Sân #${slot.courtId}`}</span>
                            <span>
                              {formatDateVn(slot.startTime)} · {formatTimeVn(slot.startTime)} –{' '}
                              {formatTimeVn(slot.endTime)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="cc-form-actions">
                      {item.bookingId && (
                        <Link to={`/bookings/${encodeURIComponent(item.bookingId)}`} className="cc-btn-secondary">
                          Xem đơn bị hủy
                        </Link>
                      )}
                      {!item.isRead && (
                        <button type="button" className="cc-btn-primary" onClick={() => handleMarkRead(item.id)}>
                          Đánh dấu đã đọc
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {data && (page > 1 || items.length === PAGE_SIZE) && (
            <div className="cc-pagination">
              <button
                type="button"
                className="cc-btn-secondary"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                ← Trang trước
              </button>
              <span>Trang {page}</span>
              <button
                type="button"
                className="cc-btn-secondary"
                disabled={items.length < PAGE_SIZE}
                onClick={() => setPage((value) => value + 1)}
              >
                Trang sau →
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
