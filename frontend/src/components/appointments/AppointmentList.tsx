import { useState, useEffect } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { Calendar, Plus, AlertCircle, Check, Edit2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContentHeader } from '@/components/layout/ContentHeader';
import { useApi } from '@/contexts/ApiContext';
import { AppointmentForm } from './AppointmentForm';
import { AppointmentFilters } from './list/AppointmentFilters';
import { AppointmentModal } from './list/AppointmentModal';
import {
  AppointmentTable,
  AppointmentTableEmpty,
  AppointmentTableLoading,
} from './list/AppointmentTable';
import { CancelAppointmentModal } from './list/CancelAppointmentModal';
import { getDefaultDateRange } from './utils/list-utils';
import { getStoredUser } from './calendar-utils';
import type { Appointment } from './types';

export function AppointmentList() {
  const { apiUrl } = useApi();
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { create?: string };
  const defaultRange = getDefaultDateRange();
  const storedUser = getStoredUser();
  const isDentist = storedUser?.role === 'DENTIST';
  const dentistUserId = storedUser?.id ?? '';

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
  const [notifyingAppointmentId, setNotifyingAppointmentId] = useState<string | null>(null);

  useEffect(() => {
    if (search.create === 'true') {
      const timer = setTimeout(() => {
        setCreateModalOpen(true);
        navigate({ to: '/appointments', replace: true });
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [search.create, navigate]);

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

  const handleNotify = async (appointment: Appointment) => {
    setNotifyingAppointmentId(appointment.id);
    setError(null);
    setSuccessMessage(null);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(
        `${apiUrl}/appointments/${appointment.id}/notification`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Falha ao enviar notificação.');
      }

      setSuccessMessage(
        result.message || 'Notificação enviada para o aplicativo do paciente.',
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar notificação.');
    } finally {
      setNotifyingAppointmentId(null);
    }
  };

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

        <AppointmentFilters
          startDate={startDate}
          endDate={endDate}
          dentistFilter={dentistFilter}
          statusFilter={statusFilter}
          isDentist={isDentist}
          dentists={dentists}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
          onDentistFilterChange={setDentistFilter}
          onStatusFilterChange={setStatusFilter}
        />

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
            <AppointmentTableLoading />
          ) : appointments.length === 0 ? (
            <AppointmentTableEmpty />
          ) : (
            <AppointmentTable
              appointments={appointments}
              isDentist={isDentist}
              onEdit={openEditModal}
              onCancel={openCancelModal}
              onNotify={handleNotify}
              notifyingAppointmentId={notifyingAppointmentId}
            />
          )}
        </div>
      </div>

      {createModalOpen && (
        <AppointmentModal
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
        </AppointmentModal>
      )}

      {editModalOpen && selectedAppointment && (
        <AppointmentModal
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
        </AppointmentModal>
      )}

      {cancelModalOpen && selectedAppointment && (
        <CancelAppointmentModal
          appointment={selectedAppointment}
          cancelReason={cancelReason}
          error={error}
          loading={cancelLoading}
          onCancelReasonChange={setCancelReason}
          onConfirm={handleCancel}
          onClose={() => setCancelModalOpen(false)}
        />
      )}
    </>
  );
}
