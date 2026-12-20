import { ApiError } from '../../http/api-error.js';

export function createAuthenticate(service) {
  return async function authenticate(request, _response, next) {
    const token = /^Bearer (\S+)$/i.exec(request.get('authorization') ?? '')?.[1];
    const user = token && await service.session(token);
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập lại.');
    request.user = user;
    next();
  };
}

export function requireRole(role) {
  return (request, _response, next) => {
    if (!request.user) throw new ApiError(401, 'UNAUTHORIZED', 'Vui lòng đăng nhập.');
    if (request.user.role !== role) {
      const code = role === 'FACILITY_OWNER' ? 'NOT_FACILITY_OWNER' : 'FORBIDDEN';
      throw new ApiError(403, code, 'Bạn không có quyền thực hiện thao tác này.');
    }
    next();
  };
}
