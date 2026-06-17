import { createRootRoute, createRoute, createRouter, redirect, Outlet, useNavigate } from '@tanstack/react-router';
import { Activity, CheckCircle } from 'lucide-react';
import { Login } from './components/auth/Login';
import { ForgotPassword } from './components/auth/ForgotPassword';
import { ResetPassword } from './components/auth/ResetPassword';
import { Dashboard } from './components/dashboard/Dashboard';

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

function isAuthenticated(): boolean {
  return !!localStorage.getItem('smiletech_token');
}

function getStoredUser(): Record<string, unknown> {
  const user = localStorage.getItem('smiletech_user');
  return user ? JSON.parse(user) : {};
}

function getStoredToken(): string {
  return localStorage.getItem('smiletech_token') || '';
}

// Root Route com Layout Global Compartilhado
export const rootRoute = createRootRoute({
  component: () => (
    <div className="min-h-screen bg-zinc-950 text-white font-sans flex flex-col items-center py-10 px-4 md:px-8 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(13,148,136,0.15),rgba(255,255,255,0))] w-full">
      {/* Header Centralizado */}
      <div className="w-full max-w-5xl flex flex-col items-center text-center mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-400 text-xs font-semibold mb-4 animate-pulse">
          <Activity size={12} />
          SISTEMA DE AUTENTICAÇÃO ATIVO (LOCAL JWT + TANSTACK ROUTER)
        </div>
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-teal-400 via-cyan-300 to-sky-400 mb-3">
          SmileTech
        </h1>
        <p className="text-zinc-400 text-sm md:text-base max-w-2xl">
          Painel de homologação gerenciado por rotas tipadas do TanStack Router.
        </p>
      </div>

      {/* Conteúdo da Rota Ativa */}
      <div className="w-full max-w-5xl flex justify-center items-start">
        <Outlet />
      </div>

      {/* Checklist Estrutural */}
      <div className="w-full max-w-5xl mt-12 p-6 bg-zinc-900/30 border border-zinc-800 rounded-xl backdrop-blur-sm">
        <h3 className="text-base font-bold mb-4 flex items-center gap-2 text-teal-300">
          <CheckCircle size={18} />
          Estrutura do Módulo de Autenticação
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-zinc-400">
          <div className="p-3 bg-zinc-950/40 rounded border border-zinc-800 space-y-1.5">
            <span className="font-semibold text-zinc-200">1. Criptografia & BD</span>
            <ul className="space-y-1 list-disc list-inside">
              <li className="text-emerald-400">Prisma Postgres Schema</li>
              <li className="text-emerald-400">Hash PBKDF2 (crypto)</li>
              <li className="text-emerald-400">Seed de dados local</li>
            </ul>
          </div>
          <div className="p-3 bg-zinc-950/40 rounded border border-zinc-800 space-y-1.5">
            <span className="font-semibold text-zinc-200">2. Segurança (NestJS)</span>
            <ul className="space-y-1 list-disc list-inside">
              <li className="text-emerald-400">Passport JwtStrategy</li>
              <li className="text-emerald-400">Bloqueio temporário (5 falhas)</li>
              <li className="text-emerald-400">Validação de Conta Ativa</li>
            </ul>
          </div>
          <div className="p-3 bg-zinc-950/40 rounded border border-zinc-800 space-y-1.5">
            <span className="font-semibold text-zinc-200">3. Roteamento (TanStack)</span>
            <ul className="space-y-1 list-disc list-inside">
              <li className="text-emerald-400">Rotas Declarativas e Guards</li>
              <li className="text-emerald-400">Query Params para Tokens</li>
              <li className="text-emerald-400">Sessão Local Persistida</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  ),
});

// Index Route -> Redireciona para o dashboard
export const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    throw redirect({ to: '/dashboard' });
  },
});

// Login Route
export const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  beforeLoad: () => {
    if (isAuthenticated()) {
      throw redirect({ to: '/dashboard' });
    }
  },
  component: () => {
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
  },
});

// Forgot Password Route
export const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/forgot-password',
  component: () => {
    const navigate = useNavigate();
    return (
      <ForgotPassword
        apiUrl={apiUrl}
        onNavigateToLogin={() => navigate({ to: '/login' })}
        onNavigateToResetPassword={(token) => navigate({ to: '/reset-password', search: { token } })}
      />
    );
  },
});

interface ResetPasswordSearch {
  token: string;
}

// Reset Password Route
export const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/reset-password',
  validateSearch: (search: Record<string, unknown>): ResetPasswordSearch => {
    return {
      token: (search.token as string) || '',
    };
  },
  component: () => {
    const navigate = useNavigate();
    const { token } = resetPasswordRoute.useSearch();

    return (
      <ResetPassword
        apiUrl={apiUrl}
        token={token}
        onNavigateToLogin={() => navigate({ to: '/login' })}
      />
    );
  },
});

// Dashboard Route
export const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/dashboard',
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: '/login' });
    }
  },
  component: () => {
    const navigate = useNavigate();
    const user = getStoredUser();
    const token = getStoredToken();

    const handleLogout = () => {
      localStorage.removeItem('smiletech_token');
      localStorage.removeItem('smiletech_user');
      navigate({ to: '/login' });
    };

    return (
      <Dashboard
        apiUrl={apiUrl}
        user={user}
        token={token}
        onLogout={handleLogout}
      />
    );
  },
});

// Criando a árvore de rotas
const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  forgotPasswordRoute,
  resetPasswordRoute,
  dashboardRoute,
]);

// Criando o roteador
export const router = createRouter({ routeTree });

// Declarando tipos para segurança de tipo
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
