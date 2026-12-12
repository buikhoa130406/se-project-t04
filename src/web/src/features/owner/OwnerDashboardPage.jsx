import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  formatVnd,
  getEffectiveCurrentPrice,
  getStoredOwnerUser,
  isSampleOwnerMode,
  listSampleFacilities,
  setSampleOwnerMode,
  signInSampleOwner,
} from './owner-api.js';

export function OwnerDashboardPage() {
  const [user, setUser] = useState(getStoredOwnerUser);
  const [sampleMode, setSampleMode] = useState(isSampleOwnerMode);
  const [facilities] = useState(listSampleFacilities);

  const isOwner = user?.role === 'FACILITY_OWNER';

  function handleActivateSampleOwner() {
    signInSampleOwner();
    setUser(getStoredOwnerUser());
    setSampleMode(true);
  }

  function handleToggleMode(checked) {
    setSampleMode(checked);
    setSampleOwnerMode(checked);
  }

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
            <Link to="/owner/facilities" className="cc-nav-link">
              Cơ sở, sân & giá (UI-13)
            </Link>
            <Link to="/owner/schedule" className="cc-nav-link">
              Lịch sân & đổi lịch (UI-14)
            </Link>
            <Link to="/owner/direct-booking" className="cc-nav-link">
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
              Chế độ dữ liệu mẫu (`#70` vòng đầu)
            </label>
          </div>

          <h1 id="owner-dashboard-heading" className="cc-title">
            Quản lý hệ thống cơ sở thể thao
          </h1>
          <p className="cc-card-meta">
            Điều hướng nhanh tới quản lý cơ sở/sân/giá (UC-09–10), thay đổi lịch (UC-11–12) và đặt
            tại quầy (UC-13).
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

          <div className="cc-facility-grid">
            <article className="cc-card cc-facility-card">
              <span className="cc-badge">UI-13 · UC-09, UC-10</span>
              <h2 className="cc-card-title">Cơ sở, sân & bảng giá</h2>
              <p className="cc-card-meta">
                Tạo cơ sở mới, chỉnh sửa thông tin & tiện ích, thêm/đổi tên sân và cập nhật giá theo
                mốc thời gian hiệu lực.
              </p>
              <div className="cc-card-actions">
                <Link to="/owner/facilities" className="cc-btn-primary">
                  Mở quản lý cơ sở & giá
                </Link>
              </div>
            </article>

            <article className="cc-card cc-facility-card">
              <span className="cc-badge">UI-14 · UC-11, UC-12</span>
              <h2 className="cc-card-title">Lịch sân & thay đổi lịch</h2>
              <p className="cc-card-meta">
                Chặn khung giờ, đổi giờ mở cửa, xóa sân có xem trước đơn bị ảnh hưởng và mốc 24 giờ
                (phần của @buikhoa130406 nối API PR #77).
              </p>
              <div className="cc-card-actions">
                <Link to="/owner/schedule" className="cc-btn-secondary">
                  Đi tới màn lịch sân
                </Link>
              </div>
            </article>

            <article className="cc-card cc-facility-card">
              <span className="cc-badge">UI-15 · UC-13</span>
              <h2 className="cc-card-title">Đặt sân tại quầy</h2>
              <p className="cc-card-meta">
                Đặt trực tiếp 2 bước (giữ chỗ & xác nhận) miễn mốc 60 phút nhưng không đè lịch dùng
                chung (phần của @buikhoa130406 nối API PR #77).
              </p>
              <div className="cc-card-actions">
                <Link to="/owner/direct-booking" className="cc-btn-secondary">
                  Đi tới màn đặt tại quầy
                </Link>
              </div>
            </article>
          </div>
        </section>

        <section className="cc-card" aria-labelledby="owner-branches-heading">
          <div className="cc-schedule-toolbar">
            <h2 id="owner-branches-heading" className="cc-section-title">
              Cơ sở đang quản lý ({facilities.length} chi nhánh)
            </h2>
            <Link to="/owner/facilities?mode=create" className="cc-btn-primary">
              + Tạo cơ sở mới
            </Link>
          </div>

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
                    to={`/owner/facilities?facilityId=${encodeURIComponent(facility.id)}`}
                    className="cc-btn-primary"
                  >
                    Quản lý cơ sở & giá
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
