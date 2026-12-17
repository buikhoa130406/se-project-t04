import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  describeAuthError,
  isMockAuthEnabled,
  loginAccount,
  setMockAuthEnabled,
  validateLoginInput,
} from './auth-api.js';

export function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const fromProceed = location.state?.reason === 'PROCEED_TO_BOOKING';
  const registeredEmail = location.state?.registeredEmail ?? '';

  const [email, setEmail] = useState(registeredEmail);
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [mockMode, setMockMode] = useState(isMockAuthEnabled);

  function handleToggleMock(checked) {
    setMockMode(checked);
    setMockAuthEnabled(checked);
    setFormError('');
  }

  function fillSampleAccount(sampleEmail) {
    handleToggleMock(true);
    setEmail(sampleEmail);
    setPassword('TestPass123!');
    setFieldErrors({});
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const errors = validateLoginInput({ email, password });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await loginAccount({ email, password }, { mock: mockMode });
      // AC-03 / TC-012 / TC-013 / TC-018: Always land on Home with no hold and no carried-over slots.
      navigate('/', { replace: true });
    } catch (error) {
      setFormError(describeAuthError(error, 'Đăng nhập không thành công. Vui lòng thử lại.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="cc-shell">
      <header className="cc-header">
        <div className="cc-brand">
          <Link to="/" className="cc-logo">
            CourtConnect
          </Link>
          <nav className="cc-nav" aria-label="Điều hướng xác thực">
            <Link to="/" className="cc-nav-link">
              Trang chủ
            </Link>
            <Link to="/register" className="cc-btn-outline">
              Đăng ký
            </Link>
          </nav>
        </div>
      </header>

      <main className="cc-main cc-auth-main">
        <section className="cc-card cc-auth-card" aria-labelledby="login-heading">
          <span className="cc-badge">Tài khoản CourtConnect</span>
          <h1 id="login-heading" className="cc-title">
            Đăng nhập
          </h1>
          <p className="cc-card-meta">
            Đăng nhập bằng tài khoản Người chơi hoặc Chủ sân để đặt sân hoặc quản lý cơ sở.
          </p>

          {fromProceed && (
            <div role="status" className="cc-alert-info" data-testid="proceed-login-notice">
              Bạn cần đăng nhập để tiếp tục đặt sân. Sau khi đăng nhập, bạn sẽ trở về Trang chủ để
              chọn lại khung giờ (chưa có lượt giữ chỗ nào được tạo).
            </div>
          )}

          {registeredEmail && (
            <div role="status" className="cc-alert-success" data-testid="register-success-notice">
              Đăng ký tài khoản thành công. Vui lòng đăng nhập để tiếp tục.
            </div>
          )}

          {formError && (
            <div role="alert" className="cc-alert-error" data-testid="login-error">
              {formError}
            </div>
          )}

          <form className="cc-auth-form" onSubmit={handleSubmit} noValidate>
            <label className="cc-field">
              <span>Email</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                placeholder="player1@test.courtconnect.local"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, email: '' }));
                }}
                aria-invalid={Boolean(fieldErrors.email)}
              />
              {fieldErrors.email && <span className="cc-field-error">{fieldErrors.email}</span>}
            </label>

            <label className="cc-field">
              <span>Mật khẩu</span>
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                placeholder="Nhập mật khẩu (tối thiểu 8 ký tự)"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, password: '' }));
                }}
                aria-invalid={Boolean(fieldErrors.password)}
              />
              {fieldErrors.password && (
                <span className="cc-field-error">{fieldErrors.password}</span>
              )}
            </label>

            <label className="cc-checkbox">
              <input
                type="checkbox"
                checked={mockMode}
                onChange={(event) => handleToggleMock(event.target.checked)}
              />
              Dùng dữ liệu mẫu cục bộ (khi API #65 chưa kết nối)
            </label>

            <div className="cc-form-actions">
              <button type="submit" className="cc-btn-primary" disabled={submitting}>
                {submitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
              </button>
              <Link to="/register" className="cc-btn-secondary">
                Đăng ký tài khoản
              </Link>
            </div>
          </form>

          <div className="cc-sample-box">
            <p className="cc-card-meta">Tài khoản mẫu PA4 (nhấn để điền nhanh ở chế độ mẫu):</p>
            <div className="cc-form-actions">
              <button
                type="button"
                className="cc-chip"
                onClick={() => fillSampleAccount('player1@test.courtconnect.local')}
              >
                Mẫu Người chơi (PLAYER)
              </button>
              <button
                type="button"
                className="cc-chip"
                onClick={() => fillSampleAccount('owner1@test.courtconnect.local')}
              >
                Mẫu Chủ sân (FACILITY_OWNER)
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
