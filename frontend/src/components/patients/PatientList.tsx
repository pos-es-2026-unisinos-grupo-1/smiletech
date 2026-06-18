import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import {
  Users,
  Plus,
  Search,
  Eye,
  Edit2,
  Trash2,
  AlertCircle,
  Check,
  Loader2,
  X,
  Phone,
  Calendar,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContentHeader } from '@/components/layout/ContentHeader';
import { useApi } from '@/contexts/ApiContext';
import { PatientForm } from './PatientForm';

interface Patient {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  cpf: string | null;
  birthDate: string | null;
  active: boolean;
  createdAt: string;
}

export function PatientList() {
  const { apiUrl } = useApi();
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { create?: string };

  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Auto-open create modal if create=true is in URL search params
  useEffect(() => {
    if (search.create === 'true') {
      const timer = setTimeout(() => {
        setCreateModalOpen(true);
        // Clean query params
        navigate({ to: '/patients', replace: true });
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [search.create, navigate]);

  const fetchPatients = useCallback(async (search = '') => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('smiletech_token');
      const queryParam = search ? `?search=${encodeURIComponent(search)}` : '';
      const response = await fetch(`${apiUrl}/patients${queryParam}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Falha ao buscar pacientes');
      }

      const data = await response.json();
      setPatients(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro inesperado.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  // Debounced search effect
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchPatients(searchTerm);
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, fetchPatients]);

  const handleDeletePatient = async () => {
    if (!selectedPatient) return;
    setDeleteLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/patients/${selectedPatient.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Falha ao desativar paciente');
      }

      setSuccessMessage(result.message || 'Paciente desativado com sucesso!');
      setDeleteModalOpen(false);
      setSelectedPatient(null);
      fetchPatients(searchTerm);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao desativar.';
      setError(msg);
    } finally {
      setDeleteLoading(false);
    }
  };

  const openDeleteModal = (patient: Patient) => {
    setSelectedPatient(patient);
    setError(null);
    setDeleteModalOpen(true);
  };

  const formatCpf = (cpf: string | null) => {
    if (!cpf) return '-';
    const clean = cpf.replace(/[^\d]/g, '');
    if (clean.length !== 11) return cpf;
    return `${clean.substring(0, 3)}.${clean.substring(3, 6)}.${clean.substring(6, 9)}-${clean.substring(9)}`;
  };

  const formatPhone = (phone: string | null) => {
    if (!phone) return '-';
    const clean = phone.replace(/[^\d]/g, '');
    if (clean.length === 11) {
      return `(${clean.substring(0, 2)}) ${clean.substring(2, 7)}-${clean.substring(7)}`;
    } else if (clean.length === 10) {
      return `(${clean.substring(0, 2)}) ${clean.substring(2, 6)}-${clean.substring(6)}`;
    }
    return phone;
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    try {
      const date = new Date(dateStr);
      // Ajuste de fuso horário local
      return new Date(date.getTime() + date.getTimezoneOffset() * 60000).toLocaleDateString('pt-BR');
    } catch {
      return dateStr;
    }
  };

  return (
    <>
      <ContentHeader
        title="Gestão de Pacientes"
        breadcrumbs={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Pacientes' },
        ]}
      />

      <div className="p-6 space-y-6">
        {/* Header section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight" style={{ color: 'var(--st-header-color)' }}>
              Pacientes Cadastrados
            </h2>
            <p className="text-sm opacity-50 mt-0.5">
              Consulte prontuários, envie anamneses e exames de pacientes.
            </p>
          </div>
          <Button variant="teal" onClick={() => setCreateModalOpen(true)} className="flex items-center gap-2 self-start sm:self-center">
            <Plus size={16} />
            Novo Paciente
          </Button>
        </div>

        {/* Search Bar */}
        <div
          className="p-4 rounded-lg border flex items-center gap-3"
          style={{
            backgroundColor: 'var(--st-card-bg)',
            borderColor: 'var(--st-card-border)',
            boxShadow: 'var(--st-card-shadow)',
          }}
        >
          <Search size={18} className="opacity-45 shrink-0" />
          <input
            type="text"
            placeholder="Buscar por nome, CPF, e-mail ou telefone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 bg-transparent text-sm focus:outline-none focus:ring-0"
            style={{ color: 'var(--st-header-color)' }}
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm('')} className="p-1 hover:bg-black/5 rounded">
              <X size={14} className="opacity-50" />
            </button>
          )}
        </div>

        {/* Feedback Messages */}
        {successMessage && (
          <div className="flex items-center gap-3 p-4 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-800 dark:text-emerald-300 text-sm">
            <Check size={18} className="shrink-0" />
            <div className="flex-1">{successMessage}</div>
            <button onClick={() => setSuccessMessage(null)} className="opacity-60 hover:opacity-100">
              <X size={16} />
            </button>
          </div>
        )}

        {error && !deleteModalOpen && (
          <div className="flex items-center gap-3 p-4 rounded-md bg-red-50 border border-red-200 text-red-800 dark:bg-red-950/20 dark:border-red-800 dark:text-red-300 text-sm">
            <AlertCircle size={18} className="shrink-0" />
            <div className="flex-1">{error}</div>
            <button onClick={() => setError(null)} className="opacity-60 hover:opacity-100">
              <X size={16} />
            </button>
          </div>
        )}

        {/* Patients Table */}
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
              <p className="text-sm">Carregando pacientes...</p>
            </div>
          ) : patients.length === 0 ? (
            <div className="text-center py-12 opacity-50 space-y-2">
              <Users size={40} className="mx-auto opacity-30" />
              <p className="text-sm font-medium">Nenhum paciente encontrado.</p>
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
                    <th className="py-3 px-4">CPF</th>
                    <th className="py-3 px-4">Telefone</th>
                    <th className="py-3 px-4">Nascimento</th>
                    <th className="py-3 px-5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {patients.map((p) => (
                    <tr
                      key={p.id}
                      className="border-b last:border-b-0 hover:bg-black/[0.01] transition-colors"
                      style={{ borderColor: 'var(--st-card-border)' }}
                    >
                      <td className="py-3 px-5 font-medium" style={{ color: 'var(--st-header-color)' }}>
                        <div className="flex items-center gap-2">
                          <div
                            className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                            style={{ backgroundColor: 'var(--st-primary)' }}
                          >
                            {p.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="truncate max-w-[200px]">
                            <span className="block truncate" title={p.name}>{p.name}</span>
                            <span className="block text-[11px] opacity-40 font-mono truncate">{p.email || 'Sem e-mail'}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs opacity-60">
                        {formatCpf(p.cpf)}
                      </td>
                      <td className="py-3 px-4 opacity-70">
                        {p.phone ? (
                          <span className="flex items-center gap-1">
                            <Phone size={12} className="opacity-50" />
                            {formatPhone(p.phone)}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="py-3 px-4 opacity-70">
                        {p.birthDate ? (
                          <span className="flex items-center gap-1">
                            <Calendar size={12} className="opacity-50" />
                            {formatDate(p.birthDate)}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="py-3 px-5 text-right space-x-1 whitespace-nowrap">
                        <button
                          onClick={() => navigate({ to: `/patients/${p.id}` })}
                          className="inline-flex items-center justify-center p-1.5 rounded-md hover:bg-black/5 text-gray-500 hover:text-gray-800 dark:hover:bg-white/5 dark:text-gray-400 dark:hover:text-white transition-colors"
                          title="Visualizar prontuário"
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          onClick={() => navigate({ to: `/patients/${p.id}` })}
                          className="inline-flex items-center justify-center p-1.5 rounded-md hover:bg-black/5 text-gray-500 hover:text-gray-800 dark:hover:bg-white/5 dark:text-gray-400 dark:hover:text-white transition-colors"
                          title="Editar paciente"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => openDeleteModal(p)}
                          className="inline-flex items-center justify-center p-1.5 rounded-md hover:bg-black/5 text-red-500 hover:text-red-700 dark:hover:bg-white/5 transition-colors"
                          title="Desativar paciente"
                        >
                          <Trash2 size={15} />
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

      {/* DELETE CONFIRMATION MODAL */}
      {deleteModalOpen && selectedPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            className="w-full max-w-sm rounded-lg border shadow-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
            }}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--st-card-border)' }}>
              <div className="flex items-center gap-2 text-red-500">
                <Trash2 size={18} />
                <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>Desativar Paciente</h3>
              </div>
              <button
                onClick={() => setDeleteModalOpen(false)}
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
                Deseja desativar o paciente <strong>{selectedPatient.name}</strong>?
                <br />
                <span className="text-xs opacity-50 block mt-2">
                  *Esta exclusão é lógica (soft delete). O histórico clínico, exames e documentos permanecerão preservados no banco de dados.
                </span>
              </p>

              <div className="border-t pt-4 mt-6 flex justify-end gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
                <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDeletePatient}
                  disabled={deleteLoading}
                >
                  {deleteLoading ? (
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
      {/* CREATE PATIENT MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div
            className="w-full max-w-2xl rounded-lg border shadow-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
            }}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--st-card-border)' }}>
              <div className="flex items-center gap-2 text-[var(--st-primary)]">
                <Users size={18} />
                <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>Cadastrar Paciente</h3>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-55 hover:opacity-100 transition-opacity"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto max-h-[80vh]">
              <PatientForm
                onSuccess={() => {
                  setCreateModalOpen(false);
                  fetchPatients(searchTerm);
                }}
                onCancel={() => setCreateModalOpen(false)}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
