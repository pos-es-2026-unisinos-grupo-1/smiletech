/* eslint-disable react-refresh/only-export-components */
import { createRootRoute, createRoute, createRouter, redirect, Outlet, useNavigate } from '@tanstack/react-router';
import { Login } from './components/auth/Login';
import { ForgotPassword } from './components/auth/ForgotPassword';
import { ResetPassword } from './components/auth/ResetPassword';
import { Dashboard } from './components/dashboard/Dashboard';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { UserManagement } from './components/users/UserManagement';
import { PatientList } from './components/patients/PatientList';
import { PatientDetail } from './components/patients/PatientDetail';
import { AppointmentList } from './components/appointments/AppointmentList';
import { AppointmentCalendar } from './components/appointments/AppointmentCalendar';
import { ClinicSettings } from './components/settings/ClinicSettings';
import { ScheduleSettings } from './components/settings/ScheduleSettings';
import { MyScheduleSettings } from './components/settings/MyScheduleSettings';
import { RegisterClinic } from './components/auth/RegisterClinic';
import { ClinicsManagement } from './components/settings/ClinicsManagement';
import { FinancialOverview } from './components/financial/FinancialOverview';
import { AppointmentQueue } from './components/appointments/AppointmentQueue';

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
      onLoginSuccess={handleLoginSuccess}
      onNavigateToForgotPassword={() => navigate({ to: '/forgot-password' })}
      onNavigateToRegisterClinic={() => navigate({ to: '/register-clinic' })}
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

function getStoredUserRole(): string {
  const user = localStorage.getItem('smiletech_user');
  if (!user) return '';
  try {
    return JSON.parse(user).role || '';
  } catch {
    return '';
  }
}

export const usersRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/settings/users',
  beforeLoad: () => {
    if (getStoredUserRole() !== 'ADMIN') {
      throw redirect({ to: '/dashboard' });
    }
  },
  component: UserManagement,
});

export const clinicSettingsRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/settings/general',
  beforeLoad: () => {
    if (getStoredUserRole() !== 'ADMIN') {
      throw redirect({ to: '/dashboard' });
    }
  },
  component: ClinicSettings,
});

export const clinicsManagementRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/settings/clinics',
  beforeLoad: () => {
    if (getStoredUserRole() !== 'ADMIN') {
      throw redirect({ to: '/dashboard' });
    }
  },
  component: ClinicsManagement,
});

export const settingsRedirectRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/settings',
  beforeLoad: () => {
    throw redirect({ to: '/settings/general' });
  },
});

function RegisterClinicRouteComponent() {
  const navigate = useNavigate();
  return (
    <RegisterClinic
      onNavigateToLogin={() => navigate({ to: '/login' })}
    />
  );
}

export const registerClinicRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/register-clinic',
  beforeLoad: () => {
    if (isAuthenticated()) {
      throw redirect({ to: '/dashboard' });
    }
  },
  component: RegisterClinicRouteComponent,
});

export const patientsRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/patients',
  component: PatientList,
});

function canManageAppointments(): boolean {
  const role = getStoredUserRole();
  return role === 'ADMIN' || role === 'RECEPTIONIST' || role === 'DENTIST';
}

function canViewCalendar(): boolean {
  const role = getStoredUserRole();
  return role === 'ADMIN' || role === 'RECEPTIONIST' || role === 'DENTIST';
}

export const appointmentsRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/appointments',
  beforeLoad: () => {
    if (!canManageAppointments()) {
      throw redirect({ to: '/appointments/calendar' });
    }
  },
  component: AppointmentList,
});

export const appointmentCalendarRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/appointments/calendar',
  beforeLoad: () => {
    if (!canViewCalendar()) {
      throw redirect({ to: '/dashboard' });
    }
  },
  component: AppointmentCalendar,
});

export const appointmentQueueRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/appointments/queue',
  beforeLoad: () => {
    if (!canViewCalendar()) {
      throw redirect({ to: '/dashboard' });
    }
  },
  component: AppointmentQueue,
});

function canViewSchedules(): boolean {
  const role = getStoredUserRole();
  return role === 'ADMIN' || role === 'RECEPTIONIST';
}

export const scheduleSettingsRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/settings/schedules',
  beforeLoad: () => {
    if (!canViewSchedules()) {
      throw redirect({ to: '/dashboard' });
    }
  },
  component: ScheduleSettings,
});

export const myScheduleRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/settings/my-schedule',
  beforeLoad: () => {
    if (getStoredUserRole() !== 'DENTIST') {
      throw redirect({ to: '/dashboard' });
    }
  },
  component: MyScheduleSettings,
});

export const patientDetailRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/patients/$id',
  component: PatientDetail,
});

export const financialRoute = createRoute({
  getParentRoute: () => dashboardLayoutRoute,
  path: '/financial',
  component: FinancialOverview,
});

// ====== ROUTE TREE ======

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
  registerClinicRoute,
  dashboardLayoutRoute.addChildren([
    dashboardRoute,
    usersRoute,
    clinicSettingsRoute,
    clinicsManagementRoute,
    settingsRedirectRoute,
    patientsRoute,
    patientDetailRoute,
    appointmentsRoute,
    appointmentCalendarRoute,
    appointmentQueueRoute,
    scheduleSettingsRoute,
    myScheduleRoute,
    financialRoute,
  ]),
]);

export const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
