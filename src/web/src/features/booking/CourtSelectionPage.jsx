import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  fetchFacilityDetail,
  fetchFacilitySchedule,
  formatSlotStatusLabel,
  formatTimeVn,
  formatVnd,
  getTodayVietnamDate,
} from '../discovery/discovery-api.js';
import {
  describeApiError,
  executePlayerProceed,
  fetchActiveHold,
  isDirectHold,
  isSignedIn,
  PLAYER_BOOKING_CUTOFF_MS,
  resolveActiveHoldTarget,
} from './booking-api.js';
import { BookingHeader } from './BookingHeader.jsx';

const SLOT_MS = 30 * 60 * 1000;

function slotKey(courtId, startTime) {
  return `${courtId}|${startTime}`;
}

/** Returns the names of courts whose selected slots are not one consecutive run (BR-03, FR-09). */
export function findNonConsecutiveCourts(selectedSlots) {
  const byCourt = new Map();
  for (const slot of selectedSlots) {
    if (!byCourt.has(slot.courtId)) byCourt.set(slot.courtId, []);
    byCourt.get(slot.courtId).push(slot);
  }
  const invalid = [];
  for (const slots of byCourt.values()) {
    const starts = slots.map((slot) => new Date(slot.startTime).getTime()).sort((a, b) => a - b);
    for (let i = 1; i < starts.length; i += 1) {
      if (starts[i] - starts[i - 1] !== SLOT_MS) {
        invalid.push(slots[0].courtName);
        break;
      }
    }
  }
  return invalid;
}

export function CourtSelectionPage() {
  const { facilityId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const date = searchParams.get('date') || getTodayVietnamDate();
  const signedIn = isSignedIn();

  const [facility, setFacility] = useState(null);
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [conflicts, setConflicts] = useState([]);
  const [selected, setSelected] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [activeHold, setActiveHold] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);
  // Slots previewed on UI-05 are applied once, then only the user's own selection is kept.
  const pendingPreselection = useRef(location.state?.preselectedSlots ?? []);

  const reloadSchedule = useCallback(() => setReloadToken((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    fetchFacilityDetail(facilityId, { signal: controller.signal })
      .then(setFacility)
      .catch((err) => {
        if (err.name !== 'AbortError') setError(describeApiError(err, 'Không tìm thấy cơ sở.'));
      });
    return () => controller.abort();
  }, [facilityId]);

  useEffect(() => {
    if (!signedIn) return undefined;
    const controller = new AbortController();
    fetchActiveHold({ signal: controller.signal })
      .then((data) => setActiveHold(data?.activeHold ?? null))
      .catch(() => setActiveHold(null));
    return () => controller.abort();
  }, [signedIn]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetchFacilitySchedule(facilityId, date, { signal: controller.signal })
      .then((data) => {
        setSchedule(data);
        setError('');
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(describeApiError(err, 'Không tải được lịch sân.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [facilityId, date, reloadToken]);

  const serverNowMs = schedule?.serverNow ? new Date(schedule.serverNow).getTime() : null;

  const isWithinCutoff = useCallback(
    (slot) =>
      serverNowMs !== null &&
      new Date(slot.startTime).getTime() - serverNowMs < PLAYER_BOOKING_CUTOFF_MS,
    [serverNowMs],
  );

  // Keep only selections that are still AVAILABLE and outside the 60-minute cutoff on the fresh schedule.
  useEffect(() => {
    if (!schedule) return;
    const selectable = new Map();
    for (const court of schedule.courts ?? []) {
      for (const slot of court.slots) {
        if (slot.status === 'AVAILABLE' && !isWithinCutoff(slot)) {
          selectable.set(slotKey(court.courtId, slot.startTime), { court, slot });
        }
      }
    }
    const preselected = pendingPreselection.current;
    pendingPreselection.current = [];
    setSelected((previous) => {
      const source = previous.length > 0 ? previous : preselected;
      return source
        .filter((item) => selectable.has(slotKey(item.courtId, item.startTime)))
        .map((item) => {
          const { court, slot } = selectable.get(slotKey(item.courtId, item.startTime));
          return {
            courtId: court.courtId,
            courtName: court.courtName,
            startTime: slot.startTime,
            endTime: slot.endTime,
            price: slot.price,
          };
        });
    });
  }, [schedule, isWithinCutoff]);

  const selectedKeys = useMemo(
    () => new Set(selected.map((item) => slotKey(item.courtId, item.startTime))),
    [selected],
  );
  const conflictKeys = useMemo(
    () => new Set(conflicts.map((item) => slotKey(String(item.courtId), item.startTime))),
    [conflicts],
  );
  const nonConsecutive = findNonConsecutiveCourts(selected);
  const estimatedTotal = selected.reduce((sum, item) => sum + Number(item.price ?? 0), 0);

  function handleDateChange(nextDate) {
    const next = new URLSearchParams(searchParams);
    next.set('date', nextDate);
    setSearchParams(next);
    setSelected([]);
    setConflicts([]);
    setNotice('');
  }

  function toggleSlot(court, slot) {
    if (slot.status !== 'AVAILABLE' || isWithinCutoff(slot)) return;
    const key = slotKey(court.courtId, slot.startTime);
    setConflicts([]);
    setNotice('');
    setSelected((previous) =>
      previous.some((item) => slotKey(item.courtId, item.startTime) === key)
        ? previous.filter((item) => slotKey(item.courtId, item.startTime) !== key)
        : [
            ...previous,
            {
              courtId: court.courtId,
              courtName: court.courtName,
              startTime: slot.startTime,
              endTime: slot.endTime,
              price: slot.price,
            },
          ],
    );
  }

  async function handleProceed() {
    setError('');
    setNotice('');
    if (selected.length === 0 || nonConsecutive.length > 0) return;

    if (!signedIn) {
      // AC-02 / TC-114: a guest must sign in first; no hold is created and the selection is not kept (AC-03).
      setSelected([]);
      navigate('/login', { state: { reason: 'PROCEED_TO_BOOKING' } });
      return;
    }

    setSubmitting(true);
    try {
      const result = await executePlayerProceed({
        facilityId,
        selectedSlots: selected,
        activeHold,
      });

      if (result.outcome === 'PREVIOUS_APP_RELEASE_PENDING') {
        setNotice('Lượt giữ chỗ trước đang được giải phóng. Vui lòng thử lại sau giây lát.');
        return;
      }

      if (
        result.outcome === 'DIRECT_HOLD_PRESERVED' ||
        result.outcome === 'DIRECT_HOLD_DISCOVERED'
      ) {
        setActiveHold(result.activeHold);
        setNotice(
          'Bạn đang có lượt giữ chỗ đặt tại quầy (IN_PERSON) chưa hoàn tất. Giao diện người chơi không tự giải phóng lượt giữ này; vui lòng mở màn Đặt tại quầy để xác nhận.',
        );
        return;
      }

      if (result.outcome === 'APP_HOLD_DISCOVERED') {
        setActiveHold(result.activeHold);
        setNotice(describeApiError(result.error));
        return;
      }

      setActiveHold(null);
      navigate(`/holds/${encodeURIComponent(result.hold.holdId)}`, {
        state: {
          hold: result.hold,
          requestStartedAt: result.requestStartedAt,
          responseReceivedAt: result.responseReceivedAt,
        },
      });
    } catch (err) {
      if (err.code === 'UNAUTHORIZED' || err.status === 401) {
        navigate('/login', { state: { reason: 'PROCEED_TO_BOOKING' } });
        return;
      }
      if (err.code === 'SLOT_CONFLICT' || err.code === 'SELECTION_INVALID') {
        // All-or-nothing: nothing was held. Clear the selection and refresh UI-06 (API-01).
        setConflicts(err.details?.conflictedSlots ?? []);
        setSelected([]);
        reloadSchedule();
      }
      setNotice(describeApiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  const activeHoldTarget = resolveActiveHoldTarget(activeHold);

  return (
    <div className="cc-shell">
      <BookingHeader />
      <main className="cc-main">
        <nav aria-label="Breadcrumb" className="cc-card-meta">
          <Link to={`/facilities/${encodeURIComponent(facilityId)}?date=${encodeURIComponent(date)}`}>
            ← Chi tiết cơ sở
          </Link>
        </nav>

        <section className="cc-card" aria-labelledby="court-selection-heading">
          <div className="cc-schedule-toolbar">
            <div>
              <h1 id="court-selection-heading" className="cc-title">
                Chọn sân và khung giờ{facility ? ` — ${facility.name}` : ''}
              </h1>
              <p className="cc-card-meta">
                Chọn các khung 30 phút liên tiếp trên mỗi sân (có thể chọn nhiều sân trong cùng cơ sở).
                Việc chọn chưa giữ chỗ; hệ thống chỉ giữ 5 phút khi bạn bấm “Tiến hành đặt sân”.
              </p>
            </div>
            <div className="cc-toolbar-actions">
              <label className="cc-field">
                <span>Ngày chơi</span>
                <input
                  type="date"
                  aria-label="Ngày chơi"
                  value={date}
                  onChange={(event) => handleDateChange(event.target.value)}
                />
              </label>
              <button type="button" className="cc-btn-secondary" onClick={reloadSchedule}>
                Tải lại lịch
              </button>
            </div>
          </div>

          {activeHold && activeHoldTarget && (
            <div role="status" className="cc-alert-info" data-testid="active-hold-banner">
              {isDirectHold(activeHold) ? (
                <>
                  Bạn đang có một lượt giữ chỗ đặt tại quầy (<code>IN_PERSON</code>) còn hiệu lực.{' '}
                  <Link to={activeHoldTarget.url}>
                    Mở màn đặt tại quầy (cơ sở #{activeHold.facilityId})
                  </Link>{' '}
                  để xác nhận; luồng đặt sân người chơi sẽ không tự giải phóng lượt giữ này.
                </>
              ) : (
                <>
                  Bạn đang có một lượt giữ chỗ còn hiệu lực.{' '}
                  <Link to={activeHoldTarget.url}>Mở lại màn giữ chỗ</Link>. Nếu tiến hành đặt lựa
                  chọn mới, lượt giữ cũ sẽ được giải phóng trước.
                </>
              )}
            </div>
          )}

          {error && (
            <div role="alert" className="cc-alert-error">
              {error}
            </div>
          )}
          {notice && (
            <div role="alert" className="cc-alert-error" data-testid="selection-error">
              {notice}
              {conflicts.length > 0 && (
                <ul className="cc-conflict-list">
                  {conflicts.map((item) => (
                    <li key={slotKey(item.courtId, item.startTime)}>
                      Sân #{item.courtId} lúc {formatTimeVn(item.startTime)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="cc-legend" aria-label="Chú thích trạng thái slot">
            <span className="cc-slot-pill cc-slot-available">● Trống</span>
            <span className="cc-slot-pill cc-slot-selected">✓ Đang chọn</span>
            <span className="cc-slot-pill cc-slot-held">⏳ Đang giữ</span>
            <span className="cc-slot-pill cc-slot-booked">✕ Đã đặt</span>
            <span className="cc-slot-pill cc-slot-blocked">⊘ Không khả dụng</span>
          </div>

          {loading ? (
            <p role="status" className="cc-empty">
              Đang tải lịch sân ngày {date}…
            </p>
          ) : !schedule ? null : schedule.isClosed ? (
            <p role="status" className="cc-empty">
              Cơ sở đóng cửa vào ngày {date}; không có khung giờ để chọn.
            </p>
          ) : schedule.courts.length === 0 ? (
            <p role="status" className="cc-empty">
              Cơ sở chưa có sân hoạt động.
            </p>
          ) : (
            <div className="cc-courts-list">
              {schedule.courts.map((court) => (
                <div key={court.courtId} className="cc-court-block">
                  <h2 className="cc-court-title">{court.courtName}</h2>
                  <div className="cc-slot-grid" role="group" aria-label={`Khung giờ ${court.courtName}`}>
                    {court.slots.map((slot) => {
                      const key = slotKey(court.courtId, slot.startTime);
                      const isSelected = selectedKeys.has(key);
                      const tooLate = slot.status === 'AVAILABLE' && isWithinCutoff(slot);
                      const selectable = slot.status === 'AVAILABLE' && !tooLate;
                      const statusClass = isSelected
                        ? 'cc-slot-selected'
                        : tooLate
                          ? 'cc-slot-blocked'
                          : `cc-slot-${slot.status.toLowerCase()}`;
                      const label = isSelected
                        ? 'Đang chọn'
                        : tooLate
                          ? 'Quá mốc 60 phút'
                          : formatSlotStatusLabel(slot.status);
                      return (
                        <button
                          key={slot.startTime}
                          type="button"
                          className={`cc-slot-btn ${statusClass} ${conflictKeys.has(key) ? 'cc-slot-conflict' : ''}`}
                          disabled={!selectable}
                          aria-pressed={selectable ? isSelected : undefined}
                          aria-label={`${court.courtName} ${formatTimeVn(slot.startTime)}–${formatTimeVn(slot.endTime)} ${label}`}
                          data-status={slot.status}
                          onClick={() => toggleSlot(court, slot)}
                        >
                          <span className="cc-slot-time">
                            {formatTimeVn(slot.startTime)} – {formatTimeVn(slot.endTime)}
                          </span>
                          <span className="cc-slot-status">{label}</span>
                          <span className="cc-slot-price">{formatVnd(slot.price)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {selected.length > 0 && (
          <div className="cc-selection-bar" role="region" aria-label="Tóm tắt lựa chọn">
            <div>
              <strong>{selected.length} khung giờ</strong> trên{' '}
              {new Set(selected.map((item) => item.courtId)).size} sân · Tạm tính{' '}
              <strong>{formatVnd(estimatedTotal)}</strong>
              {nonConsecutive.length > 0 && (
                <p className="cc-selection-warning" role="alert">
                  Các khung giờ trên {nonConsecutive.join(', ')} phải liên tiếp nhau.
                </p>
              )}
            </div>
            <div className="cc-form-actions cc-actions-inline">
              <button type="button" className="cc-btn-secondary" onClick={() => setSelected([])}>
                Bỏ chọn
              </button>
              <button
                type="button"
                className="cc-btn-primary"
                disabled={submitting || nonConsecutive.length > 0}
                onClick={handleProceed}
              >
                {submitting ? 'Đang giữ chỗ…' : 'Tiến hành đặt sân'}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
