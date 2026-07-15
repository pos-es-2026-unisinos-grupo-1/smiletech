import { useState, useEffect, useCallback } from 'react';
import {
  Building,
  Plus,
  Edit2,
  Power,
  X,
  Check,
  AlertCircle,
  Loader2,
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
  latitude: number | null;
  longitude: number | null;
  active: boolean;
  createdAt: string;
}

export function ClinicsManagement() {
  const { apiUrl } = useApi();
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [toggleModalOpen, setToggleModalOpen] = useState(false);

  // Form states
  const [selectedClinic, setSelectedClinic] = useState<Clinic | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    cnpj: '',
    phone: '',
    email: '',
    address: '',
    latitude: '',
    longitude: '',
  });
  const [submitLoading, setSubmitLoading] = useState(false);
  const [deactivateConfirmText, setDeactivateConfirmText] = useState('');

  const fetchClinics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/clinics`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Falha ao buscar clínicas');
      }

      const data = await response.json();
      setClinics(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro inesperado.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchClinics();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchClinics]);

  const handleCreateClinic = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/clinics`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          latitude: formData.latitude.trim() !== '' ? parseFloat(formData.latitude) : null,
          longitude: formData.longitude.trim() !== '' ? parseFloat(formData.longitude) : null,
        }),
      });
 
      const result = await response.json();
 
      if (!response.ok) {
        throw new Error(result.message || 'Falha ao criar clínica');
      }
 
      setSuccessMessage('Clínica criada com sucesso!');
      setCreateModalOpen(false);
      setFormData({ name: '', cnpj: '', phone: '', email: '', address: '', latitude: '', longitude: '' });
      fetchClinics();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao criar clínica.';
      setError(msg);
    } finally {
      setSubmitLoading(false);
    }
  };
 
  const handleEditClinic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClinic) return;
    setSubmitLoading(true);
    setError(null);
    setSuccessMessage(null);
 
    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/clinics/${selectedClinic.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formData.name,
          phone: formData.phone,
          email: formData.email,
          address: formData.address,
          latitude: formData.latitude.trim() !== '' ? parseFloat(formData.latitude) : null,
          longitude: formData.longitude.trim() !== '' ? parseFloat(formData.longitude) : null,
        }),
      });
 
      const result = await response.json();
 
      if (!response.ok) {
        throw new Error(result.message || 'Falha ao atualizar clínica');
      }
 
      setSuccessMessage('Clínica atualizada com sucesso!');
      setEditModalOpen(false);
      setSelectedClinic(null);
      fetchClinics();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao editar clínica.';
      setError(msg);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleToggleActive = async () => {
    if (!selectedClinic) return;
    
    if (selectedClinic.active && deactivateConfirmText !== 'DESATIVAR') {
      setError('Por favor, digite "DESATIVAR" para confirmar a desativação.');
      return;
    }

    setSubmitLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const token = localStorage.getItem('smiletech_token');
      const action = selectedClinic.active ? 'deactivate' : 'activate';
      const response = await fetch(`${apiUrl}/clinics/${selectedClinic.id}/${action}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Falha ao alterar status da clínica');
      }

      setSuccessMessage(result.message || 'Status da clínica alterado com sucesso!');
      setToggleModalOpen(false);
      setSelectedClinic(null);
      setDeactivateConfirmText('');
      
      // Se a clínica alterada for a clínica ativa atual e foi desativada, recarrega a página para atualizar o contexto
      const loggedUserRaw = localStorage.getItem('smiletech_user');
      if (loggedUserRaw) {
        const loggedUser = JSON.parse(loggedUserRaw);
        if (loggedUser.clinicId === selectedClinic.id && selectedClinic.active) {
          // Desativou a própria clínica ativa -> Precisamos forçar o logout ou switch
          // Como o endpoint /switch-clinic exige uma clínica ativa, e o usuário pode ter outras ativas,
          // o mais seguro ao desativar a própria clínica principal é fazer logout, ou se ele for admin, 
          // tentar forçar o switch para outra clínica ativa. Vamos apenas recarregar para ver o comportamento do login.
          localStorage.removeItem('smiletech_token');
          localStorage.removeItem('smiletech_user');
          window.location.href = '/login';
          return;
        }
      }

      fetchClinics();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao alterar status.';
      setError(msg);
    } finally {
      setSubmitLoading(false);
    }
  };

  const openCreateModal = () => {
    setFormData({ name: '', cnpj: '', phone: '', email: '', address: '', latitude: '', longitude: '' });
    setError(null);
    setCreateModalOpen(true);
  };

  const openEditModal = (clinic: Clinic) => {
    setSelectedClinic(clinic);
    setFormData({
      name: clinic.name,
      cnpj: clinic.cnpj,
      phone: clinic.phone || '',
      email: clinic.email || '',
      address: clinic.address || '',
      latitude: clinic.latitude !== null && clinic.latitude !== undefined ? String(clinic.latitude) : '',
      longitude: clinic.longitude !== null && clinic.longitude !== undefined ? String(clinic.longitude) : '',
    });
    setError(null);
    setEditModalOpen(true);
  };

  const openToggleModal = (clinic: Clinic) => {
    setSelectedClinic(clinic);
    setError(null);
    setDeactivateConfirmText('');
    setToggleModalOpen(true);
  };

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
        title="Gestão de Clínicas"
        breadcrumbs={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Configurações' },
          { label: 'Clínicas' },
        ]}
      />

      <div className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight" style={{ color: 'var(--st-header-color)' }}>
              Lista de Clínicas
            </h2>
            <p className="text-sm opacity-50 mt-0.5">
              Cadastre e gerencie as unidades de clínicas do sistema SmileTech.
            </p>
          </div>
          <Button variant="teal" onClick={openCreateModal} className="flex items-center gap-2 self-start sm:self-center">
            <Plus size={16} />
            Nova Clínica
          </Button>
        </div>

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

        {error && !createModalOpen && !editModalOpen && !toggleModalOpen && (
          <div className="flex items-center gap-3 p-4 rounded-md bg-red-50 border border-red-200 text-red-800 dark:bg-red-950/20 dark:border-red-800 dark:text-red-300 text-sm">
            <AlertCircle size={18} className="shrink-0" />
            <div className="flex-1">{error}</div>
            <button onClick={() => setError(null)} className="opacity-60 hover:opacity-100">
              <X size={16} />
            </button>
          </div>
        )}

        {/* Clinics Table */}
        <div
          className="rounded-lg border overflow-hidden"
          style={{
            backgroundColor: 'var(--st-card-bg)',
            borderColor: 'var(--st-card-border)',
            boxShadow: 'var(--st-card-shadow)',
          }}
        >
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2 opacity-50">
              <Loader2 className="animate-spin" size={24} />
              <p className="text-sm">Carregando clínicas...</p>
            </div>
          ) : clinics.length === 0 ? (
            <div className="text-center py-12 opacity-50 space-y-2">
              <Building size={40} className="mx-auto opacity-30" />
              <p className="text-sm font-medium">Nenhuma clínica cadastrada.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className="border-b text-[11px] uppercase tracking-wider font-semibold opacity-40"
                    style={{ borderColor: 'var(--st-card-border)' }}
                  >
                    <th className="py-3 px-5">Razão Social / Nome</th>
                    <th className="py-3 px-4">CNPJ</th>
                    <th className="py-3 px-4">Contatos</th>
                    <th className="py-3 px-4">Endereço</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {clinics.map((c) => (
                    <tr
                      key={c.id}
                      className="border-b last:border-b-0 hover:bg-black/[0.01] transition-colors"
                      style={{ borderColor: 'var(--st-card-border)' }}
                    >
                      <td className="py-3 px-5 font-semibold" style={{ color: 'var(--st-header-color)' }}>
                        {c.name}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs opacity-75">
                        {formatCnpj(c.cnpj)}
                      </td>
                      <td className="py-3 px-4 space-y-0.5">
                        {c.phone && (
                          <div className="flex items-center gap-1.5 text-xs opacity-75">
                            <Phone size={12} className="shrink-0" />
                            <span>{c.phone}</span>
                          </div>
                        )}
                        {c.email && (
                          <div className="flex items-center gap-1.5 text-xs opacity-75">
                            <Mail size={12} className="shrink-0" />
                            <span>{c.email}</span>
                          </div>
                        )}
                        {!c.phone && !c.email && <span className="text-xs opacity-40">-</span>}
                      </td>
                      <td className="py-3 px-4 text-xs max-w-[200px] truncate opacity-75" title={c.address || ''}>
                        {c.address || '-'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold tracking-wide ${
                            c.active
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950/20 dark:text-amber-300'
                          }`}
                        >
                          {c.active ? 'ATIVA' : 'INATIVA'}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEditModal(c)}
                            className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-70 hover:opacity-100 transition-colors"
                            title="Editar dados cadastrais"
                          >
                            <Edit2 size={14} style={{ color: 'var(--st-header-color)' }} />
                          </button>
                          <button
                            onClick={() => openToggleModal(c)}
                            className={`p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/5 transition-colors ${
                              c.active
                                ? 'text-amber-600 hover:text-amber-700'
                                : 'text-emerald-600 hover:text-emerald-700'
                            }`}
                            title={c.active ? 'Desativar clínica' : 'Ativar clínica'}
                          >
                            <Power size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* CREATE CLINIC MODAL */}
      {createModalOpen && (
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
                <Building size={18} />
                <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>Nova Clínica</h3>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-55 hover:opacity-100 transition-opacity"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateClinic} className="p-5 space-y-4">
              {error && (
                <div className="flex items-center gap-2 p-3 text-xs bg-red-50 border border-red-200 text-red-700 rounded-md dark:bg-red-950/20 dark:border-red-800 dark:text-red-300">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold opacity-70">Razão Social / Nome Fantasia</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: OdontoSmile Central"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                  style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold opacity-70">CNPJ</label>
                <div className="relative">
                  <FileText size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                  <input
                    type="text"
                    required
                    placeholder="Ex: 12.345.678/0001-99"
                    value={formData.cnpj}
                    onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30 font-mono text-xs"
                    style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold opacity-70">Telefone</label>
                  <div className="relative">
                    <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                    <input
                      type="text"
                      placeholder="Ex: (51) 98888-8888"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                      style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold opacity-70">E-mail</label>
                  <div className="relative">
                    <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                    <input
                      type="email"
                      placeholder="central@odonto.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                      style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold opacity-70">Endereço Completo</label>
                <div className="relative">
                  <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                  <input
                    type="text"
                    placeholder="Ex: Rua A, 123 - Centro, São Leopoldo - RS"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                    style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                  />
                </div>
              </div>

              {/* Coordinates */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold opacity-70">Latitude (Check-in)</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="Ex: -29.7949"
                    value={formData.latitude}
                    onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                    style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold opacity-70">Longitude (Check-in)</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="Ex: -51.1472"
                    value={formData.longitude}
                    onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                    style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                  />
                </div>
              </div>

              <div className="border-t pt-4 mt-6 flex justify-end gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
                <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" variant="teal" disabled={submitLoading}>
                  {submitLoading ? (
                    <span className="flex items-center gap-1">
                      <Loader2 className="animate-spin" size={14} />
                      Salvando...
                    </span>
                  ) : (
                    'Criar Clínica'
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT CLINIC MODAL */}
      {editModalOpen && selectedClinic && (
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
                <Edit2 size={16} />
                <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>Editar Clínica</h3>
              </div>
              <button
                onClick={() => setEditModalOpen(false)}
                className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-55 hover:opacity-100 transition-opacity"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleEditClinic} className="p-5 space-y-4">
              {error && (
                <div className="flex items-center gap-2 p-3 text-xs bg-red-50 border border-red-200 text-red-700 rounded-md dark:bg-red-950/20 dark:border-red-800 dark:text-red-300">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold opacity-70">Razão Social / Nome Fantasia</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: OdontoSmile Central"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                  style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold opacity-70">
                  CNPJ <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">(Não editável)</span>
                </label>
                <div className="relative opacity-60">
                  <FileText size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                  <input
                    type="text"
                    disabled
                    value={formatCnpj(formData.cnpj)}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent cursor-not-allowed font-mono text-xs"
                    style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold opacity-70">Telefone</label>
                  <div className="relative">
                    <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                    <input
                      type="text"
                      placeholder="Ex: (51) 98888-8888"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                      style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold opacity-70">E-mail</label>
                  <div className="relative">
                    <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                    <input
                      type="email"
                      placeholder="central@odonto.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                      style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold opacity-70">Endereço Completo</label>
                <div className="relative">
                  <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                  <input
                    type="text"
                    placeholder="Ex: Rua A, 123 - Centro, São Leopoldo - RS"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                    style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                  />
                </div>
              </div>

              {/* Coordinates */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold opacity-70">Latitude (Check-in)</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="Ex: -29.7949"
                    value={formData.latitude}
                    onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                    style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold opacity-70">Longitude (Check-in)</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="Ex: -51.1472"
                    value={formData.longitude}
                    onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                    style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                  />
                </div>
              </div>

              <div className="border-t pt-4 mt-6 flex justify-end gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
                <Button type="button" variant="outline" onClick={() => setEditModalOpen(false)}>
                  Cancelar
                </Button>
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
        </div>
      )}

      {/* TOGGLE ACTIVE STATUS MODAL */}
      {toggleModalOpen && selectedClinic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            className="w-full max-w-md rounded-lg border shadow-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
            }}
          >
            <div className={`flex items-center justify-between px-5 py-4 border-b ${selectedClinic.active ? 'border-red-100 dark:border-red-950/40' : 'border-emerald-100 dark:border-emerald-950/40'}`}>
              <div className={`flex items-center gap-2 ${selectedClinic.active ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                <AlertTriangle size={18} />
                <h3 className="font-semibold">{selectedClinic.active ? 'Confirmar Desativação' : 'Confirmar Ativação'}</h3>
              </div>
              <button
                onClick={() => setToggleModalOpen(false)}
                className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-55 hover:opacity-100 transition-opacity"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {error && (
                <div className="flex items-center gap-2 p-3 text-xs bg-red-50 border border-red-200 text-red-700 rounded-md dark:bg-red-950/20 dark:border-red-800 dark:text-red-300">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <p className="text-sm opacity-80 leading-relaxed">
                Você deseja {selectedClinic.active ? 'desativar' : 'ativar'} a clínica <strong>{selectedClinic.name}</strong>?
              </p>

              {selectedClinic.active ? (
                <div className="p-3 rounded-md bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                  <p className="font-bold flex items-center gap-1 text-red-600 dark:text-red-400">
                    <AlertTriangle size={14} className="shrink-0" />
                    ATENÇÃO: Acesso Bloqueado!
                  </p>
                  <p>• Todos os usuários associados a esta clínica perderão o acesso ao sistema instantaneamente.</p>
                  <p>• Caso seja a sua clínica ativa atual, você será desconectado.</p>
                  <p>• Pelo menos uma clínica ativa deve permanecer no sistema.</p>
                </div>
              ) : (
                <div className="p-3 rounded-md bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 text-xs text-emerald-800 dark:text-emerald-300 space-y-1">
                  <p className="font-bold flex items-center gap-1">
                    <Check size={14} className="shrink-0" />
                    Liberação de Acesso
                  </p>
                  <p>• Todos os colaboradores desta clínica voltarão a acessar o sistema normalmente.</p>
                </div>
              )}

              {selectedClinic.active && (
                <div className="space-y-1.5 pt-2">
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
              )}

              <div className="border-t pt-4 mt-6 flex justify-end gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
                <Button variant="outline" onClick={() => setToggleModalOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  variant={selectedClinic.active ? 'destructive' : 'teal'}
                  onClick={handleToggleActive}
                  disabled={submitLoading || (selectedClinic.active && deactivateConfirmText !== 'DESATIVAR')}
                >
                  {submitLoading ? (
                    <span className="flex items-center gap-1">
                      <Loader2 className="animate-spin" size={14} />
                      Processando...
                    </span>
                  ) : selectedClinic.active ? (
                    'Confirmar Desativação'
                  ) : (
                    'Confirmar Ativação'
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
