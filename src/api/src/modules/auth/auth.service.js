import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ApiError } from '../../http/api-error.js';

const issuer = 'courtconnect';
const roles = ['PLAYER', 'FACILITY_OWNER'];

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function registration(input) {
  const name = text(input?.name);
  const email = text(input?.email).toLowerCase();
  const phone = text(input?.phone);
  const password = input?.password;
  if (!name || !/^[^\s@]+@[^\s@]+$/.test(email) || [...phone].length < 8 ||
      !roles.includes(input?.role) || !text(password) || [...password].length < 8 ||
      bcrypt.truncates(password) || [name, email, phone].some(value => value.includes('\0'))) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Kiểm tra họ tên, email, vai trò, số điện thoại và mật khẩu (8 ký tự trở lên, tối đa 72 byte cho mật khẩu).');
  }
  return { name, email, phone, role: input.role, password };
}

export function createAuthService(repository, secret) {
  if (typeof secret !== 'string' || Buffer.byteLength(secret.trim()) < 32) {
    throw new Error('Set JWT_SECRET to at least 32 random bytes.');
  }

  return {
    async register(input) {
      const { password, ...profile } = registration(input);
      return repository.register(profile, await bcrypt.hash(password, 10));
    },

    async login(input) {
      const email = text(input?.email).toLowerCase();
      const password = input?.password;
      const invalid = new ApiError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng.');
      if (!email || email.includes('\0') || !text(password) || bcrypt.truncates(password)) throw invalid;
      const account = await repository.byEmail(email);
      if (!account || !(await bcrypt.compare(password, account.password_hash))) throw invalid;
      const { id, name, phone, role } = account;
      const accessToken = jwt.sign({ role }, secret, { subject: id, issuer, expiresIn: '1h', algorithm: 'HS256' });
      return { accessToken, user: { id, name, phone, role, email: account.email } };
    },

    async session(token) {
      let claims;
      try {
        claims = jwt.verify(token, secret, { issuer, algorithms: ['HS256'] });
      } catch {
        return null;
      }
      if (!Number.isInteger(claims.exp) || typeof claims.sub !== 'string' ||
          !/^[1-9]\d{0,18}$/.test(claims.sub) || BigInt(claims.sub) > 9223372036854775807n) return null;
      const user = await repository.byId(claims.sub);
      return user && roles.includes(user.role) && user.role === claims.role ? user : null;
    },
  };
}
