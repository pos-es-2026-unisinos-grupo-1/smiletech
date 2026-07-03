import {
  Menu,
  Bell,
  Search,
  Sun,
  Moon,
  LogOut,
  User,
  ChevronDown,
  Building,
  Loader2,
} from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useApi } from '@/contexts/ApiContext';

interface Clinic {
  id: string;
  name: string;
  cnpj: string;
  active: boolean;
  phone?: string;
  email?: string;
  address?: string;
}

interface AppHeaderProps {
  onToggleSidebar: () => void;
  onToggleMobileSidebar: () => void;
  user: Record<string, unknown>;
  onLogout: () => void;
  onOpenProfile: () => void;
}

export function AppHeader({ onToggleSidebar, onToggleMobileSidebar, user, onLogout, onOpenProfile }: AppHeaderProps) {
  const { apiUrl } = useApi();
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [switchLoading, setSwitchLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.getAttribute('data-theme') === 'dark'
        || localStorage.getItem('st-theme') === 'dark';
    }
    return false;
  });
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('st-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('st-theme', 'light');
    }
  }, [darkMode]);

  // Close user menu on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Buscar clínicas do usuário
  useEffect(() => {
    async function fetchClinics() {
      try {
        const token = localStorage.getItem('smiletech_token');
        if (!token) return;
        
        const response = await fetch(`${apiUrl}/clinics`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        
        if (response.ok) {
          const data = await response.json();
          setClinics(data);
        }
      } catch (err) {
        console.error('Erro ao buscar clínicas do usuário', err);
      }
    }
    fetchClinics();
  }, [apiUrl]);

  const handleClinicChange = async (targetClinicId: string) => {
    if (targetClinicId === (user.clinicId as string)) return;
    
    setSwitchLoading(true);
    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/auth/switch-clinic`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ clinicId: targetClinicId }),
      });
      
      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('smiletech_token', data.token);
        localStorage.setItem('smiletech_user', JSON.stringify(data.user));
        window.location.reload();
      } else {
        const errData = await response.json();
        alert(errData.message || 'Falha ao trocar de clínica.');
      }
    } catch (err) {
      console.error('Erro ao alternar clínica', err);
      alert('Erro de conexão ao trocar de clínica.');
    } finally {
      setSwitchLoading(false);
    }
  };

  return (
    <header
      className="fixed top-0 left-0 right-0 z-40 flex items-center border-b px-4"
      style={{
        height: 'var(--st-header-height)',
        backgroundColor: 'var(--st-header-bg)',
        borderColor: 'var(--st-header-border)',
      }}
    >
      {/* Left: hamburger + search */}
      <div className="flex items-center gap-2">
        {/* Desktop toggle */}
        <button
          onClick={onToggleSidebar}
          className="hidden lg:flex items-center justify-center w-9 h-9 rounded-md hover:bg-black/5 transition-colors"
          style={{ color: 'var(--st-header-color)' }}
          title="Toggle sidebar"
        >
          <Menu size={20} />
        </button>

        {/* Mobile toggle */}
        <button
          onClick={onToggleMobileSidebar}
          className="lg:hidden flex items-center justify-center w-9 h-9 rounded-md hover:bg-black/5 transition-colors"
          style={{ color: 'var(--st-header-color)' }}
          title="Open menu"
        >
          <Menu size={20} />
        </button>

        {/* Search bar */}
        <div className="hidden md:flex items-center gap-2 ml-2">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" style={{ color: 'var(--st-header-color)' }} />
            <input
              type="text"
              placeholder="Buscar..."
              className="pl-9 pr-4 py-1.5 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30 w-56"
              style={{
                borderColor: 'var(--st-header-border)',
                color: 'var(--st-header-color)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Clinic Selector */}
      {clinics.length > 1 && (
        <div className="flex items-center gap-2 ml-4">
          <Building size={15} className="opacity-55 shrink-0" style={{ color: 'var(--st-header-color)' }} />
          <select
            value={(user.clinicId as string) || ''}
            onChange={(e) => handleClinicChange(e.target.value)}
            disabled={switchLoading}
            className="px-2 py-1 py-1.5 text-xs rounded-md border bg-transparent focus:outline-none focus:ring-1 focus:ring-[var(--st-primary)] max-w-[180px] md:max-w-[240px] truncate cursor-pointer font-medium"
            style={{
              borderColor: 'var(--st-header-border)',
              color: 'var(--st-header-color)',
              backgroundColor: 'var(--st-card-bg)',
            }}
          >
            {clinics.map((c) => (
              <option key={c.id} value={c.id} style={{ backgroundColor: 'var(--st-card-bg)', color: 'var(--st-header-color)' }}>
                {c.name} {!c.active ? ' (Inativa)' : ''}
              </option>
            ))}
          </select>
          {switchLoading && <Loader2 className="animate-spin opacity-60" size={14} />}
        </div>
      )}

      {/* Right: dark mode, notifications, user */}
      <div className="flex items-center gap-1 ml-auto">
        {/* Dark mode toggle */}
        <button
          onClick={() => setDarkMode((prev) => !prev)}
          className="flex items-center justify-center w-9 h-9 rounded-md hover:bg-black/5 transition-colors"
          style={{ color: 'var(--st-header-color)' }}
          title={darkMode ? 'Modo claro' : 'Modo escuro'}
        >
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Notifications */}
        <button
          className="relative flex items-center justify-center w-9 h-9 rounded-md hover:bg-black/5 transition-colors"
          style={{ color: 'var(--st-header-color)' }}
          title="Notificações"
        >
          <Bell size={18} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500" />
        </button>

        {/* Separator */}
        <div className="w-px h-6 mx-1" style={{ backgroundColor: 'var(--st-header-border)' }} />

        {/* User dropdown */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setUserMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-black/5 transition-colors text-sm"
            style={{ color: 'var(--st-header-color)' }}
          >
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
              style={{ backgroundColor: 'var(--st-primary)' }}
            >
              {((user.name as string) || 'U').charAt(0).toUpperCase()}
            </div>
            <span className="hidden sm:inline font-medium max-w-[120px] truncate">
              {user.name as string}
            </span>
            <ChevronDown size={14} className={`transition-transform hidden sm:block ${userMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {userMenuOpen && (
            <div
              className="absolute right-0 top-full mt-1 w-48 rounded-md border shadow-lg py-1 z-50"
              style={{
                backgroundColor: 'var(--st-card-bg)',
                borderColor: 'var(--st-card-border)',
                boxShadow: 'var(--st-card-shadow)',
              }}
            >
              <div className="px-3 py-2 border-b" style={{ borderColor: 'var(--st-card-border)' }}>
                <p className="text-sm font-medium" style={{ color: 'var(--st-header-color)' }}>
                  {user.name as string}
                </p>
                <p className="text-xs opacity-50">{user.email as string}</p>
              </div>
              <button
                onClick={() => { setUserMenuOpen(false); onOpenProfile(); }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-black/5 flex items-center gap-2 transition-colors"
                style={{ color: 'var(--st-header-color)' }}
              >
                <User size={14} /> Perfil
              </button>
              <div className="border-t" style={{ borderColor: 'var(--st-card-border)' }} />
              <button
                onClick={() => { setUserMenuOpen(false); onLogout(); }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-red-50 text-red-600 flex items-center gap-2 transition-colors"
              >
                <LogOut size={14} /> Sair
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
