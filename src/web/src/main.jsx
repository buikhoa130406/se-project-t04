import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { router } from './app/routes.jsx';
import { clearLegacyMockAuthSession } from './features/auth/auth-session.js';
import './styles.css';

clearLegacyMockAuthSession();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
