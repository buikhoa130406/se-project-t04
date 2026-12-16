import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  buildOwnerToolPath,
  clearRealSessionFacilities,
  describeOwnerError,
  formatVnd,
  getEffectiveCurrentPrice,
  getOwnerAccountScopeKey,
  getStoredOwnerUser,
  isSampleOwnerMode,
  listOwnerFacilitiesForMode,
  loadRealOwnerFacility,
  setSampleOwnerMode,
  signInSampleOwner,
} from './owner-api.js';

export function OwnerDashboardPage() {
  const [user, setUser] = useState(getStoredOwnerUser);
  const [accountKey, setAccountKey] = useState(getOwnerAccountScopeKey);
  const [sampleMode, setSampleMode] = useState(isSampleOwnerMode);
  const [facilities, setFacilities] = useState(() =>
    listOwnerFacilitiesForMode({ sample: isSampleOwnerMode() }),
  );
  const [selectedFacilityId, setSelectedFacilityId] = useState(
    () => listOwnerFacilitiesForMode({ sample: isSampleOwnerMode() })[0]?.id ?? '',
  );
  const [lookupId, setLookupId] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupError, setLookupError] = useState('');

  const isOwner = user?.role === 'FACILITY_OWNER';
  const activeFacility =
    facilities.find((item) => item.id === selectedFacilityId) ?? facilities[0] ?? null;
  const activeFacilityId = activeFacility?.id ?? '';

  useEffect(() => {
    const onStorageOrAuth = () => {
      const nextKey = getOwnerAccountScopeKey();
      setUser(getStoredOwnerUser());
      if (nextKey !== accountKey) {
        clearRealSessionFacilities();
        setAccountKey(nextKey);
        const nextSample = isSampleOwnerMode();
        setSampleMode(nextSample);
        const nextList = listOwnerFacilitiesForMode({ sample: nextSample });
        setFacilities(nextList);
        setSelectedFacilityId(nextList[0]?.id ?? '');
        setLookupError('');
      }
    };
    window.addEventListener('storage', onStorageOrAuth);
    window.addEventListener('courtconnect:auth-changed', onStorageOrAuth);
    return () => {
      window.removeEventListener('storage', onStorageOrAuth);
      window.removeEventListener('courtconnect:auth-changed', onStorageOrAuth);
    };
  }, [accountKey]);

  function handleActivateSampleOwner() {
    signInSampleOwner();
    setUser(getStoredOwnerUser());
    setAccountKey(getOwnerAccountScopeKey());
    setSampleMode(true);
    const sampleList = listOwnerFacilitiesForMode({ sample: true });
    setFacilities(sampleList);
    setSelectedFacilityId(sampleList[0]?.id ?? '');
    setLookupError('');
  }

  function handleToggleMode(checked) {
    setSampleOwnerMode(checked);
    setSampleMode(checked);
    const nextList = listOwnerFacilitiesForMode({ sample: checked });
    setFacilities(nextList);
    setSelectedFacilityId(nextList[0]?.id ?? '');
    setLookupId('');
    setLookupError('');
  }

  async function handleLoadRealFacility(event) {
    event.preventDefault();
    setLookupError('');
    setLookupBusy(true);
    try {
      const loaded = await loadRealOwnerFacility(lookupId);
      const nextList = listOwnerFacilitiesForMode({ sample: false });
      setFacilities(nextList);
      setSelectedFacilityId(loaded.id);
      setLookupId('');
    } catch (error) {
      setLookupError(describeOwnerError(error, 'Không tải được thông tin cơ sở từ API.'));
    } finally {
      setLookupBusy(false);
    }
  }

  const facilitiesToolPath = buildOwnerToolPath('/owner/facilities', activeFacilityId);
  const scheduleToolPath = buildOwnerToolPath('/owner/schedule', activeFacilityId);
  const directBookingToolPath = buildOwnerToolPath('/owner/direct-booking', activeFacilityId);

  return (
    <div className="cc-shell">
      <header className="cc-header">
        <div className="cc-brand">
          <Link to="/" className="cc-logo">
            CourtConnect Owner
          </Link>
          <nav className="cc-nav" aria-label="Điều hướng chủ sân">
            <Link to="/owner" className="cc-nav-link">
              Tổng quan (UI-12)
            </Link>
            <Link to={facilitiesToolPath} className="cc-nav-link">
              Cơ sở, sân & giá (UI-13)
            </Link>
            <Link to={scheduleToolPath} className="cc-nav-link">
              Lịch sân & đổi lịch (UI-14)
            </Link>
            <Link to={directBookingToolPath} className="cc-nav-link">
              Đặt tại quầy (UI-15)
            </Link>
          </nav>
        </div>
      </header>

      <main className="cc-main">
        <section className="cc-card" aria-labelledby="owner-dashboard-heading">
          <div className="cc-card-top">
            <span className="cc-badge">Bảng điều khiển chủ sân (UI-12)</span>
            <label className="cc-checkbox">
              <input
                type="checkbox"
                checked={sampleMode}
                onChange={(event) => handleToggleMode(event.target.checked)}
              />
              Chế độ dữ liệu mẫu (`#70` độc lập với API thật)
            </label>
          </div>

          <h1 id="owner-dashboard-heading" className="cc-title">
            Quản lý hệ thống cơ sở thể thao
          </h1>
          <p className="cc-card-meta">
            Điều hướng nhanh tới quản lý cơ sở/sân/giá (UC-09–10), thay đổi lịch (UC-11–12) và đặt
            tại quầy (UC-13). Cơ sở đang chọn sẽ được truyền kèm sang các màn công cụ.
          </p>

          {!isOwner && (
            <div role="alert" className="cc-alert-info" data-testid="owner-role-notice">
              <p>
                Khu vực này yêu cầu đăng nhập bằng tài khoản vai trò{' '}
                <strong>FACILITY_OWNER</strong> (<code>#65</code>).
              </p>
              <div className="cc-form-actions">
                <button
                  type="button"
                  className="cc-btn-primary"
                  onClick={handleActivateSampleOwner}
                >
                  Dùng nhanh tài khoản Chủ sân mẫu (Owner One)
                </button>
                <Link to="/login" className="cc-btn-secondary">
                  Tới trang đăng nhập
                </Link>
              </div>
            </div>
          )}

          {facilities.length > 0 && (
            <div className="cc-schedule-toolbar">
              <label className="cc-field">
                <span>Chi nhánh đang làm việc (TC-208)</span>
                <select
                  value={activeFacilityId}
                  onChange={(event) => setSelectedFacilityId(event.target.value)}
                >
                  {facilities.map((item) => (
                    <option key={item.id} value={item.id}>
                      #{item.id} — {item.name} ({item.district})
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          <div className="cc-facility-grid">
            <article className="cc-card cc-facility-card">
              <span className="cc-badge">UI-13 · UC-09, UC-10</span>
              <h2 className="cc-card-title">Cơ sở, sân & bảng giá</h2>
              <p className="cc-card-meta">
                Tạo cơ sở mới, chỉnh sửa thông tin & tiện ích, thêm/đổi tên sân và cập nhật giá theo
                mốc thời gian hiệu lực.
              </p>
              <div className="cc-card-actions">
                <Link to={facilitiesToolPath} className="cc-btn-primary">
                  Mở quản lý cơ sở & giá
                </Link>
              </div>
            </article>

            <article className="cc-card cc-facility-card">
              <span className="cc-badge">UI-14 · UC-11, UC-12</span>
              <h2 className="cc-card-title">Lịch sân & thay đổi lịch</h2>
              <p className="cc-card-meta">
                Chặn khung giờ, đổi giờ mở cửa, xóa sân có xem trước đơn bị ảnh hưởng và mốc 24 giờ
                (nối sang `/owner/schedule` của PR #89).
              </p>
              <div className="cc-card-actions">
                <Link to={scheduleToolPath} className="cc-btn-secondary">
                  {activeFacilityId
                    ? `Mở lịch cơ sở #${activeFacilityId}`
                    : 'Đi tới màn lịch sân'}
                </Link>
              </div>
            </article>

            <article className="cc-card cc-facility-card">
              <span className="cc-badge">UI-15 · UC-13</span>
              <h2 className="cc-card-title">Đặt sân tại quầy</h2>
              <p className="cc-card-meta">
                Đặt trực tiếp 2 bước (giữ chỗ & xác nhận) miễn mốc 60 phút nhưng không đè lịch dùng
                chung (nối sang `/owner/direct-booking` của PR #89).
              </p>
              <div className="cc-card-actions">
                <Link to={directBookingToolPath} className="cc-btn-secondary">
                  {activeFacilityId
                    ? `Đặt tại quầy cơ sở #${activeFacilityId}`
                    : 'Đi tới màn đặt tại quầy'}
                </Link>
              </div>
            </article>
          </div>
        </section>

        <section className="cc-card" aria-labelledby="owner-branches-heading">
          <div className="cc-schedule-toolbar">
            <h2 id="owner-branches-heading" className="cc-section-title">
              {sampleMode
                ? `Cơ sở mẫu đang hiển thị (${facilities.length} chi nhánh)`
                : `Cơ sở thật đã nạp trong phiên (${facilities.length} chi nhánh)`}
            </h2>
            <Link to="/owner/facilities?mode=create" className="cc-btn-primary">
              + Tạo cơ sở mới
            </Link>
          </div>

          {!sampleMode && (
            <form className="cc-toolbar-actions" onSubmit={handleLoadRealFacility} noValidate>
              <label className="cc-field">
                <span>Nhập mã cơ sở thật để tải chi tiết (`GET /api/v1/facilities/:id`)</span>
                <input
                  value={lookupId}
                  onChange={(event) => setLookupId(event.target.value)}
                  placeholder="Ví dụ: 1"
                />
              </label>
              <button type="submit" className="cc-btn-secondary" disabled={lookupBusy}>
                {lookupBusy ? 'Đang tải…' : 'Tải cơ sở thật'}
              </button>
            </form>
          )}

          {lookupError && (
            <div role="alert" className="cc-alert-error">
              {lookupError}
            </div>
          )}

          {facilities.length === 0 ? (
            <p role="status" className="cc-card-meta">
              Đang ở chế độ API thật và chưa có cơ sở nào được nạp. Hãy nhập mã cơ sở của bạn ở trên
              hoặc tạo cơ sở mới để bắt đầu thao tác.
            </p>
          ) : (
            <div className="cc-facility-grid">
              {facilities.map((facility) => (
                <article key={facility.id} className="cc-card cc-facility-card">
                  <div className="cc-card-top">
                    <span className="cc-badge">{facility.sportName}</span>
                    <span className="cc-card-meta">ID #{facility.id}</span>
                  </div>
                  <h3 className="cc-card-title">{facility.name}</h3>
                  <p className="cc-card-meta">
                    {facility.district} · {facility.address}
                  </p>
                  <p className="cc-card-meta">
                    {facility.courts.length} sân hoạt động · Giá hiện tại từ{' '}
                    <strong>
                      {formatVnd(getEffectiveCurrentPrice(facility.courts[0]?.prices))}
                    </strong>
                  </p>
                  <div className="cc-card-actions">
                    <Link
                      to={buildOwnerToolPath('/owner/facilities', facility.id)}
                      className="cc-btn-primary"
                    >
                      Quản lý cơ sở & giá
                    </Link>
                    <Link
                      to={buildOwnerToolPath('/owner/schedule', facility.id)}
                      className="cc-btn-secondary"
                    >
                      Lịch sân
                    </Link>
                    <Link
                      to={buildOwnerToolPath('/owner/direct-booking', facility.id)}
                      className="cc-btn-secondary"
                    >
                      Đặt tại quầy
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
