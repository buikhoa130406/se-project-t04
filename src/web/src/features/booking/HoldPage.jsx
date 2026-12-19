import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useBlocker, useLocation, useNavigate, useParams } from 'react-router-dom';
import { fetchFacilityDetail, formatTimeVn, formatVnd } from '../discovery/discovery-api.js';
import {
  confirmHold,
  describeApiError,
  fetchHold,
  forgetConfirmKey,
  isDirectHold,
  isSignedIn,
  releaseHold,
  resolveHoldScreenMode,
  sendHoldHeartbeat,
} from './booking-api.js';
import { BookingHeader, formatDateVn, SignInRequired, toVietnamDateKey } from './BookingHeader.jsx';
import {
  computeClockOffset,
  deriveHoldPhase,
  formatCountdown,
  HEARTBEAT_INTERVAL_MS,
  RELEASE_POLL_INTERVAL_MS,
  useHoldTiming,
} from './hold-timer.js';

const PHASE_MESSAGES = {
  expired:
    'Thời gian giữ chỗ 5 phút đã hết. Nút xác nhận đã bị khóa và đơn chưa được tạo. Hệ thống đang giải phóng các khung giờ…',
  releasing: 'Đang giải phóng các khung giờ. Vui lòng chờ hoàn tất trước khi chọn lại.',
  releaseFailed:
    'Giải phóng khung giờ chưa thành công hoặc đã quá hạn chờ 5 giây sau khi hết hạn. Hệ thống đang tự động thử lại; vui lòng ở lại màn hình này cho đến khi khung giờ được giải phóng.',
  released: 'Các khung giờ đã được giải phóng. Bạn có thể quay lại chọn khung giờ khác.',
  confirmed: 'Lượt giữ chỗ này đã được xác nhận thành đơn đặt sân.',
};

export function HoldPage() {
  const { holdId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const signedIn = isSignedIn();

  const [hold, setHold] = useState(null);
  const [offsetMs, setOffsetMs] = useState(0);
  const [facility, setFacility] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState('');
  const pollTimer = useRef(null);
  const backReleaseAttempted = useRef(false);

  const { remaining, overdue } = useHoldTiming(hold?.expiresAt, offsetMs);
  const phase = deriveHoldPhase(hold, remaining, overdue);
  const screenMode = resolveHoldScreenMode(hold);
  const direct = isDirectHold(hold);

  // Browser Back/Forward must wait for this APP hold to be released. A normal
  // reload is a document navigation and retains the original hold and expiry.
  const blockHistoryNavigation = useCallback(
    ({ currentLocation, nextLocation, historyAction }) =>
      historyAction === 'POP' &&
      currentLocation.pathname !== nextLocation.pathname &&
      signedIn &&
      !direct &&
      (!loadError || Boolean(hold)) &&
      !['released', 'confirmed', 'unknown'].includes(phase),
    [signedIn, direct, loadError, hold, phase],
  );
  const blocker = useBlocker(blockHistoryNavigation);

  const applyHoldResponse = useCallback((data, startedAt, receivedAt) => {
    if (!data) return;
    setHold((previous) => ({ ...(previous ?? {}), ...data, items: data.items ?? previous?.items }));
    if (data.serverNow) setOffsetMs(computeClockOffset(data.serverNow, startedAt, receivedAt));
  }, []);

  const refreshHold = useCallback(async () => {
    const startedAt = Date.now();
    const data = await fetchHold(holdId);
    applyHoldResponse(data, startedAt, Date.now());
    return data;
  }, [holdId, applyHoldResponse]);

  // Load or restore the same hold after F5 (FR-25, TC-140/TC-141). Always refetch for a fresh serverNow;
  // the original expiresAt is kept by the server, so reload never restarts the countdown.
  useEffect(() => {
    if (!signedIn) return undefined;
    let cancelled = false;
    const initial = location.state?.hold;
    if (initial && String(initial.holdId) === String(holdId)) {
      applyHoldResponse(initial, location.state.requestStartedAt, location.state.responseReceivedAt);
    }
    const startedAt = Date.now();
    fetchHold(holdId)
      .then((data) => {
        if (!cancelled) applyHoldResponse(data, startedAt, Date.now());
      })
      .catch((err) => {
        if (!cancelled) setLoadError(describeApiError(err, 'Không tải được lượt giữ chỗ.'));
      });
    return () => {
      cancelled = true;
    };
  }, [holdId, signedIn, location.state, applyHoldResponse]);

  // Redirect owner IN_PERSON counter holds (including on F5 or direct URL in another tab) to UI-15 (#89)
  // so APP confirmHold/releaseHold is never invoked on a counter hold (TC-262/TC-263).
  useEffect(() => {
    if (screenMode.mode === 'REDIRECT_DIRECT_BOOKING' && screenMode.redirectUrl) {
      navigate(screenMode.redirectUrl, { replace: true });
    }
  }, [screenMode.mode, screenMode.redirectUrl, navigate]);

  useEffect(() => {
    if (direct || !hold?.facilityId) return undefined;
    const controller = new AbortController();
    fetchFacilityDetail(hold.facilityId, { signal: controller.signal })
      .then(setFacility)
      .catch(() => {});
    return () => controller.abort();
  }, [direct, hold?.facilityId]);

  // Presence heartbeat every 10 s and immediately after restore (FR-26). It never extends expiry.
  const isActive = !direct && phase === 'active' && busy !== 'release';
  useEffect(() => {
    if (!isActive) return undefined;
    let stopped = false;
    async function beat() {
      const startedAt = Date.now();
      try {
        const data = await sendHoldHeartbeat(holdId);
        if (!stopped) applyHoldResponse(data, startedAt, Date.now());
      } catch {
        // Heartbeat is best-effort; the fixed five-minute expiry remains the fallback.
      }
    }
    beat();
    const timer = setInterval(beat, HEARTBEAT_INTERVAL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [isActive, holdId, applyHoldResponse]);

  // After expiry or a release request, poll the same hold ID until Released (never another tab's hold).
  const shouldPoll = !direct && (phase === 'expired' || phase === 'releasing' || phase === 'releaseFailed');
  useEffect(() => {
    if (!shouldPoll) return undefined;
    pollTimer.current = setInterval(() => {
      refreshHold().catch(() => {});
    }, RELEASE_POLL_INTERVAL_MS);
    return () => clearInterval(pollTimer.current);
  }, [shouldPoll, refreshHold]);

  const selectionUrl = hold?.facilityId
    ? `/facilities/${encodeURIComponent(hold.facilityId)}/select${
        hold.items?.[0]?.startTime ? `?date=${toVietnamDateKey(hold.items[0].startTime)}` : ''
      }`
    : '/facilities';

  async function handleConfirm() {
    if (direct || phase !== 'active' || busy) return;
    setBusy('confirm');
    setActionError('');
    try {
      const booking = await confirmHold(holdId);
      forgetConfirmKey(holdId);
      navigate(`/bookings/${encodeURIComponent(booking.bookingId)}/confirmed`, {
        replace: true,
        state: { booking, hold, facilityName: facility?.name },
      });
    } catch (err) {
      setActionError(describeApiError(err));
      if (err.code === 'HOLD_EXPIRED' || err.code === 'HOLD_NOT_FOUND' || err.code === 'SLOT_CONFLICT') {
        refreshHold().catch(() => {});
      }
    } finally {
      setBusy('');
    }
  }

  const releaseCurrentHold = useCallback(async () => {
    setBusy('release');
    setActionError('');
    const startedAt = Date.now();
    try {
      const data = await releaseHold(holdId);
      applyHoldResponse(data, startedAt, Date.now());
      return data?.status === 'RELEASED' || data?.releaseState === 'Released';
    } catch (err) {
      setActionError(describeApiError(err));
      if (err.code === 'RELEASE_FAILED') {
        setHold((previous) => ({ ...previous, status: 'EXPIRED', releaseState: 'ReleaseFailed' }));
      }
      return false;
    } finally {
      setBusy('');
    }
  }, [holdId, applyHoldResponse]);

  async function handleRelease() {
    if (direct || busy) return;
    if (await releaseCurrentHold()) navigate(selectionUrl, { replace: true });
  }

  // React Router restores the original history entry while the POP is blocked.
  // Resume the requested history navigation only when the server confirms release.
  useEffect(() => {
    if (blocker.state !== 'blocked') {
      backReleaseAttempted.current = false;
      return;
    }
    if (busy) return;
    if (direct || (loadError && !hold) || phase === 'released' || phase === 'confirmed' || phase === 'unknown') {
      blocker.proceed();
      return;
    }
    if (phase !== 'active' || backReleaseAttempted.current) return;

    backReleaseAttempted.current = true;
    void releaseCurrentHold().then((released) => {
      if (!released) blocker.reset();
    });
  }, [blocker, busy, direct, loadError, hold, phase, releaseCurrentHold]);

  if (!signedIn) {
    return (
      <div className="cc-shell">
        <BookingHeader />
        <main className="cc-main">
          <SignInRequired message="Bạn cần đăng nhập để xem lượt giữ chỗ." />
        </main>
      </div>
    );
  }

  const courtNames = new Map((facility?.courts ?? []).map((court) => [String(court.id), court.name]));
  const urgent = phase === 'active' && remaining <= 60 * 1000;

  return (
    <div className="cc-shell">
      <BookingHeader />
      <main className="cc-main">
        {loadError && !hold ? (
          <div className="cc-card cc-empty" role="alert">
            <p>{loadError}</p>
            <Link to="/facilities" className="cc-btn-primary">
              Về trang tìm sân
            </Link>
          </div>
        ) : !hold ? (
          <p role="status" className="cc-empty">
            Đang tải lượt giữ chỗ…
          </p>
        ) : direct ? (
          <section className="cc-card" role="status" data-testid="direct-hold-redirect">
            <span className="cc-badge">Đặt tại quầy (IN_PERSON)</span>
            <h1 className="cc-title">Lượt giữ chỗ thuộc luồng đặt tại quầy</h1>
            <p className="cc-card-meta">
              Lượt giữ chỗ #{hold.holdId} được tạo tại quầy nên phải xác nhận tại màn Đặt tại quầy
              của chủ sân (không dùng xác nhận luồng người chơi).
            </p>
            <div className="cc-form-actions">
              <Link to={screenMode.redirectUrl} className="cc-btn-primary">
                Mở màn đặt tại quầy (cơ sở #{hold.facilityId})
              </Link>
            </div>
          </section>
        ) : (
          <section className="cc-card" aria-labelledby="hold-heading">
            <div className="cc-card-top">
              <h1 id="hold-heading" className="cc-title">
                Giữ chỗ tạm thời và xác nhận
              </h1>
              {hold.isDirect && <span className="cc-badge">Đặt tại quầy</span>}
            </div>

            <div
              className={`cc-countdown ${urgent ? 'cc-countdown-urgent' : ''} ${phase !== 'active' ? 'cc-countdown-ended' : ''}`}
              role="timer"
              aria-live="polite"
              aria-label="Thời gian giữ chỗ còn lại"
              data-testid="hold-countdown"
            >
              <span className="cc-countdown-label">Thời gian giữ chỗ còn lại</span>
              <span className="cc-countdown-value">{formatCountdown(phase === 'active' ? remaining : 0)}</span>
              <span className="cc-card-meta">
                Hết hạn lúc {formatTimeVn(hold.expiresAt)} (theo giờ máy chủ, không gia hạn khi tải lại trang)
              </span>
            </div>

            {PHASE_MESSAGES[phase] && (
              <div
                role={phase === 'releaseFailed' || phase === 'expired' ? 'alert' : 'status'}
                className={phase === 'releaseFailed' || phase === 'expired' ? 'cc-alert-error' : 'cc-alert-info'}
                data-testid="hold-phase"
                data-phase={phase}
              >
                {PHASE_MESSAGES[phase]}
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
                <dd>{facility?.name ?? `#${hold.facilityId}`}</dd>
              </div>
              {hold.items?.[0]?.startTime && (
                <div>
                  <dt>Ngày chơi</dt>
                  <dd>{formatDateVn(hold.items[0].startTime)}</dd>
                </div>
              )}
            </dl>

            <table className="cc-table">
              <caption className="cc-visually-hidden">Các khung giờ đang giữ</caption>
              <thead>
                <tr>
                  <th scope="col">Sân</th>
                  <th scope="col">Khung giờ</th>
                  <th scope="col">Giá</th>
                </tr>
              </thead>
              <tbody>
                {(hold.items ?? []).map((item) => (
                  <tr key={`${item.courtId}|${item.startTime}`}>
                    <td>{item.courtName ?? courtNames.get(String(item.courtId)) ?? `Sân #${item.courtId}`}</td>
                    <td>
                      {formatTimeVn(item.startTime)} – {formatTimeVn(item.endTime)}
                    </td>
                    <td>{formatVnd(item.price)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" colSpan={2}>
                    Tổng tiền
                  </th>
                  <td>
                    <strong>{formatVnd(hold.totalPrice)}</strong>
                  </td>
                </tr>
              </tfoot>
            </table>

            <div className="cc-form-actions">
              {phase === 'confirmed' ? (
                <Link to="/bookings" className="cc-btn-primary">
                  Xem đơn đặt của tôi
                </Link>
              ) : phase === 'released' ? (
                <Link to={selectionUrl} className="cc-btn-primary">
                  Chọn lại khung giờ
                </Link>
              ) : (
                <>
                  <button
                    type="button"
                    className="cc-btn-primary"
                    onClick={handleConfirm}
                    disabled={phase !== 'active' || Boolean(busy)}
                  >
                    {busy === 'confirm' ? 'Đang xác nhận…' : 'Xác nhận đặt sân'}
                  </button>
                  <button
                    type="button"
                    className="cc-btn-secondary"
                    onClick={handleRelease}
                    disabled={phase !== 'active' || Boolean(busy)}
                  >
                    {busy === 'release' ? 'Đang hủy giữ chỗ…' : 'Hủy giữ chỗ / Chọn lại'}
                  </button>
                </>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

