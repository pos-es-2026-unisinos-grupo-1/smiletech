/* eslint-disable react-refresh/only-export-components */
import { createRootRoute, createRoute, createRouter, redirect, Outlet, useNavigate } from '@tanstack/react-router';
import { Login } from './components/auth/Login';
import { ForgotPassword } from './components/auth/ForgotPassword';
import { ResetPassword } from './components/auth/ResetPassword';
import { Dashboard } from './components/dashboard/Dashboard';
import { DashboardLayout } from './components/layout/DashboardLayout';

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

function isAuthenticated(): boolean {
  return !!localStorage.getItem('smiletech_token');
}

// Root Route — neutral wrapper
export const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

// Index Route -> redirect to dashboard
export const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    throw redirect({ to: '/dashboard' });
  },
});

// ====== AUTH ROUTES (standalone, no sidebar) ======

function LoginRouteComponent() {
  const navigate = useNavigate();

  const handleLoginSuccess = (newToken: string, loggedUser: Record<string, unknown>) => {
    localStorage.setItem('smiletech_token', newToken);
    localStorage.setItem('smiletech_user', JSON.stringify(loggedUser));
    navigate({ to: '/dashboard' });
  };

  return (
    <Login
      apiUrl={apiUrl}
      onLoginSuccess={handleLoginSuccess}
      onNavigateToForgotPassword={() => navigate({ to: '/forgot-password' })}
    />
  );
}

export const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  beforeLoad: () => {
    if (isAuthenticated()) {
      throw redirect({ to: '/dashboard' });
    }
  },
  component: LoginRouteComponent,
});

function ForgotPasswordRouteComponent() {
  const navigate = useNavigate();
  return (
    <ForgotPassword
      apiUrl={apiUrl}
      onNavigateToLogin={() => navigate({ to: '/login' })}
    />
  );
}

export const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/forgot-password',
  component: ForgotPasswordRouteComponent,
});

interface ResetPasswordSearch {
  token: string;
}

function ResetPasswordRouteComponent() {
  const navigate = useNavigate();
  const { token } = resetPasswordRoute.useSearch();

  return (
    <ResetPassword
      apiUrl={apiUrl}
      token={token}
      onNavigateToLogin={() => navigate({ to: '/login' })}
    />
  );
}

export const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/reset-password',
  validateSearch: (search: Record<string, unknown>): ResetPasswordSearch => {
    return {
      token: (search.token as string) || '',
    };
  },
  component: ResetPasswordRouteComponent,
});

// ====== DASHBOARD LAYOUT ROUTE (with sidebar + header + footer) ======

export const dashboardLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'dashboard-layout',
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: '/login' });
    }
  },
  component: DashboardLayout,
});

// Dashboard page (child of layout)
export const dashboardRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/dashboard',
  component: Dashboard,
});

// ====== ROUTE TREE ======

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
  dashboardLayoutRoute.addChildren([
    dashboardRoute,
  ]),
]);

export const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
