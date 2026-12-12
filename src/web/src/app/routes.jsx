import { useEffect, useState } from 'react';
import { createBrowserRouter, Link, useNavigate } from 'react-router-dom';
import { fetchCurrentUser, logoutAccount } from '../features/auth/auth-api.js';
import {
  getAccessToken,
  getCurrentUser,
  subscribeAuthChange,
} from '../features/auth/auth-session.js';
import { LoginPage } from '../features/auth/LoginPage.jsx';
import { RegisterPage } from '../features/auth/RegisterPage.jsx';
import { apiRequest } from '../lib/api-client.js';

function HomeRolePreviewPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getCurrentUser);
  const [healthStatus, setHealthStatus] = useState('Đang kiểm tra kết nối…');

  useEffect(() => {
    const unsubscribe = subscribeAuthChange(() => setUser(getCurrentUser()));
    return unsubscribe;
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/health', { signal: controller.signal })
      .then(() => setHealthStatus('API đã kết nối PostgreSQL.'))
      .catch((error) => {
        if (error.name !== 'AbortError') setHealthStatus('Đang chạy giao diện ở chế độ độc lập.');
      });
    if (getAccessToken()) {
      fetchCurrentUser({ signal: controller.signal }).catch(() => {});
    }
    return () => controller.abort();
  }, []);

  function handleLogout() {
    logoutAccount();
    navigate('/login');
  }

  return (
    <div className="cc-shell">
      <header className="cc-header">
        <div className="cc-brand">
          <Link to="/" className="cc-logo">
            CourtConnect
          </Link>
          <nav className="cc-nav" aria-label="Điều hướng theo vai trò">
            <Link to="/facilities" className="cc-nav-link">
              Tìm sân
            </Link>
            {user ? (
              <>
                {user.role === 'FACILITY_OWNER' ? (
                  <Link to="/owner" className="cc-nav-link">
                    Quản lý chủ sân
                  </Link>
                ) : (
                  <>
                    <Link to="/bookings" className="cc-nav-link">
                      Đơn đặt của tôi
                    </Link>
                    <Link to="/notifications" className="cc-nav-link">
                      Thông báo
                    </Link>
                  </>
                )}
                <button type="button" className="cc-btn-outline" onClick={handleLogout}>
                  Đăng xuất ({user.name || user.email})
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="cc-btn-outline">
                  Đăng nhập
                </Link>
                <Link to="/register" className="cc-btn-primary">
                  Đăng ký
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="cc-main">
        <section className="cc-card">
          <span className="cc-badge">PA5-03 · Tài khoản & phân quyền (UC-01–02)</span>
          <h1 className="cc-title">Trang chủ CourtConnect</h1>
          <p className="cc-card-meta" role="status">
            {healthStatus}
          </p>

          {user ? (
            <div className="cc-alert-info" data-testid="signed-in-summary">
              <p>
                Đang đăng nhập: <strong>{user.name}</strong> ({user.email}) · Vai trò:{' '}
                <strong data-testid="signed-in-role">{user.role}</strong>
              </p>
              <div className="cc-form-actions">
                {user.role === 'FACILITY_OWNER' ? (
                  <Link to="/owner" className="cc-btn-primary">
                    Mở bảng điều khiển chủ sân
                  </Link>
                ) : (
                  <Link to="/bookings" className="cc-btn-primary">
                    Xem đơn đặt của tôi
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="cc-form-actions">
              <Link to="/login" className="cc-btn-primary">
                Đăng nhập
              </Link>
              <Link to="/register" className="cc-btn-secondary">
                Đăng ký tài khoản
              </Link>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function NotFound() {
  return (
    <main className="cc-main">
      <div className="cc-card">
        <h1>Không tìm thấy trang</h1>
        <Link to="/" className="cc-btn-primary">
          Về trang chủ
        </Link>
      </div>
    </main>
  );
}

export const router = createBrowserRouter([
  { path: '/', element: <HomeRolePreviewPage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '*', element: <NotFound /> },
]);
