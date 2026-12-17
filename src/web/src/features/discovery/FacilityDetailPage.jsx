import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  fetchFacilityDetail,
  fetchFacilitySchedule,
  formatSlotStatusLabel,
  formatTimeVn,
  formatVnd,
  getTodayVietnamDate,
  ISO_WEEKDAY_LABELS,
} from './discovery-api.js';

export function FacilityDetailPage() {
  const { facilityId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const date = searchParams.get('date') || getTodayVietnamDate();
  const [facility, setFacility] = useState(null);
  const [schedule, setSchedule] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(true);
  const [loadingSchedule, setLoadingSchedule] = useState(true);
  const [error, setError] = useState('');
  const [previewSlots, setPreviewSlots] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingDetail(true);
    setError('');

    fetchFacilityDetail(facilityId, { signal: controller.signal })
      .then((data) => setFacility(data))
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Không tìm thấy cơ sở thể thao.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingDetail(false);
      });

    return () => controller.abort();
  }, [facilityId]);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingSchedule(true);
    setPreviewSlots([]);

    fetchFacilitySchedule(facilityId, date, { signal: controller.signal })
      .then((data) => setSchedule(data))
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Không tải được lịch sân.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingSchedule(false);
      });

    return () => controller.abort();
  }, [facilityId, date]);

  function handleDateChange(nextDate) {
    const next = new URLSearchParams(searchParams);
    next.set('date', nextDate);
    setSearchParams(next);
  }

  function togglePreviewSlot(court, slot) {
    if (slot.status !== 'AVAILABLE') return;
    const key = `${court.courtId}|${slot.startTime}`;
    setPreviewSlots((prev) => {
      const exists = prev.some((item) => item.key === key);
      if (exists) return prev.filter((item) => item.key !== key);
      return [
        ...prev,
        {
          key,
          courtId: court.courtId,
          courtName: court.courtName,
          startTime: slot.startTime,
          endTime: slot.endTime,
          price: slot.price ?? 0,
        },
      ];
    });
  }

  function handleProceedToSelection() {
    navigate(`/facilities/${encodeURIComponent(facilityId)}/select?date=${encodeURIComponent(date)}`, {
      state: {
        facilityId,
        facilityName: facility?.name,
        date,
        preselectedSlots: previewSlots,
      },
    });
  }

  const previewTotal = previewSlots.reduce((sum, item) => sum + item.price, 0);
  const hoursByDay = new Map(
    (facility?.operatingHours ?? []).map((item) => [item.dayOfWeek, item]),
  );

  return (
    <div className="cc-shell">
      <header className="cc-header">
        <div className="cc-brand">
          <Link to="/" className="cc-logo">
            CourtConnect
          </Link>
          <nav className="cc-nav" aria-label="Điều hướng chi tiết cơ sở">
            <Link to="/facilities" className="cc-nav-link">
              ← Quay lại danh sách cơ sở
            </Link>
          </nav>
        </div>
      </header>

      <main className="cc-main">
        {error && (
          <div role="alert" className="cc-alert-error">
            {error}
          </div>
        )}

        {loadingDetail && !facility ? (
          <p role="status" className="cc-empty">
            Đang tải thông tin cơ sở…
          </p>
        ) : (
          facility && (
            <>
              <section className="cc-card" aria-labelledby="facility-detail-heading">
                <div className="cc-card-top">
                  <span className="cc-badge">
                    {facility.sportName || `Môn #${facility.sportId}`}
                  </span>
                  <button
                    type="button"
                    className="cc-btn-primary"
                    onClick={handleProceedToSelection}
                  >
                    Chọn sân & đặt lịch (UI-06)
                  </button>
                </div>

                <h1 id="facility-detail-heading" className="cc-title">
                  {facility.name}
                </h1>
                <p className="cc-card-meta">
                  {facility.district} · {facility.address}
                </p>
                {facility.description && <p className="cc-description">{facility.description}</p>}

                {facility.amenities.length > 0 && (
                  <div className="cc-tags" aria-label="Tiện ích cơ sở">
                    {facility.amenities.map((amenity) => (
                      <span key={amenity.id} className="cc-tag">
                        {amenity.name}
                      </span>
                    ))}
                  </div>
                )}

                <div className="cc-detail-columns">
                  <div>
                    <h2 className="cc-subtitle">Danh sách sân đang hoạt động</h2>
                    {facility.courts.length === 0 ? (
                      <p className="cc-card-meta">Chưa có sân hoạt động.</p>
                    ) : (
                      <ul className="cc-info-list">
                        {facility.courts.map((court) => (
                          <li key={court.id} className="cc-info-row">
                            <strong>{court.name}</strong>
                            <span className="cc-price">
                              Giá hiện tại: {formatVnd(court.currentPricePerSlot)} / 30 phút
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <h2 className="cc-subtitle">Giờ mở cửa trong tuần (Asia/Ho_Chi_Minh)</h2>
                    <ul className="cc-info-list">
                      {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                        const row = hoursByDay.get(day);
                        return (
                          <li key={day} className="cc-info-row">
                            <span>{ISO_WEEKDAY_LABELS[day]}</span>
                            <span>
                              {row ? `${row.openTime} – ${row.closeTime}` : 'Đóng cửa'}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              </section>

              <section className="cc-card" aria-labelledby="schedule-heading">
                <div className="cc-schedule-toolbar">
                  <div>
                    <h2 id="schedule-heading" className="cc-section-title">
                      Lịch trống & giá hiệu lực theo khung 30 phút
                    </h2>
                    <p className="cc-card-meta">
                      Xem lịch hoặc chấm thử khung giờ không tạo lệnh giữ chỗ (Hold) trên máy chủ.
                    </p>
                  </div>

                  <label className="cc-field">
                    <span>Ngày xem lịch</span>
                    <input
                      type="date"
                      aria-label="Ngày xem lịch"
                      value={date}
                      onChange={(event) => handleDateChange(event.target.value)}
                    />
                  </label>
                </div>

                <div className="cc-legend" aria-label="Chú thích trạng thái slot">
                  <span className="cc-slot-pill cc-slot-available">● Trống (Available)</span>
                  <span className="cc-slot-pill cc-slot-selected">✓ Đang chấm chọn</span>
                  <span className="cc-slot-pill cc-slot-held">⏳ Đang giữ (Held)</span>
                  <span className="cc-slot-pill cc-slot-booked">✕ Đã đặt (Booked)</span>
                  <span className="cc-slot-pill cc-slot-blocked">⊘ Không khả dụng (Unavailable)</span>
                </div>

                {loadingSchedule ? (
                  <p role="status" className="cc-empty">
                    Đang tải lịch sân ngày {date}…
                  </p>
                ) : schedule?.isClosed ? (
                  <div role="status" className="cc-empty">
                    <p>
                      Cơ sở đóng cửa vào ngày <strong>{date}</strong> — không có khung giờ khả dụng.
                    </p>
                  </div>
                ) : (
                  <div className="cc-courts-list">
                    {schedule?.courts?.map((court) => (
                      <div key={court.courtId} className="cc-court-block">
                        <h3 className="cc-court-title">{court.courtName}</h3>
                        <div className="cc-slot-grid">
                          {court.slots.map((slot) => {
                            const selected = previewSlots.some(
                              (item) => item.key === `${court.courtId}|${slot.startTime}`,
                            );
                            const available = slot.status === 'AVAILABLE';
                            const statusClass = selected
                              ? 'cc-slot-selected'
                              : `cc-slot-${slot.status.toLowerCase()}`;

                            return (
                              <button
                                key={slot.startTime}
                                type="button"
                                disabled={!available}
                                aria-pressed={available ? selected : undefined}
                                className={`cc-slot-btn ${statusClass}`}
                                onClick={() => togglePreviewSlot(court, slot)}
                              >
                                <span className="cc-slot-time">
                                  {formatTimeVn(slot.startTime)} – {formatTimeVn(slot.endTime)}
                                </span>
                                <span className="cc-slot-status">
                                  {selected ? 'Đã chọn' : formatSlotStatusLabel(slot.status)}
                                </span>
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

              {previewSlots.length > 0 && (
                <div className="cc-selection-bar" role="region" aria-label="Tóm tắt khung giờ dự kiến">
                  <div>
                    <strong>Đã chấm {previewSlots.length} khung giờ</strong> · Tạm tính:{' '}
                    <strong>{formatVnd(previewTotal)}</strong>
                  </div>
                  <button
                    type="button"
                    className="cc-btn-primary"
                    onClick={handleProceedToSelection}
                  >
                    Tiếp tục sang màn đặt sân (Proceed to booking)
                  </button>
                </div>
              )}
            </>
          )
        )}
      </main>
    </div>
  );
}
