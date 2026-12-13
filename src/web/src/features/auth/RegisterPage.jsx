import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  describeAuthError,
  isMockAuthEnabled,
  registerAccount,
  setMockAuthEnabled,
  validateRegisterInput,
} from './auth-api.js';

export function RegisterPage() {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('PLAYER');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [mockMode, setMockMode] = useState(isMockAuthEnabled);

  function handleToggleMock(checked) {
    setMockMode(checked);
    setMockAuthEnabled(checked);
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const payload = { name, email, phone, password, role };
    const errors = validateRegisterInput(payload);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const result = await registerAccount(payload, { mock: mockMode });
      // AC-04 / TC-001: Return guest to Login page without auto-signing in.
      navigate('/login', {
        replace: true,
        state: { registeredEmail: result.user?.email || email.trim() },
      });
    } catch (error) {
      setFormError(describeAuthError(error, 'Không thể đăng ký tài khoản. Vui lòng thử lại.'));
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
          <nav className="cc-nav" aria-label="Điều hướng đăng ký">
            <Link to="/" className="cc-nav-link">
              Trang chủ
            </Link>
            <Link to="/login" className="cc-btn-outline">
              Đăng nhập
            </Link>
          </nav>
        </div>
      </header>

      <main className="cc-main cc-auth-main">
        <section className="cc-card cc-auth-card" aria-labelledby="register-heading">
          <span className="cc-badge">Tạo tài khoản mới</span>
          <h1 id="register-heading" className="cc-title">
            Đăng ký tài khoản
          </h1>
          <p className="cc-card-meta">
            Chọn vai trò Người chơi hoặc Chủ sân. Sau khi đăng ký, bạn sẽ quay về trang Đăng nhập.
          </p>

          {formError && (
            <div role="alert" className="cc-alert-error" data-testid="register-error">
              {formError}
            </div>
          )}

          <form className="cc-auth-form" onSubmit={handleSubmit} noValidate>
            <label className="cc-field">
              <span>Họ và tên</span>
              <input
                type="text"
                name="name"
                autoComplete="name"
                placeholder="Nguyễn Văn A"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, name: '' }));
                }}
                aria-invalid={Boolean(fieldErrors.name)}
              />
              {fieldErrors.name && <span className="cc-field-error">{fieldErrors.name}</span>}
            </label>

            <label className="cc-field">
              <span>Email</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                placeholder="example@courtconnect.local"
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
              <span>Số điện thoại (tối thiểu 8 ký tự)</span>
              <input
                type="tel"
                name="phone"
                autoComplete="tel"
                placeholder="0900000011"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, phone: '' }));
                }}
                aria-invalid={Boolean(fieldErrors.phone)}
              />
              {fieldErrors.phone && <span className="cc-field-error">{fieldErrors.phone}</span>}
            </label>

            <label className="cc-field">
              <span>Mật khẩu (từ 8 ký tự, tối đa 72 byte UTF-8)</span>
              <input
                type="password"
                name="password"
                autoComplete="new-password"
                placeholder="Từ 8 ký tự, tối đa 72 byte"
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

            <label className="cc-field">
              <span>Vai trò tài khoản</span>
              <select
                name="role"
                value={role}
                onChange={(event) => {
                  setRole(event.target.value);
                  setFieldErrors((prev) => ({ ...prev, role: '' }));
                }}
              >
                <option value="PLAYER">Người chơi (PLAYER)</option>
                <option value="FACILITY_OWNER">Chủ sân (FACILITY_OWNER)</option>
              </select>
              {fieldErrors.role && <span className="cc-field-error">{fieldErrors.role}</span>}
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
                {submitting ? 'Đang tạo tài khoản…' : 'Đăng ký'}
              </button>
              <Link to="/login" className="cc-btn-secondary">
                Quay lại đăng nhập
              </Link>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
