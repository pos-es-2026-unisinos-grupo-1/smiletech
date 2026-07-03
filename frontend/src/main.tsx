import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { router } from './router.tsx';

// Intercept global fetch to catch 401 Unauthorized errors
const { fetch: originalFetch } = window;
window.fetch = async (...args) => {
  const response = await originalFetch(...args);

  if (response.status === 401) {
    const urlString = typeof args[0] === 'string'
      ? args[0]
      : args[0] instanceof URL
        ? args[0].toString()
        : args[0] instanceof Request
          ? args[0].url
          : '';

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
    const isPublicAuthRoute =
      urlString.includes('/auth/login') ||
      urlString.includes('/auth/recover-password') ||
      urlString.includes('/auth/reset-password');

    if (urlString.includes(apiUrl) && !isPublicAuthRoute) {
      localStorage.removeItem('smiletech_token');
      localStorage.removeItem('smiletech_user');
      
      try {
        router.navigate({ to: '/login' });
      } catch {
        window.location.href = '/login';
      }
    }
  }

  return response;
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
