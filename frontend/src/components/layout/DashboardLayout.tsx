import { useState } from 'react';
import { Outlet, useNavigate } from '@tanstack/react-router';
import { AppHeader } from './AppHeader';
import { AppSidebar } from './AppSidebar';
import { AppFooter } from './AppFooter';
import { useApi } from '@/contexts/ApiContext';
import { Button } from '@/components/ui/button';
import { X, User, Shield, Mail, AlertCircle, Check, Loader2 } from 'lucide-react';

function getStoredUser(): Record<string, unknown> {
  const user = localStorage.getItem('smiletech_user');
  return user ? JSON.parse(user) : {};
}

export function DashboardLayout() {
  const { apiUrl } = useApi();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarMobileOpen, setSidebarMobileOpen] = useState(false);
  const navigate = useNavigate();

  // Profile modal states
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  
  const [currentUser, setCurrentUser] = useState<Record<string, unknown>>(() => getStoredUser());

  const handleLogout = () => {
    localStorage.removeItem('smiletech_token');
    localStorage.removeItem('smiletech_user');
    navigate({ to: '/login' });
  };

  const openProfileModal = () => {
    const freshUser = getStoredUser();
    setCurrentUser(freshUser);
    setProfileName((freshUser.name as string) || '');
    setProfileError(null);
    setProfileSuccess(null);
    setProfileModalOpen(true);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileError(null);
    setProfileSuccess(null);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/users/${currentUser.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: profileName }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Erro ao atualizar perfil');
      }

      const updatedUser = { ...currentUser, name: result.user.name };
      localStorage.setItem('smiletech_user', JSON.stringify(updatedUser));
      setCurrentUser(updatedUser);

      setProfileSuccess('Perfil atualizado com sucesso!');
      setTimeout(() => {
        setProfileModalOpen(false);
      }, 1200);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar perfil.';
      setProfileError(msg);
    } finally {
      setProfileLoading(false);
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'Administrador';
      case 'DENTIST':
        return 'Dentista';
      case 'RECEPTIONIST':
        return 'Recepcionista';
      default:
        return role;
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--st-content-bg)' }}>
      {/* Top Header */}
      <AppHeader
        onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
        onToggleMobileSidebar={() => setSidebarMobileOpen((prev) => !prev)}
        user={currentUser}
        onLogout={handleLogout}
        onOpenProfile={openProfileModal}
      />

      {/* Sidebar */}
      <AppSidebar
        collapsed={sidebarCollapsed}
        mobileOpen={sidebarMobileOpen}
        onCloseMobile={() => setSidebarMobileOpen(false)}
        user={currentUser}
      />

      {/* Main content area */}
      <main
        className="flex-1 flex flex-col content-push"
        style={{
          marginTop: 'var(--st-header-height)',
          marginLeft: sidebarCollapsed ? 'var(--st-sidebar-mini-width)' : 'var(--st-sidebar-width)',
        }}
      >
        {/* Page content via router Outlet */}
        <div className="flex-1">
          <Outlet />
        </div>

        {/* Footer */}
        <AppFooter />
      </main>

      {/* Profile Edit Modal */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            className="w-full max-w-md rounded-lg border shadow-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
            }}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--st-card-border)' }}>
              <div className="flex items-center gap-2 text-[var(--st-primary)]">
                <User size={18} />
                <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>Meu Perfil</h3>
              </div>
              <button
                onClick={() => setProfileModalOpen(false)}
                className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-55 hover:opacity-100 transition-opacity"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleUpdateProfile} className="p-5 space-y-4">
              {profileSuccess && (
                <div className="flex items-center gap-2 p-3 text-xs bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-md dark:bg-emerald-950/20 dark:border-emerald-800 dark:text-emerald-300">
                  <Check size={16} className="shrink-0" />
                  <span>{profileSuccess}</span>
                </div>
              )}

              {profileError && (
                <div className="flex items-center gap-2 p-3 text-xs bg-red-50 border border-red-200 text-red-700 rounded-md dark:bg-red-950/20 dark:border-red-800 dark:text-red-300">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{profileError}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold opacity-70">Nome Completo</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Dr. Marcelo Silva"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                  style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold opacity-70">E-mail (Não alterável)</label>
                <div className="relative opacity-60">
                  <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                  <input
                    type="email"
                    disabled
                    value={(currentUser.email as string) || ''}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent cursor-not-allowed"
                    style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold opacity-70">Cargo / Função (Não alterável)</label>
                <div className="relative opacity-60">
                  <Shield size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                  <input
                    type="text"
                    disabled
                    value={getRoleLabel((currentUser.role as string) || '')}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent cursor-not-allowed"
                    style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                  />
                </div>
              </div>

              <div className="border-t pt-4 mt-6 flex justify-end gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
                <Button type="button" variant="outline" onClick={() => setProfileModalOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" variant="teal" disabled={profileLoading || !!profileSuccess}>
                  {profileLoading ? (
                    <span className="flex items-center gap-1">
                      <Loader2 className="animate-spin" size={14} />
                      Salvando...
                    </span>
                  ) : (
                    'Salvar Alterações'
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Responsive: on mobile, no margin-left on main */}
      <style>{`
        @media (max-width: 1023px) {
          main.content-push {
            margin-left: 0 !important;
          }
        }
      `}</style>
    </div>
  );
}
