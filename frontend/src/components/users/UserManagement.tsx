import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Plus,
  Edit2,
  Power,
  X,
  Check,
  AlertCircle,
  Loader2,
  Mail,
  Shield,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContentHeader } from '@/components/layout/ContentHeader';
import { useApi } from '@/contexts/ApiContext';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  active: boolean;
  createdAt: string;
  clinics?: { id: string; name: string }[];
}

interface LoggedUser {
  id: string;
  email: string;
  name: string;
  role: string;
  clinicId: string;
}

interface Clinic {
  id: string;
  name: string;
  cnpj: string;
  active: boolean;
}

export function UserManagement() {
  const { apiUrl } = useApi();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [allClinics, setAllClinics] = useState<Clinic[]>([]);
  const [selectedClinicIds, setSelectedClinicIds] = useState<string[]>([]);

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [toggleModalOpen, setToggleModalOpen] = useState(false);

  // Form states
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'DENTIST',
  });
  const [submitLoading, setSubmitLoading] = useState(false);

  // Logged user info
  const [loggedUser] = useState<LoggedUser | null>(() => {
    const raw = localStorage.getItem('smiletech_user');
    if (raw) {
      try {
        return JSON.parse(raw) as LoggedUser;
      } catch (e) {
        console.error('Error parsing logged user', e);
      }
    }
    return null;
  });

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/users`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Falha ao buscar usuários');
      }

      const data = await response.json();
      setUsers(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro inesperado.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  useEffect(() => {
    async function fetchAllClinics() {
      try {
        const token = localStorage.getItem('smiletech_token');
        const response = await fetch(`${apiUrl}/clinics`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          setAllClinics(data);
        }
      } catch (err) {
        console.error('Erro ao carregar clínicas', err);
      }
    }
    fetchAllClinics();
  }, [apiUrl]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...formData, clinicIds: selectedClinicIds }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Falha ao criar usuário');
      }

      setSuccessMessage(result.message || 'Usuário criado com sucesso!');
      setCreateModalOpen(false);
      setFormData({ name: '', email: '', role: 'DENTIST' });
      fetchUsers();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao criar usuário.';
      setError(msg);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setSubmitLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/users/${selectedUser.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formData.name,
          role: formData.role,
          clinicIds: selectedClinicIds,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Falha ao atualizar usuário');
      }

      setSuccessMessage(result.message || 'Usuário atualizado com sucesso!');
      setEditModalOpen(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao editar usuário.';
      setError(msg);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleToggleActive = async () => {
    if (!selectedUser) return;
    setSubmitLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/users/${selectedUser.id}/toggle`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Falha ao alterar status do usuário');
      }

      setSuccessMessage(result.message || 'Status do usuário alterado!');
      setToggleModalOpen(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao alterar status.';
      setError(msg);
    } finally {
      setSubmitLoading(false);
    }
  };

  const openCreateModal = () => {
    setFormData({ name: '', email: '', role: 'DENTIST' });
    setSelectedClinicIds(loggedUser?.clinicId ? [loggedUser.clinicId] : []);
    setError(null);
    setCreateModalOpen(true);
  };

  const openEditModal = (user: User) => {
    setSelectedUser(user);
    setFormData({ name: user.name, email: user.email, role: user.role });
    setSelectedClinicIds(user.clinics?.map((c) => c.id) || []);
    setError(null);
    setEditModalOpen(true);
  };

  const openToggleModal = (user: User) => {
    if (loggedUser && loggedUser.id === user.id) {
      setError('Não é possível desativar sua própria conta.');
      return;
    }
    setSelectedUser(user);
    setError(null);
    setToggleModalOpen(true);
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

  const getRoleBadgeStyle = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-purple-100 text-purple-700 dark:bg-purple-100 dark:text-purple-700';
      case 'DENTIST':
        return 'bg-teal-100 text-teal-700 dark:bg-teal-100 dark:text-teal-700';
      default:
        return 'bg-sky-100 text-sky-700 dark:bg-sky-100 dark:text-sky-700';
    }
  };

  return (
    <>
      <ContentHeader
        title="Gestão de Usuários"
        breadcrumbs={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Configurações' },
          { label: 'Usuários' },
        ]}
      />

      <div className="p-6 space-y-6">
        {/* Header section with title and create button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight" style={{ color: 'var(--st-header-color)' }}>
              Usuários da Clínica
            </h2>
            <p className="text-sm opacity-50 mt-0.5">
              Gerencie as contas, cargos e acessos dos membros da clínica.
            </p>
          </div>
          <Button variant="teal" onClick={openCreateModal} className="flex items-center gap-2 self-start sm:self-center">
            <Plus size={16} />
            Novo Usuário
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

        {/* Users Table / List */}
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
              <p className="text-sm">Carregando usuários...</p>
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-12 opacity-50 space-y-2">
              <Users size={40} className="mx-auto opacity-30" />
              <p className="text-sm font-medium">Nenhum usuário cadastrado.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className="border-b text-[11px] uppercase tracking-wider font-semibold opacity-40"
                    style={{ borderColor: 'var(--st-card-border)' }}
                  >
                    <th className="py-3 px-5">Nome</th>
                    <th className="py-3 px-4">E-mail</th>
                    <th className="py-3 px-4">Papel</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {users.map((u) => (
                    <tr
                      key={u.id}
                      className="border-b last:border-b-0 hover:bg-black/[0.01] transition-colors"
                      style={{ borderColor: 'var(--st-card-border)' }}
                    >
                      <td className="py-3 px-5 font-medium" style={{ color: 'var(--st-header-color)' }}>
                        <div className="flex items-center gap-2">
                          <div
                            className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                            style={{ backgroundColor: 'var(--st-primary)' }}
                          >
                            {u.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="truncate max-w-[200px]" title={u.name}>
                            {u.name} {loggedUser && loggedUser.id === u.id && <span className="text-xs opacity-50 italic">(Você)</span>}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs opacity-60 truncate max-w-[220px]" title={u.email}>
                        {u.email}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${getRoleBadgeStyle(u.role)}`}>
                          {getRoleLabel(u.role)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {u.active ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Ativo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-amber-500 font-medium" title="Aguardando validação por e-mail">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                            Pendente
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-5 text-right space-x-1 whitespace-nowrap">
                        <button
                          onClick={() => openEditModal(u)}
                          className="inline-flex items-center justify-center p-1.5 rounded-md hover:bg-black/5 text-gray-500 hover:text-gray-800 dark:hover:bg-white/5 dark:text-gray-400 dark:hover:text-white transition-colors"
                          title="Editar dados"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => openToggleModal(u)}
                          disabled={loggedUser?.id === u.id}
                          className={`inline-flex items-center justify-center p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/5 transition-colors ${loggedUser?.id === u.id
                            ? 'opacity-30 cursor-not-allowed text-gray-300'
                            : u.active
                              ? 'text-red-500 hover:text-red-700'
                              : 'text-emerald-500 hover:text-emerald-700'
                            }`}
                          title={u.active ? 'Desativar usuário' : 'Ativar usuário'}
                        >
                          <Power size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* CREATE USER MODAL */}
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
                <Users size={18} />
                <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>Novo Usuário</h3>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-55 hover:opacity-100 transition-opacity"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="p-5 space-y-4">
              {error && (
                <div className="flex items-center gap-2 p-3 text-xs bg-red-50 border border-red-200 text-red-700 rounded-md dark:bg-red-950/20 dark:border-red-800 dark:text-red-300">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold opacity-70">Nome Completo</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Dr. Marcelo Silva"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                  style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold opacity-70">E-mail</label>
                <div className="relative">
                  <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                  <input
                    type="email"
                    required
                    placeholder="nome@clinica.com.br"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                    style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold opacity-70">Papel / Função</label>
                <div className="relative">
                  <Shield size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30 appearance-none"
                    style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)', backgroundColor: 'var(--st-card-bg)' }}
                  >
                    <option value="DENTIST">Dentista</option>
                    <option value="RECEPTIONIST">Recepcionista</option>
                    <option value="ADMIN">Administrador</option>
                  </select>
                </div>
              </div>

              {/* Checkboxes para Múltiplas Clínicas */}
              <div className="space-y-1">
                <label className="text-xs font-semibold opacity-70">Clínicas Associadas</label>
                <div className="border rounded-md p-3 max-h-40 overflow-y-auto space-y-2" style={{ borderColor: 'var(--st-card-border)', backgroundColor: 'var(--st-card-bg)' }}>
                  {allClinics.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 text-sm cursor-pointer hover:opacity-80">
                      <input
                        type="checkbox"
                        checked={selectedClinicIds.includes(c.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedClinicIds([...selectedClinicIds, c.id]);
                          } else {
                            setSelectedClinicIds(selectedClinicIds.filter((id) => id !== c.id));
                          }
                        }}
                        className="rounded border-gray-300 text-[var(--st-primary)] focus:ring-[var(--st-primary)]/30"
                      />
                      <span style={{ color: 'var(--st-header-color)' }}>
                        {c.name} {!c.active ? '(Inativa)' : ''}
                      </span>
                    </label>
                  ))}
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
                    'Criar Usuário'
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT USER MODAL */}
      {editModalOpen && selectedUser && (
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
                <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>Editar Usuário</h3>
              </div>
              <button
                onClick={() => setEditModalOpen(false)}
                className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-55 hover:opacity-100 transition-opacity"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleEditUser} className="p-5 space-y-4">
              {error && (
                <div className="flex items-center gap-2 p-3 text-xs bg-red-50 border border-red-200 text-red-700 rounded-md dark:bg-red-950/20 dark:border-red-800 dark:text-red-300">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold opacity-70">Nome Completo</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Dr. Marcelo Silva"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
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
                    value={formData.email}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent cursor-not-allowed"
                    style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold opacity-70">Papel / Função</label>
                <div className="relative">
                  <Shield size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" />
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30 appearance-none"
                    style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)', backgroundColor: 'var(--st-card-bg)' }}
                  >
                    <option value="DENTIST">Dentista</option>
                    <option value="RECEPTIONIST">Recepcionista</option>
                    <option value="ADMIN">Administrador</option>
                  </select>
                </div>
              </div>

              {/* Checkboxes para Múltiplas Clínicas */}
              <div className="space-y-1">
                <label className="text-xs font-semibold opacity-70">Clínicas Associadas</label>
                <div className="border rounded-md p-3 max-h-40 overflow-y-auto space-y-2" style={{ borderColor: 'var(--st-card-border)', backgroundColor: 'var(--st-card-bg)' }}>
                  {allClinics.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 text-sm cursor-pointer hover:opacity-80">
                      <input
                        type="checkbox"
                        checked={selectedClinicIds.includes(c.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedClinicIds([...selectedClinicIds, c.id]);
                          } else {
                            setSelectedClinicIds(selectedClinicIds.filter((id) => id !== c.id));
                          }
                        }}
                        className="rounded border-gray-300 text-[var(--st-primary)] focus:ring-[var(--st-primary)]/30"
                      />
                      <span style={{ color: 'var(--st-header-color)' }}>
                        {c.name} {!c.active ? '(Inativa)' : ''}
                      </span>
                    </label>
                  ))}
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

      {/* TOGGLE ACTIVE STATUS CONFIRMATION MODAL */}
      {toggleModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            className="w-full max-w-sm rounded-lg border shadow-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
            }}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--st-card-border)' }}>
              <div className="flex items-center gap-2 text-amber-500">
                <Power size={18} />
                <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>
                  {selectedUser.active ? 'Desativar Usuário' : 'Ativar Usuário'}
                </h3>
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
                {selectedUser.active ? (
                  <>
                    Deseja desativar o usuário <strong>{selectedUser.name}</strong>? Ele não poderá mais acessar o sistema.
                  </>
                ) : (
                  <>
                    Deseja reativar o usuário <strong>{selectedUser.name}</strong>? Ele voltará a ter acesso ao sistema.
                  </>
                )}
              </p>

              <div className="border-t pt-4 mt-6 flex justify-end gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
                <Button variant="outline" onClick={() => setToggleModalOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  variant={selectedUser.active ? 'destructive' : 'teal'}
                  onClick={handleToggleActive}
                  disabled={submitLoading}
                >
                  {submitLoading ? (
                    <span className="flex items-center gap-1">
                      <Loader2 className="animate-spin" size={14} />
                      Processando...
                    </span>
                  ) : selectedUser.active ? (
                    'Desativar'
                  ) : (
                    'Ativar'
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
