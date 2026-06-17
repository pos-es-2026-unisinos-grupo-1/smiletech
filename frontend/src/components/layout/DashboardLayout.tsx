import { useState } from 'react';
import { Outlet, useNavigate } from '@tanstack/react-router';
import { AppHeader } from './AppHeader';
import { AppSidebar } from './AppSidebar';
import { AppFooter } from './AppFooter';

function getStoredUser(): Record<string, unknown> {
  const user = localStorage.getItem('smiletech_user');
  return user ? JSON.parse(user) : {};
}

export function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarMobileOpen, setSidebarMobileOpen] = useState(false);
  const navigate = useNavigate();

  const user = getStoredUser();

  const handleLogout = () => {
    localStorage.removeItem('smiletech_token');
    localStorage.removeItem('smiletech_user');
    navigate({ to: '/login' });
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--st-content-bg)' }}>
      {/* Top Header */}
      <AppHeader
        onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
        onToggleMobileSidebar={() => setSidebarMobileOpen((prev) => !prev)}
        user={user}
        onLogout={handleLogout}
      />

      {/* Sidebar */}
      <AppSidebar
        collapsed={sidebarCollapsed}
        mobileOpen={sidebarMobileOpen}
        onCloseMobile={() => setSidebarMobileOpen(false)}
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
