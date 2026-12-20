import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { clearAuthSession, getCurrentUser, subscribeAuthChange } from '../auth/auth-session.js';
import {
  fetchFacilityFilters,
  formatVnd,
  getTodayVietnamDate,
  searchFacilities,
} from './discovery-api.js';

const DEFAULT_LIMIT = 9;

function parseAmenityParam(raw) {
  if (!raw) return [];
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function FacilitySearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [user, setUser] = useState(getCurrentUser);
  const [meta, setMeta] = useState({ sports: [], amenities: [], districts: [] });

  useEffect(() => subscribeAuthChange(() => setUser(getCurrentUser())), []);

  const appliedSportId = searchParams.get('sportId') ?? '';
  const appliedDistrict = searchParams.get('district') ?? '';
  const appliedKeyword = searchParams.get('keyword') ?? '';
  const appliedAmenityIds = parseAmenityParam(searchParams.get('amenityIds'));
  const selectedDate = searchParams.get('date') || getTodayVietnamDate();
  const appliedPage = Math.max(1, Number(searchParams.get('page') || 1) || 1);

  const [keywordInput, setKeywordInput] = useState(appliedKeyword);
  const [result, setResult] = useState({ items: [], total: 0, page: 1, limit: DEFAULT_LIMIT });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setKeywordInput(appliedKeyword);
  }, [appliedKeyword]);

  useEffect(() => {
    const controller = new AbortController();
    fetchFacilityFilters({ signal: controller.signal })
      .then((data) => setMeta(data))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const searchKey = searchParams.toString();

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    searchFacilities(
      {
        sportId: appliedSportId,
        district: appliedDistrict,
        keyword: appliedKeyword,
        amenityIds: appliedAmenityIds,
        page: appliedPage,
        limit: DEFAULT_LIMIT,
      },
      { signal: controller.signal },
    )
      .then((data) => setResult(data))
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Không thể tìm kiếm cơ sở.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [searchKey]);

  function updateFilters(patch, resetPage = true) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0)) {
        next.delete(key);
      } else if (Array.isArray(value)) {
        next.set(key, value.join(','));
      } else {
        next.set(key, String(value));
      }
    }
    if (resetPage) next.set('page', '1');
    setSearchParams(next);
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    updateFilters({ keyword: keywordInput.trim() }, true);
  }

  function toggleAmenity(amenityId) {
    const exists = appliedAmenityIds.includes(amenityId);
    const nextAmenities = exists
      ? appliedAmenityIds.filter((id) => id !== amenityId)
      : [...appliedAmenityIds, amenityId];
    updateFilters({ amenityIds: nextAmenities }, true);
  }

  function clearAllFilters() {
    const next = new URLSearchParams();
    if (selectedDate) next.set('date', selectedDate);
    setKeywordInput('');
    setSearchParams(next);
  }

  const totalPages = Math.max(1, Math.ceil((result.total || 0) / (result.limit || DEFAULT_LIMIT)));
  const hasActiveFilters =
    Boolean(appliedSportId) ||
    Boolean(appliedDistrict) ||
    Boolean(appliedKeyword) ||
    appliedAmenityIds.length > 0;

  return (
    <div className="cc-shell">
      <header className="cc-header">
        <div className="cc-brand">
          <Link to="/" className="cc-logo">
            CourtConnect
          </Link>
          <nav className="cc-nav" aria-label="Điều hướng chính">
            <Link to="/" className="cc-nav-link">
              Trang chủ
            </Link>
            {user ? (
              <button type="button" className="cc-btn-outline" onClick={clearAuthSession}>
                Đăng xuất
              </button>
            ) : (
              <Link to="/login" className="cc-btn-outline">
                Đăng nhập
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="cc-main">
        <section className="cc-card" aria-labelledby="search-filter-heading">
          <h1 id="search-filter-heading" className="cc-title">
            Tìm kiếm & lọc cơ sở thể thao
          </h1>

          <form onSubmit={handleSearchSubmit}>
            <div className="cc-filter-grid">
              <label className="cc-field">
                <span>Môn thể thao</span>
                <select
                  value={appliedSportId}
                  onChange={(event) => updateFilters({ sportId: event.target.value })}
                >
                  <option value="">Tất cả môn</option>
                  {meta.sports.map((sport) => (
                    <option key={sport.id} value={sport.id}>
                      {sport.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="cc-field">
                <span>Khu vực / Quận</span>
                <select
                  value={appliedDistrict}
                  onChange={(event) => updateFilters({ district: event.target.value })}
                >
                  <option value="">Tất cả khu vực</option>
                  {meta.districts.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className="cc-field">
                <span>Từ khóa tên hoặc địa chỉ</span>
                <input
                  type="search"
                  placeholder="Ví dụ: CourtConnect, Thủ Đức..."
                  value={keywordInput}
                  onChange={(event) => setKeywordInput(event.target.value)}
                />
              </label>

              <label className="cc-field">
                <span>Ngày kiểm tra lịch</span>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(event) => updateFilters({ date: event.target.value }, false)}
                />
              </label>
            </div>

            {meta.amenities.length > 0 && (
              <div className="cc-amenity-row" role="group" aria-label="Tiện ích đi kèm (khớp tất cả tiện ích đã chọn)">
                <span className="cc-amenity-label">Tiện ích (AND):</span>
                {meta.amenities.map((amenity) => {
                  const active = appliedAmenityIds.includes(amenity.id);
                  return (
                    <button
                      key={amenity.id}
                      type="button"
                      className={`cc-chip ${active ? 'cc-chip-active' : ''}`}
                      aria-pressed={active}
                      onClick={() => toggleAmenity(amenity.id)}
                    >
                      {amenity.name}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="cc-form-actions">
              <button type="submit" className="cc-btn-primary">
                Áp dụng tìm kiếm
              </button>
              {hasActiveFilters && (
                <button type="button" className="cc-btn-secondary" onClick={clearAllFilters}>
                  Xóa bộ lọc
                </button>
              )}
            </div>
          </form>
        </section>

        {error && (
          <div role="alert" className="cc-alert-error">
            {error}
          </div>
        )}

        <section aria-live="polite" aria-labelledby="results-heading">
          <div className="cc-results-bar">
            <h2 id="results-heading" className="cc-section-title">
              {loading ? 'Đang tìm cơ sở…' : `Tìm thấy ${result.total} cơ sở phù hợp`}
            </h2>
            <span>
              Trang {appliedPage} / {totalPages}
            </span>
          </div>

          {!loading && result.items.length === 0 ? (
            <div className="cc-card cc-empty">
              <p>Không có cơ sở nào khớp với tiêu chí lọc hiện tại.</p>
              <button type="button" className="cc-btn-primary" onClick={clearAllFilters}>
                Xóa bộ lọc để xem toàn bộ
              </button>
            </div>
          ) : (
            <div className="cc-facility-grid">
              {result.items.map((facility) => (
                <article key={facility.id} className="cc-card cc-facility-card">
                  <div className="cc-card-top">
                    <span className="cc-badge">
                      {facility.sportName || `Môn #${facility.sportId}`}
                    </span>
                    <span className="cc-price">Từ {formatVnd(facility.minPrice)} / 30p</span>
                  </div>
                  <h3 className="cc-card-title">{facility.name}</h3>
                  <p className="cc-card-meta">
                    {facility.district} · {facility.address}
                  </p>
                  <p className="cc-card-hours">
                    Giờ mở cửa:{' '}
                    {facility.openTime && facility.closeTime
                      ? `${facility.openTime} – ${facility.closeTime}`
                      : 'Xem chi tiết theo ngày'}
                  </p>
                  {Array.isArray(facility.amenities) && facility.amenities.length > 0 && (
                    <div className="cc-tags">
                      {facility.amenities.map((amenity) => (
                        <span key={amenity} className="cc-tag">
                          {amenity}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="cc-card-actions">
                    <Link
                      to={`/facilities/${facility.id}?date=${encodeURIComponent(selectedDate)}`}
                      className="cc-btn-primary"
                    >
                      Xem chi tiết & lịch trống
                    </Link>
                    <Link
                      to={`/facilities/${facility.id}/select?date=${encodeURIComponent(selectedDate)}`}
                      className="cc-btn-secondary"
                    >
                      Chọn sân
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="cc-pagination">
              <button
                type="button"
                className="cc-btn-secondary"
                disabled={appliedPage <= 1}
                onClick={() => updateFilters({ page: appliedPage - 1 }, false)}
              >
                ← Trang trước
              </button>
              <span>
                Trang {appliedPage} / {totalPages}
              </span>
              <button
                type="button"
                className="cc-btn-secondary"
                disabled={appliedPage >= totalPages}
                onClick={() => updateFilters({ page: appliedPage + 1 }, false)}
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
