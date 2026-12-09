import { useEffect, useState } from 'react';
import { createBrowserRouter, Link } from 'react-router-dom';
import { apiRequest } from '../lib/api-client.js';

function FoundationPage() {
  const [status, setStatus] = useState('Đang kiểm tra kết nối…');

  useEffect(() => {
    const request = new AbortController();
    apiRequest('/health', { signal: request.signal })
      .then(() => setStatus('API đã kết nối PostgreSQL.'))
      .catch((error) => {
        if (error.name !== 'AbortError') setStatus('Chưa kết nối được với API hoặc PostgreSQL.');
      });
    return () => request.abort();
  }, []);

  return (
    <main>
      <h1>CourtConnect</h1>
      <p role="status">{status}</p>
    </main>
  );
}

function NotFound() {
  return (
    <main>
      <h1>Không tìm thấy trang</h1>
      <Link to="/">Về trang chủ</Link>
    </main>
  );
}

export const router = createBrowserRouter([
  { path: '/', element: <FoundationPage /> },
  { path: '*', element: <NotFound /> },
]);
