import { useState, useEffect } from 'react';
import { useLocation, useRouter } from '@tanstack/react-router';
import {
  LayoutDashboard,
  Users,
  Calendar,
  DollarSign,
  Settings,
  ChevronDown,
  Stethoscope,
  X,
  Building,
  CalendarDays,
  List,
  Clock,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface MenuItem {
  label: string;
  icon: LucideIcon;
  path?: string;
  search?: Record<string, unknown>;
  children?: MenuItem[];
  badge?: { text: string; variant: 'info' | 'danger' | 'warning' | 'success' };
}

const badgeColors: Record<string, string> = {
  info: 'bg-sky-500',
  danger: 'bg-red-500',
  warning: 'bg-amber-500',
  success: 'bg-emerald-500',
};

function canManageAppointments(role: string) {
  return role === 'ADMIN' || role === 'RECEPTIONIST' || role === 'DENTIST';
}

function canViewCalendar(role: string) {
  return role === 'ADMIN' || role === 'RECEPTIONIST' || role === 'DENTIST';
}

interface AppSidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  user: Record<string, unknown>;
}

export function AppSidebar({ collapsed, mobileOpen, onCloseMobile, user }: AppSidebarProps) {
  const location = useLocation();
  const currentPath = location.pathname;
  const role = (user?.role as string) || '';

  const menuItems: MenuItem[] = [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    { label: 'Pacientes', icon: Users, path: '/patients' },
    ...(canViewCalendar(role)
      ? [
          {
            label: 'Agenda',
            icon: Calendar,
            children: [
              { label: 'Calendário', icon: CalendarDays, path: '/appointments/calendar' },
              ...(canManageAppointments(role)
                ? [{ label: 'Agendamentos', icon: List, path: '/appointments' }]
                : []),
              ...(role === 'RECEPTIONIST'
                ? [{ label: 'Grade de Horários', icon: Clock, path: '/settings/schedules' }]
                : []),
              ...(role === 'DENTIST'
                ? [{ label: 'Meus Horários', icon: Clock, path: '/settings/my-schedule' }]
                : []),
            ],
          },
        ]
      : []),
    { label: 'Financeiro', icon: DollarSign, path: '/financial' },
    ...(role === 'ADMIN'
      ? [
          {
            label: 'Configurações',
            icon: Settings,
            children: [
              { label: 'Geral', icon: Settings, path: '/settings/general' },
              { label: 'Usuários', icon: Users, path: '/settings/users' },
              { label: 'Clínicas', icon: Building, path: '/settings/clinics' },
            ],
          },
        ]
      : []),
              { label: 'Grade de Horários', icon: Clock, path: '/settings/schedules' },
            ]
          : []),
      ],
    },
  ];

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`
          fixed top-0 left-0 h-full z-50 flex flex-col sidebar-transition sidebar-scroll overflow-y-auto overflow-x-hidden
          lg:z-30
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0
        `}
        style={{
          width: collapsed ? 'var(--st-sidebar-mini-width)' : 'var(--st-sidebar-width)',
          backgroundColor: 'var(--st-sidebar-bg)',
          borderRight: '1px solid var(--st-sidebar-border)',
          paddingTop: 'var(--st-header-height)',
        }}
      >
        {/* Brand */}
        <div
          className="flex items-center gap-3 px-4 py-4 border-b"
          style={{ borderColor: 'var(--st-sidebar-border)' }}
        >
          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--st-primary)', color: '#fff' }}
          >
            <Stethoscope size={16} />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">SmileTech</p>
              <p className="text-[10px] tracking-wider uppercase" style={{ color: 'var(--st-sidebar-color)' }}>
                Clínica Online
              </p>
            </div>
          )}

          {/* Mobile close */}
          <button
            onClick={onCloseMobile}
            className="ml-auto lg:hidden p-1 rounded hover:bg-white/10 text-white/60 hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Menu */}
        <nav className="flex-1 py-3 px-2 space-y-0.5">
          {menuItems.map((item) => (
            <SidebarItem
              key={item.label}
              item={item}
              collapsed={collapsed}
              currentPath={currentPath}
              onNavigate={onCloseMobile}
            />
          ))}
        </nav>
      </aside>
    </>
  );
}

interface SidebarItemProps {
  item: MenuItem;
  collapsed: boolean;
  currentPath: string;
  depth?: number;
  onNavigate: () => void;
}

function SidebarItem({ item, collapsed, currentPath, depth = 0, onNavigate }: SidebarItemProps) {
  const isActive = item.path ? currentPath === item.path : false;
  const hasChildren = item.children && item.children.length > 0;
  const isChildActive = hasChildren && item.children!.some((c) => c.path === currentPath);
  const [open, setOpen] = useState(isChildActive);
 
  useEffect(() => {
    if (isChildActive) {
      const timer = setTimeout(() => {
        setOpen(true);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isChildActive]);

  const router = useRouter();

  const handleClick = () => {
    if (hasChildren) {
      setOpen((prev) => !prev);
    } else if (item.path) {
      router.navigate({ to: item.path, search: item.search });
      onNavigate();
    }
  };

  const Icon = item.icon;
  const activeStyles = isActive || isChildActive
    ? { backgroundColor: 'var(--st-sidebar-active-bg)', color: 'var(--st-sidebar-active-color)' }
    : {};

  return (
    <div>
      <button
        onClick={handleClick}
        className={`
          w-full flex items-center gap-3 rounded-md text-sm font-medium transition-colors
          ${depth === 0 ? 'px-3 py-2.5' : 'px-3 py-2 pl-10'}
          ${isActive || isChildActive ? '' : 'hover:bg-white/5'}
        `}
        style={{
          color: isActive || isChildActive ? 'var(--st-sidebar-active-color)' : 'var(--st-sidebar-color)',
          ...activeStyles,
        }}
        title={collapsed ? item.label : undefined}
      >
        <Icon size={18} className="shrink-0" />
        {!collapsed && (
          <>
            <span className="flex-1 text-left truncate">{item.label}</span>
            {item.badge && (
              <span className={`${badgeColors[item.badge.variant]} text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full`}>
                {item.badge.text}
              </span>
            )}
            {hasChildren && (
              <ChevronDown
                size={14}
                className={`shrink-0 transition-transform duration-200 opacity-50 ${open ? 'rotate-180' : ''}`}
              />
            )}
          </>
        )}
      </button>

      {/* Treeview children */}
      {hasChildren && open && !collapsed && (
        <div className="treeview-enter mt-0.5 space-y-0.5">
          {item.children!.map((child) => (
            <SidebarItem
              key={child.label}
              item={child}
              collapsed={collapsed}
              currentPath={currentPath}
              depth={depth + 1}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
}
