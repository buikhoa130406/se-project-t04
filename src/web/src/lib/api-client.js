export class ApiRequestError extends Error {
  constructor(status, error) {
    super(error?.message ?? 'Request failed.');
    this.status = status;
    this.code = error?.code ?? 'REQUEST_FAILED';
    this.details = error?.details ?? {};
    this.serverNow = error?.serverNow;
  }
}

export async function apiRequest(path, { token, body, headers, ...options } = {}) {
  const requestHeaders = new Headers(headers);
  requestHeaders.set('Accept', 'application/json');
  if (token) requestHeaders.set('Authorization', `Bearer ${token}`);
  if (body !== undefined) requestHeaders.set('Content-Type', 'application/json');

  const response = await fetch(`/api/v1${path}`, {
    ...options,
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (response.status === 204) return undefined;

  const data = await response.json().catch(() => undefined);
  if (!response.ok || data === undefined) {
    throw new ApiRequestError(response.status, data?.error);
  }
  return data;
}
