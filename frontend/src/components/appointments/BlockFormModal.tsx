import { useState, useEffect } from 'react';
import { AlertCircle, Loader2, Ban } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApi } from '@/contexts/ApiContext';
import { getStoredUser } from './calendar-utils';

interface DentistOption {
  id: string;
  name: string;
}

interface AffectedAppointment {
  id: string;
  scheduledAt: string;
  patientName: string;
  procedureType: string;
}

interface BlockFormModalProps {
  defaultDentistId?: string;
  defaultDate?: Date;
  dentists: DentistOption[];
  onSuccess: (message: string) => void;
  onCancel: () => void;
}

function toDateInput(date: Date) {
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().split('T')[0];
}

function toTimeInput(date: Date) {
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function buildDateTime(date: string, time: string) {
  return new Date(`${date}T${time}:00`).toISOString();
}

export function BlockFormModal({
  defaultDentistId,
  defaultDate,
  dentists,
  onSuccess,
  onCancel,
}: BlockFormModalProps) {
  const { apiUrl } = useApi();
  const user = getStoredUser();
  const role = user?.role ?? '';
  const isAdmin = role === 'ADMIN';

  const initialDate = defaultDate ? toDateInput(defaultDate) : toDateInput(new Date());
  const initialTime = defaultDate ? toTimeInput(defaultDate) : '09:00';

  const [dentistId, setDentistId] = useState(
    defaultDentistId || (role === 'DENTIST' ? user?.id ?? '' : dentists[0]?.id ?? ''),
  );
  const [startDate, setStartDate] = useState(initialDate);
  const [startTime, setStartTime] = useState(initialTime);
  const [endDate, setEndDate] = useState(initialDate);
  const [endTime, setEndTime] = useState('10:00');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmPending, setConfirmPending] = useState(false);
  const [affectedAppointments, setAffectedAppointments] = useState<AffectedAppointment[]>([]);

  useEffect(() => {
    if (!dentistId && dentists.length > 0) {
      setDentistId(defaultDentistId || dentists[0].id);
    }
  }, [dentistId, dentists, defaultDentistId]);

  const submit = async (confirmExistingAppointments = false) => {
    setError(null);
    setSubmitting(true);

    if (!dentistId || !startDate || !startTime || !endDate || !endTime) {
      setError('Preencha todos os campos obrigatórios.');
      setSubmitting(false);
      return;
    }

    const payload = {
      dentistId: isAdmin ? dentistId : undefined,
      startAt: buildDateTime(startDate, startTime),
      endAt: buildDateTime(endDate, endTime),
      reason: reason.trim() || undefined,
      confirmExistingAppointments,
    };

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/schedule-blocks`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      const errorPayload =
        typeof result.message === 'object' && result.message !== null
          ? result.message
          : result;

      if (response.status === 409 && errorPayload.code === 'APPOINTMENTS_IN_PERIOD') {
        setConfirmPending(true);
        setAffectedAppointments(errorPayload.appointments || []);
        setError(errorPayload.message || result.message);
        setSubmitting(false);
        return;
      }

      if (!response.ok) {
        const message =
          typeof result.message === 'string'
            ? result.message
            : errorPayload.message || 'Falha ao bloquear horário';
        throw new Error(message);
      }

      onSuccess(result.message || 'Horário bloqueado com sucesso.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro inesperado.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
      className="space-y-4"
    >
      {error && (
        <div className="flex items-start gap-2 p-3 text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-md dark:bg-amber-950/20 dark:border-amber-800 dark:text-amber-200">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <div>
            <p>{error}</p>
            {confirmPending && affectedAppointments.length > 0 && (
              <ul className="mt-2 space-y-1 list-disc list-inside">
                {affectedAppointments.map((apt) => (
                  <li key={apt.id}>
                    {new Date(apt.scheduledAt).toLocaleString('pt-BR')} — {apt.patientName} ({apt.procedureType})
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {isAdmin && (
        <div>
          <label className="text-xs font-medium opacity-50 block mb-1">Dentista *</label>
          <select
            value={dentistId}
            onChange={(e) => setDentistId(e.target.value)}
            required
            className="w-full text-sm px-3 py-2 rounded-md border bg-transparent"
            style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
          >
            <option value="">Selecione o dentista</option>
            {dentists.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-medium opacity-50 block mb-1">Início — Data *</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
            className="w-full text-sm px-3 py-2 rounded-md border bg-transparent"
            style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
          />
        </div>
        <div>
          <label className="text-xs font-medium opacity-50 block mb-1">Início — Hora *</label>
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            required
            className="w-full text-sm px-3 py-2 rounded-md border bg-transparent"
            style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-medium opacity-50 block mb-1">Fim — Data *</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            required
            className="w-full text-sm px-3 py-2 rounded-md border bg-transparent"
            style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
          />
        </div>
        <div>
          <label className="text-xs font-medium opacity-50 block mb-1">Fim — Hora *</label>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            required
            className="w-full text-sm px-3 py-2 rounded-md border bg-transparent"
            style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
          />
        </div>
      </div>

      <div>
        <label className="text-xs font-medium opacity-50 block mb-1">Motivo</label>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={2}
          placeholder="Ex: Reunião clínica, intervalo, ausência..."
          className="w-full text-sm px-3 py-2 rounded-md border bg-transparent resize-none"
          style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
        />
      </div>

      <div className="border-t pt-4 flex justify-end gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        {confirmPending ? (
          <Button
            type="button"
            variant="destructive"
            disabled={submitting}
            onClick={() => submit(true)}
          >
            {submitting ? (
              <span className="flex items-center gap-1">
                <Loader2 className="animate-spin" size={14} />
                Bloqueando...
              </span>
            ) : (
              'Confirmar bloqueio'
            )}
          </Button>
        ) : (
          <Button type="submit" variant="teal" disabled={submitting}>
            {submitting ? (
              <span className="flex items-center gap-1">
                <Loader2 className="animate-spin" size={14} />
                Salvando...
              </span>
            ) : (
              <>
                <Ban size={14} />
                Bloquear horário
              </>
            )}
          </Button>
        )}
      </div>
    </form>
  );
}
