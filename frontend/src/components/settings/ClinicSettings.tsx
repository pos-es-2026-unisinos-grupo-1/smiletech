import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from '@tanstack/react-router';
import {
  X,
  Check,
  AlertCircle,
  Loader2,
  Building,
  Phone,
  Mail,
  MapPin,
  FileText,
  AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContentHeader } from '@/components/layout/ContentHeader';
import { useApi } from '@/contexts/ApiContext';

interface Clinic {
  id: string;
  name: string;
  cnpj: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  active: boolean;
}

export function ClinicSettings() {
  const { apiUrl } = useApi();
  const navigate = useNavigate();

  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  // Deactivate modal state
  const [deactivateModalOpen, setDeactivateModalOpen] = useState(false);
  const [deactivateConfirmText, setDeactivateConfirmText] = useState('');
  const [deactivateLoading, setDeactivateLoading] = useState(false);

  const fetchClinicDetails = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/clinics/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Falha ao obter os dados da clínica.');
      }

      const data = await response.json();
      setClinic(data);
      setName(data.name || '');
      setPhone(data.phone || '');
      setEmail(data.email || '');
      setAddress(data.address || '');
      setLatitude(data.latitude !== null && data.latitude !== undefined ? String(data.latitude) : '');
      setLongitude(data.longitude !== null && data.longitude !== undefined ? String(data.longitude) : '');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro inesperado.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchClinicDetails();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchClinicDetails]);

  const handleUpdateClinic = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/clinics/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          phone,
          email,
          address,
          latitude: latitude.trim() !== '' ? parseFloat(latitude) : null,
          longitude: longitude.trim() !== '' ? parseFloat(longitude) : null,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Falha ao atualizar dados da clínica.');
      }

      setSuccessMessage('Dados da clínica atualizados com sucesso!');
      setClinic(result.clinic);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar alterações.';
      setError(msg);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDeactivateClinic = async () => {
    if (deactivateConfirmText !== 'DESATIVAR') {
      setError('Por favor, digite "DESATIVAR" para confirmar.');
      return;
    }

    setDeactivateLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/clinics/me/deactivate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Falha ao desativar clínica.');
      }

      // Logout imediato do usuário
      localStorage.removeItem('smiletech_token');
      localStorage.removeItem('smiletech_user');
      navigate({ to: '/login' });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao desativar clínica.';
      setError(msg);
      setDeactivateModalOpen(false);
    } finally {
      setDeactivateLoading(false);
    }
  };

  const handleActivateClinic = async () => {
    setSubmitLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/clinics/me/activate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Falha ao reativar clínica.');
      }

      setSuccessMessage('Clínica reativada com sucesso! O acesso aos recursos foi restabelecido.');
      setClinic(result.clinic);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao reativar clínica.';
      setError(msg);
    } finally {
      setSubmitLoading(false);
    }
  };

  // Formata o CNPJ para exibição
  const formatCnpj = (value: string) => {
    const clean = value.replace(/\D/g, '');
    if (clean.length !== 14) return value;
    return clean.replace(
      /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
      '$1.$2.$3/$4-$5',
    );
  };

  return (
    <>
      <ContentHeader
        title="Configurações da Clínica"
        breadcrumbs={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Configurações' },
          { label: 'Geral' },
        ]}
      />

      <div className="p-6 max-w-4xl space-y-6">
        <div>
          <h2 className="text-xl font-semibold tracking-tight" style={{ color: 'var(--st-header-color)' }}>
            Dados Cadastrais da Clínica
          </h2>
          <p className="text-sm opacity-50 mt-0.5">
            Gerencie as informações da sua unidade de atendimento.
          </p>
        </div>

        {clinic && !clinic.active && (
          <div className="flex items-start gap-3 p-4 rounded-md bg-amber-50 border border-amber-200 text-amber-800 dark:bg-amber-950/20 dark:border-amber-900/40 dark:text-amber-300 text-sm">
            <AlertTriangle size={18} className="shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1">
              <p className="font-bold">Esta clínica está inativa!</p>
              <p className="text-xs leading-relaxed opacity-90">
                Todos os acessos a dados operacionais (como pacientes, usuários e agendamentos) estão temporariamente bloqueados para os demais colaboradores. 
                Somente os administradores da clínica podem acessar esta tela de configurações gerais para reativação.
              </p>
            </div>
          </div>
        )}

        {/* Global Feedback Messages */}
        {successMessage && (
          <div className="flex items-center gap-3 p-4 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-800 dark:text-emerald-300 text-sm">
            <Check size={18} className="shrink-0" />
            <div className="flex-1">{successMessage}</div>
            <button onClick={() => setSuccessMessage(null)} className="opacity-60 hover:opacity-100">
              <X size={16} />
            </button>
          </div>
        )}

        {error && !deactivateModalOpen && (
          <div className="flex items-center gap-3 p-4 rounded-md bg-red-50 border border-red-200 text-red-800 dark:bg-red-950/20 dark:border-red-800 dark:text-red-300 text-sm">
            <AlertCircle size={18} className="shrink-0" />
            <div className="flex-1">{error}</div>
            <button onClick={() => setError(null)} className="opacity-60 hover:opacity-100">
              <X size={16} />
            </button>
          </div>
        )}

        {loading ? (
          <div
            className="rounded-lg border p-12 flex flex-col items-center justify-center gap-2 opacity-50"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
            }}
          >
            <Loader2 className="animate-spin" size={24} />
            <p className="text-sm">Carregando dados da clínica...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Form Card */}
            <div
              className="rounded-lg border overflow-hidden p-6"
              style={{
                backgroundColor: 'var(--st-card-bg)',
                borderColor: 'var(--st-card-border)',
                boxShadow: 'var(--st-card-shadow)',
              }}
            >
              <form onSubmit={handleUpdateClinic} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Name */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold opacity-70">Razão Social / Nome Fantasia</label>
                    <div className="relative">
                      <Building size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                      <input
                        type="text"
                        required
                        placeholder="Ex: Clínica Odontológica SmileTech"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                        style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                      />
                    </div>
                  </div>

                  {/* CNPJ (Read-only) */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold opacity-70">
                      CNPJ <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">(Não editável)</span>
                    </label>
                    <div className="relative opacity-65">
                      <FileText size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                      <input
                        type="text"
                        disabled
                        value={clinic ? formatCnpj(clinic.cnpj) : ''}
                        className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent cursor-not-allowed font-mono text-xs"
                        style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                      />
                    </div>
                    <p className="text-[10px] opacity-40 leading-normal mt-0.5">
                      Para mudar o CNPJ, é necessário desativar esta loja/clínica e criar uma nova unidade.
                    </p>
                  </div>

                  {/* Phone */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold opacity-70">Telefone / WhatsApp</label>
                    <div className="relative">
                      <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                      <input
                        type="text"
                        placeholder="Ex: (51) 99999-9999"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                        style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold opacity-70">E-mail de Contato</label>
                    <div className="relative">
                      <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                      <input
                        type="email"
                        placeholder="contato@clinica.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                        style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Address */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold opacity-70">Endereço Completo</label>
                  <div className="relative">
                    <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                    <input
                      type="text"
                      placeholder="Ex: Av. Unisinos, 950 - Cristo Rei, São Leopoldo - RS"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                      style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                    />
                  </div>
                </div>

                {/* Coordinates (Latitude & Longitude) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Latitude */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold opacity-70">Latitude (Check-in por Aproximação)</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="Ex: -29.7949"
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                      style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                    />
                  </div>

                  {/* Longitude */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold opacity-70">Longitude (Check-in por Aproximação)</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="Ex: -51.1472"
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                      style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t" style={{ borderColor: 'var(--st-card-border)' }}>
                  <Button type="submit" variant="teal" disabled={submitLoading}>
                    {submitLoading ? (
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

            {/* Danger Zone Card */}
            <div
              className="rounded-lg border border-red-200 dark:border-red-950/40 p-6 space-y-4"
              style={{
                backgroundColor: 'var(--st-card-bg)',
                boxShadow: 'var(--st-card-shadow)',
              }}
            >
              <div>
                <h3 className="text-sm font-bold text-red-600 dark:text-red-400 uppercase tracking-wider flex items-center gap-2">
                  <AlertTriangle size={16} />
                  Zona de Perigo
                </h3>
                <p className="text-sm opacity-60 mt-1">
                  Ações irreversíveis que afetam o funcionamento de toda a clínica e de seus colaboradores.
                </p>
              </div>

              {clinic && !clinic.active ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-md bg-emerald-50/50 dark:bg-emerald-950/10 border border-emerald-100 dark:border-emerald-950/30">
                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold" style={{ color: 'var(--st-header-color)' }}>
                      Reativar esta Clínica
                    </h4>
                    <p className="text-xs opacity-50 max-w-xl">
                      Restabelece imediatamente o acesso de todos os colaboradores, médicos e recepcionistas a esta unidade. Agendamentos e faturamento serão desbloqueados.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="teal"
                    onClick={handleActivateClinic}
                    disabled={submitLoading}
                    className="shrink-0"
                  >
                    Reativar Clínica
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-md bg-red-50/50 dark:bg-red-950/10 border border-red-100 dark:border-red-950/30">
                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold" style={{ color: 'var(--st-header-color)' }}>
                      Desativar esta Clínica
                    </h4>
                    <p className="text-xs opacity-50 max-w-xl">
                      Bloqueia permanentemente o acesso de todos os colaboradores, médicos e recepcionistas vinculados a esta unidade. O faturamento e agendamentos serão congelados.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => setDeactivateModalOpen(true)}
                    className="shrink-0"
                  >
                    Desativar Clínica
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* DEACTIVATE CLINIC MODAL */}
      {deactivateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            className="w-full max-w-md rounded-lg border border-red-200 dark:border-red-950/50 shadow-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            style={{
              backgroundColor: 'var(--st-card-bg)',
            }}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-red-100 dark:border-red-950/40">
              <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                <AlertTriangle size={18} />
                <h3 className="font-semibold">Confirmar Desativação</h3>
              </div>
              <button
                onClick={() => setDeactivateModalOpen(false)}
                className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-55 hover:opacity-100 transition-opacity"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-sm opacity-80 leading-relaxed">
                Você está prestes a desativar a clínica <strong>{clinic?.name}</strong>.
              </p>
              
              <div className="p-3 rounded-md bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                <p className="font-bold flex items-center gap-1">
                  <AlertTriangle size={14} className="shrink-0" />
                  ATENÇÃO: Ação Irreversível!
                </p>
                <p>• Todos os usuários ativos desta clínica perderão o acesso ao sistema instantaneamente.</p>
                <p>• Não será possível realizar novos logins para esta clínica.</p>
                <p>• A ficha e os prontuários dos pacientes permanecerão salvos na base de dados para conformidade.</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold opacity-70">
                  Para confirmar, digite <span className="font-mono font-bold text-red-600 dark:text-red-400">DESATIVAR</span> no campo abaixo:
                </label>
                <input
                  type="text"
                  required
                  placeholder="DESATIVAR"
                  value={deactivateConfirmText}
                  onChange={(e) => setDeactivateConfirmText(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-red-500/30 font-bold tracking-widest text-center"
                  style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                />
              </div>

              <div className="border-t pt-4 mt-6 flex justify-end gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
                <Button variant="outline" onClick={() => setDeactivateModalOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDeactivateClinic}
                  disabled={deactivateLoading || deactivateConfirmText !== 'DESATIVAR'}
                >
                  {deactivateLoading ? (
                    <span className="flex items-center gap-1">
                      <Loader2 className="animate-spin" size={14} />
                      Desativando...
                    </span>
                  ) : (
                    'Confirmar Desativação'
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
