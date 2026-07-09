import { useState, useEffect } from 'react';
import {
  Calendar,
  Plus,
  AlertCircle,
  Check,
  Loader2,
  X,
  Edit2,
  Ban,
  Clock,
  User,
  Stethoscope,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContentHeader } from '@/components/layout/ContentHeader';
import { useApi } from '@/contexts/ApiContext';
import { AppointmentForm } from './AppointmentForm';

export interface Appointment {
  id: string;
  scheduledAt: string;
  durationMinutes: number;
  procedureType: string;
  notes: string | null;
  status: string;
  cancelReason: string | null;
  patient: { id: string; name: string; phone: string | null };
  dentist: { id: string; name: string };
}

const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: 'Agendado',
  CONFIRMED: 'Confirmado',
  ATTENDED: 'Atendido',
  CANCELLED: 'Cancelado',
};

const STATUS_COLORS: Record<string, string> = {
  SCHEDULED: 'bg-sky-100 text-sky-800 dark:bg-sky-950/30 dark:text-sky-300',
  CONFIRMED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300',
  ATTENDED: 'bg-violet-100 text-violet-800 dark:bg-violet-950/30 dark:text-violet-300',
  CANCELLED: 'bg-gray-100 text-gray-600 dark:bg-gray-800/30 dark:text-gray-400',
};

function formatDateTime(dateStr: string) {
  const date = new Date(dateStr);
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getDefaultDateRange() {
  const start = new Date();
  const end = new Date();
  end.setDate(end.getDate() + 30);
  return {
    startDate: start.toISOString().split('T')[0],
    endDate: end.toISOString().split('T')[0],
  };
}

function getStoredUser(): { id?: string; role?: string; name?: string } {
  const raw = localStorage.getItem('smiletech_user');
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function AppointmentList() {
  const { apiUrl } = useApi();
  const defaultRange = getDefaultDateRange();
  const storedUser = getStoredUser();
  const isDentist = storedUser.role === 'DENTIST';
  const dentistUserId = storedUser.id ?? '';

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [dentists, setDentists] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [startDate, setStartDate] = useState(defaultRange.startDate);
  const [endDate, setEndDate] = useState(defaultRange.endDate);
  const [dentistFilter, setDentistFilter] = useState(isDentist ? dentistUserId : '');
  const [statusFilter, setStatusFilter] = useState('');

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelLoading, setCancelLoading] = useState(false);

  const fetchDentists = async () => {
    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/appointments/dentists`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        setDentists(await response.json());
      }
    } catch {
      // Silencioso — filtros ainda funcionam sem lista de dentistas
    }
  };

  const fetchAppointments = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('smiletech_token');
      const params = new URLSearchParams();
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      if (dentistFilter) params.set('dentistId', dentistFilter);
      if (statusFilter) params.set('status', statusFilter);

      const response = await fetch(`${apiUrl}/appointments?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error('Acesso negado à gestão de agendamentos.');
        }
        throw new Error('Falha ao buscar agendamentos');
      }

      setAppointments(await response.json());
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro inesperado.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDentists();
  }, [apiUrl]);

  useEffect(() => {
    fetchAppointments();
  }, [apiUrl, startDate, endDate, dentistFilter, statusFilter]);

  const handleCancel = async () => {
    if (!selectedAppointment || !cancelReason.trim()) return;
    setCancelLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(
        `${apiUrl}/appointments/${selectedAppointment.id}/cancel`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ cancelReason: cancelReason.trim() }),
        },
      );

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || 'Falha ao cancelar agendamento');
      }

      setSuccessMessage(result.message || 'Agendamento cancelado.');
      setCancelModalOpen(false);
      setSelectedAppointment(null);
      setCancelReason('');
      fetchAppointments();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao cancelar.';
      setError(msg);
    } finally {
      setCancelLoading(false);
    }
  };

  const openCancelModal = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setCancelReason('');
    setError(null);
    setCancelModalOpen(true);
  };

  const openEditModal = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setError(null);
    setEditModalOpen(true);
  };

  const canModify = (status: string) =>
    status === 'SCHEDULED' || status === 'CONFIRMED';

  return (
    <>
      <ContentHeader
        title="Gestão de Agendamentos"
        breadcrumbs={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Agenda' },
        ]}
      />

      <div className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight" style={{ color: 'var(--st-header-color)' }}>
              Agendamentos
            </h2>
            <p className="text-sm opacity-50 mt-0.5">
              {isDentist
                ? 'Crie, reagende e cancele suas consultas.'
                : 'Crie, reagende e cancele consultas da clínica.'}
            </p>
          </div>
          <Button
            variant="teal"
            onClick={() => setCreateModalOpen(true)}
            className="flex items-center gap-2 self-start sm:self-center"
          >
            <Plus size={16} />
            Novo Agendamento
          </Button>
        </div>

        {/* Filters */}
        <div
          className="p-4 rounded-lg border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          style={{
            backgroundColor: 'var(--st-card-bg)',
            borderColor: 'var(--st-card-border)',
            boxShadow: 'var(--st-card-shadow)',
          }}
        >
          <div>
            <label className="text-xs font-medium opacity-50 block mb-1">Data início</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full text-sm px-3 py-2 rounded-md border bg-transparent"
              style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
            />
          </div>
          <div>
            <label className="text-xs font-medium opacity-50 block mb-1">Data fim</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full text-sm px-3 py-2 rounded-md border bg-transparent"
              style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
            />
          </div>
          {!isDentist && (
            <div>
              <label className="text-xs font-medium opacity-50 block mb-1">Dentista</label>
              <select
                value={dentistFilter}
                onChange={(e) => setDentistFilter(e.target.value)}
                className="w-full text-sm px-3 py-2 rounded-md border bg-transparent"
                style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
              >
                <option value="">Todos</option>
                {dentists.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className={isDentist ? 'sm:col-span-2' : ''}>
            <label className="text-xs font-medium opacity-50 block mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full text-sm px-3 py-2 rounded-md border bg-transparent"
              style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
            >
              <option value="">Todos</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
        </div>

        {successMessage && (
          <div className="flex items-center gap-3 p-4 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-800 dark:text-emerald-300 text-sm">
            <Check size={18} className="shrink-0" />
            <div className="flex-1">{successMessage}</div>
            <button onClick={() => setSuccessMessage(null)} className="opacity-60 hover:opacity-100">
              <X size={16} />
            </button>
          </div>
        )}

        {error && !cancelModalOpen && !createModalOpen && !editModalOpen && (
          <div className="flex items-center gap-3 p-4 rounded-md bg-red-50 border border-red-200 text-red-800 dark:bg-red-950/20 dark:border-red-800 dark:text-red-300 text-sm">
            <AlertCircle size={18} className="shrink-0" />
            <div className="flex-1">{error}</div>
            <button onClick={() => setError(null)} className="opacity-60 hover:opacity-100">
              <X size={16} />
            </button>
          </div>
        )}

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
              <p className="text-sm">Carregando agendamentos...</p>
            </div>
          ) : appointments.length === 0 ? (
            <div className="text-center py-12 opacity-50 space-y-2">
              <Calendar size={40} className="mx-auto opacity-30" />
              <p className="text-sm font-medium">Nenhum agendamento encontrado.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className="border-b text-[11px] uppercase tracking-wider font-semibold opacity-40"
                    style={{ borderColor: 'var(--st-card-border)' }}
                  >
                    <th className="py-3 px-5">Data/Hora</th>
                    <th className="py-3 px-4">Paciente</th>
                    {!isDentist && <th className="py-3 px-4">Dentista</th>}
                    <th className="py-3 px-4">Procedimento</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {appointments.map((apt) => (
                    <tr
                      key={apt.id}
                      className="border-b last:border-b-0 hover:bg-black/[0.01] transition-colors"
                      style={{ borderColor: 'var(--st-card-border)' }}
                    >
                      <td className="py-3 px-5">
                        <span className="flex items-center gap-1.5 font-medium" style={{ color: 'var(--st-header-color)' }}>
                          <Clock size={14} className="opacity-40" />
                          {formatDateTime(apt.scheduledAt)}
                        </span>
                        <span className="text-[11px] opacity-40">{apt.durationMinutes} min</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="flex items-center gap-1.5">
                          <User size={14} className="opacity-40" />
                          {apt.patient.name}
                        </span>
                      </td>
                      {!isDentist && (
                        <td className="py-3 px-4 opacity-70">
                          <span className="flex items-center gap-1.5">
                            <Stethoscope size={14} className="opacity-40" />
                            {apt.dentist.name}
                          </span>
                        </td>
                      )}
                      <td className="py-3 px-4 opacity-70">{apt.procedureType}</td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[apt.status] || ''}`}>
                          {STATUS_LABELS[apt.status] || apt.status}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right space-x-1 whitespace-nowrap">
                        {canModify(apt.status) && (
                          <>
                            <button
                              onClick={() => openEditModal(apt)}
                              className="inline-flex items-center justify-center p-1.5 rounded-md hover:bg-black/5 text-gray-500 hover:text-gray-800 dark:hover:bg-white/5 dark:text-gray-400 dark:hover:text-white transition-colors"
                              title="Reagendar"
                            >
                              <Edit2 size={15} />
                            </button>
                            <button
                              onClick={() => openCancelModal(apt)}
                              className="inline-flex items-center justify-center p-1.5 rounded-md hover:bg-black/5 text-red-500 hover:text-red-700 dark:hover:bg-white/5 transition-colors"
                              title="Cancelar"
                            >
                              <Ban size={15} />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create Modal */}
      {createModalOpen && (
        <Modal
          title="Novo Agendamento"
          icon={<Calendar size={18} />}
          onClose={() => setCreateModalOpen(false)}
        >
          <AppointmentForm
            lockedDentistId={isDentist ? dentistUserId : undefined}
            onSuccess={(message) => {
              setCreateModalOpen(false);
              setSuccessMessage(message);
              fetchAppointments();
            }}
            onCancel={() => setCreateModalOpen(false)}
          />
        </Modal>
      )}

      {/* Edit Modal */}
      {editModalOpen && selectedAppointment && (
        <Modal
          title="Reagendar Consulta"
          icon={<Edit2 size={18} />}
          onClose={() => setEditModalOpen(false)}
        >
          <AppointmentForm
            appointment={selectedAppointment}
            lockedDentistId={isDentist ? dentistUserId : undefined}
            onSuccess={(message) => {
              setEditModalOpen(false);
              setSelectedAppointment(null);
              setSuccessMessage(message);
              fetchAppointments();
            }}
            onCancel={() => {
              setEditModalOpen(false);
              setSelectedAppointment(null);
            }}
          />
        </Modal>
      )}

      {/* Cancel Modal */}
      {cancelModalOpen && selectedAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            className="w-full max-w-md rounded-lg border shadow-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
            }}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--st-card-border)' }}>
              <div className="flex items-center gap-2 text-red-500">
                <Ban size={18} />
                <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>Cancelar Agendamento</h3>
              </div>
              <button
                onClick={() => setCancelModalOpen(false)}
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

              <p className="text-sm opacity-80">
                Cancelar agendamento de <strong>{selectedAppointment.patient.name}</strong> em{' '}
                <strong>{formatDateTime(selectedAppointment.scheduledAt)}</strong>?
              </p>

              <div>
                <label className="text-xs font-medium opacity-50 block mb-1">Motivo do cancelamento *</label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  rows={3}
                  placeholder="Informe o motivo..."
                  className="w-full text-sm px-3 py-2 rounded-md border bg-transparent resize-none"
                  style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                />
              </div>

              <div className="border-t pt-4 flex justify-end gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
                <Button variant="outline" onClick={() => setCancelModalOpen(false)}>
                  Voltar
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleCancel}
                  disabled={cancelLoading || !cancelReason.trim()}
                >
                  {cancelLoading ? (
                    <span className="flex items-center gap-1">
                      <Loader2 className="animate-spin" size={14} />
                      Cancelando...
                    </span>
                  ) : (
                    'Confirmar Cancelamento'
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

function Modal({
  title,
  icon,
  onClose,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div
        className="w-full max-w-lg rounded-lg border shadow-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        style={{
          backgroundColor: 'var(--st-card-bg)',
          borderColor: 'var(--st-card-border)',
        }}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--st-card-border)' }}>
          <div className="flex items-center gap-2 text-[var(--st-primary)]">
            {icon}
            <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-55 hover:opacity-100 transition-opacity"
          >
            <X size={16} />
          </button>
        </div>
        <div className="p-5 overflow-y-auto max-h-[80vh]">{children}</div>
      </div>
    </div>
  );
}
