import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { clearAuthSession, getCurrentUser, subscribeAuthChange } from '../auth/auth-session.js';
import {
  fetchFacilityFilters,
  formatVnd,
  getTodayVietnamDate,
  searchFacilities,
} from './discovery-api.js';

export function HomePage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getCurrentUser);
  useEffect(() => subscribeAuthChange(() => setUser(getCurrentUser())), []);
  const [meta, setMeta] = useState({ sports: [], amenities: [], districts: [] });
  const [sportId, setSportId] = useState('');
  const [district, setDistrict] = useState('');
  const [keyword, setKeyword] = useState('');
  const [date, setDate] = useState(getTodayVietnamDate);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    Promise.all([
      fetchFacilityFilters({ signal: controller.signal }),
      searchFacilities({ page: 1, limit: 6 }, { signal: controller.signal }),
    ])
      .then(([filterData, facilityData]) => {
        setMeta(filterData);
        setFeatured(facilityData.items ?? []);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Không thể tải danh sách cơ sở thể thao.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  function handleQuickSearch(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (sportId) params.set('sportId', sportId);
    if (district) params.set('district', district);
    if (keyword.trim()) params.set('keyword', keyword.trim());
    if (date) params.set('date', date);
    navigate(`/facilities?${params.toString()}`);
  }

  return (
    <div className="cc-shell">
      <header className="cc-header">
        <div className="cc-brand">
          <Link to="/" className="cc-logo">
            CourtConnect
          </Link>
          <nav className="cc-nav" aria-label="Điều hướng chính">
            <Link to="/facilities" className="cc-nav-link">
              Tìm & lọc sân
            </Link>
            {user ? (
              <>
                {user.role === 'FACILITY_OWNER' ? (
                  <Link to="/owner" className="cc-nav-link">Quản lý sân</Link>
                ) : (
                  <Link to="/bookings" className="cc-nav-link">Đơn đặt của tôi</Link>
                )}
                <button type="button" className="cc-btn-outline" onClick={clearAuthSession}>Đăng xuất</button>
              </>
            ) : (
              <>
                <Link to="/login" className="cc-btn-outline">Đăng nhập</Link>
                <Link to="/register" className="cc-nav-link">Đăng ký</Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="cc-main">
        <section className="cc-card cc-hero-card" aria-labelledby="home-hero-heading">
          <div className="cc-hero-copy">
            <span className="cc-badge">Đặt sân thể thao theo khung 30 phút</span>
            <h1 id="home-hero-heading" className="cc-title">
              Tìm cơ sở thể thao và xem lịch sân trống ngay lập tức
            </h1>
            <p className="cc-card-meta">
              Tra cứu công khai theo môn thể thao, khu vực và tiện ích mà không cần đăng nhập.
            </p>
          </div>

          <form className="cc-search-form" onSubmit={handleQuickSearch}>
            <div className="cc-filter-grid">
              <label className="cc-field">
                <span>Môn thể thao</span>
                <select value={sportId} onChange={(event) => setSportId(event.target.value)}>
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
                <select value={district} onChange={(event) => setDistrict(event.target.value)}>
                  <option value="">Tất cả khu vực</option>
                  {meta.districts.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className="cc-field">
                <span>Từ khóa cơ sở</span>
                <input
                  type="search"
                  placeholder="Nhập tên sân hoặc đường..."
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                />
              </label>

              <label className="cc-field">
                <span>Ngày xem lịch</span>
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </label>
            </div>

            <div className="cc-form-actions">
              <button type="submit" className="cc-btn-primary">
                Tìm kiếm cơ sở
              </button>
              <Link to="/facilities" className="cc-btn-secondary">
                Mở bộ lọc nâng cao
              </Link>
            </div>
          </form>
        </section>

        <section aria-labelledby="featured-facilities-heading">
          <div className="cc-results-bar">
            <h2 id="featured-facilities-heading" className="cc-section-title">
              Cơ sở thể thao nổi bật
            </h2>
            <Link to="/facilities" className="cc-btn-link">
              Xem tất cả →
            </Link>
          </div>

          {error && (
            <div role="alert" className="cc-alert-error">
              {error}
            </div>
          )}

          {loading ? (
            <p role="status" className="cc-empty">
              Đang tải danh sách cơ sở…
            </p>
          ) : featured.length === 0 ? (
            <div className="cc-card cc-empty">
              <p>Hiện chưa có cơ sở nào trong hệ thống.</p>
            </div>
          ) : (
            <div className="cc-facility-grid">
              {featured.map((facility) => (
                <article key={facility.id} className="cc-card cc-facility-card">
                  <div className="cc-card-top">
                    <span className="cc-badge">{facility.sportName || `Môn #${facility.sportId}`}</span>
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
                      to={`/facilities/${facility.id}?date=${encodeURIComponent(date)}`}
                      className="cc-btn-primary cc-card-cta"
                    >
                      Xem chi tiết & lịch trống
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
