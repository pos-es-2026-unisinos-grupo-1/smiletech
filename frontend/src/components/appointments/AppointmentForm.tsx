import { useState, useEffect } from 'react';
import { AlertCircle, Clock, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApi } from '@/contexts/ApiContext';
import type { Appointment } from './AppointmentList';

interface Patient {
  id: string;
  name: string;
}

interface Dentist {
  id: string;
  name: string;
}

interface AvailableSlotsResponse {
  slots: string[];
  slotIntervalMinutes: number;
  message?: string;
}

interface AppointmentFormProps {
  appointment?: Appointment;
  lockedDentistId?: string;
  onSuccess: (message: string) => void;
  onCancel: () => void;
}

function getStoredUser(): { id?: string; name?: string } {
  const raw = localStorage.getItem('smiletech_user');
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function toLocalDateInput(isoDate: string) {
  const date = new Date(isoDate);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().split('T')[0];
}

function toLocalTimeInput(isoDate: string) {
  const date = new Date(isoDate);
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function buildScheduledAt(date: string, time: string) {
  return new Date(`${date}T${time}:00`).toISOString();
}

export function AppointmentForm({
  appointment,
  lockedDentistId,
  onCancel,
  onSuccess,
}: AppointmentFormProps) {
  const { apiUrl } = useApi();
  const isEditing = !!appointment;
  const storedUser = getStoredUser();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [dentists, setDentists] = useState<Dentist[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [slotsMessage, setSlotsMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflictPending, setConflictPending] = useState(false);

  const [patientId, setPatientId] = useState(appointment?.patient.id ?? '');
  const [dentistId, setDentistId] = useState(
    lockedDentistId ?? appointment?.dentist.id ?? '',
  );
  const [date, setDate] = useState(
    appointment ? toLocalDateInput(appointment.scheduledAt) : '',
  );
  const [time, setTime] = useState(
    appointment ? toLocalTimeInput(appointment.scheduledAt) : '',
  );
  const [procedureType, setProcedureType] = useState(appointment?.procedureType ?? '');
  const [notes, setNotes] = useState(appointment?.notes ?? '');

  useEffect(() => {
    const loadOptions = async () => {
      setLoadingOptions(true);
      try {
        const token = localStorage.getItem('smiletech_token');
        const headers = { Authorization: `Bearer ${token}` };

        const [patientsRes, dentistsRes] = await Promise.all([
          fetch(`${apiUrl}/patients`, { headers }),
          fetch(`${apiUrl}/appointments/dentists`, { headers }),
        ]);

        if (patientsRes.ok) {
          setPatients(await patientsRes.json());
        }
        if (dentistsRes.ok) {
          const dentistList: Dentist[] = await dentistsRes.json();
          if (lockedDentistId) {
            const self = dentistList.find((d) => d.id === lockedDentistId);
            setDentists(
              self
                ? [self]
                : [{ id: lockedDentistId, name: storedUser.name || 'Você' }],
            );
            setDentistId(lockedDentistId);
          } else {
            setDentists(dentistList);
          }
        } else if (lockedDentistId) {
          setDentists([{ id: lockedDentistId, name: storedUser.name || 'Você' }]);
          setDentistId(lockedDentistId);
        }
      } catch {
        setError('Falha ao carregar pacientes e dentistas.');
      } finally {
        setLoadingOptions(false);
      }
    };

    loadOptions();
  }, [apiUrl, lockedDentistId]);

  useEffect(() => {
    if (!dentistId || !date) {
      setAvailableSlots([]);
      setSlotsMessage(null);
      return;
    }

    let cancelled = false;

    const fetchSlots = async () => {
      setLoadingSlots(true);
      setSlotsMessage(null);

      try {
        const token = localStorage.getItem('smiletech_token');
        const params = new URLSearchParams({ dentistId, date });
        if (appointment?.id) {
          params.set('excludeAppointmentId', appointment.id);
        }

        const response = await fetch(
          `${apiUrl}/appointments/available-slots?${params.toString()}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );

        const result = await response.json();

        if (!response.ok) {
          const message = Array.isArray(result.message)
            ? result.message.join(', ')
            : result.message || 'Falha ao carregar horários disponíveis.';
          throw new Error(message);
        }

        const data = result as AvailableSlotsResponse;
        const slots = [...(data.slots ?? [])];

        if (cancelled) return;

        setAvailableSlots(slots);
        setSlotsMessage(data.message ?? null);
        setTime((prev) => (prev && slots.includes(prev) ? prev : ''));
      } catch (err: unknown) {
        if (cancelled) return;
        setAvailableSlots([]);
        setSlotsMessage(
          err instanceof Error ? err.message : 'Falha ao carregar horários disponíveis.',
        );
        setTime('');
      } finally {
        if (!cancelled) {
          setLoadingSlots(false);
        }
      }
    };

    fetchSlots();

    return () => {
      cancelled = true;
    };
  }, [apiUrl, dentistId, date, appointment?.id]);

  const handleDentistChange = (value: string) => {
    setDentistId(value);
    setTime('');
    setConflictPending(false);
  };

  const handleDateChange = (value: string) => {
    setDate(value);
    setTime('');
    setConflictPending(false);
  };

  const submit = async (forceConflict = false) => {
    setError(null);
    setSubmitting(true);

    if (!patientId || !dentistId || !date || !time || !procedureType.trim()) {
      setError('Preencha todos os campos obrigatórios.');
      setSubmitting(false);
      return;
    }

    const payload = {
      patientId,
      dentistId,
      scheduledAt: buildScheduledAt(date, time),
      procedureType: procedureType.trim(),
      notes: notes.trim() || undefined,
      forceConflict,
    };

    try {
      const token = localStorage.getItem('smiletech_token');
      const url = isEditing
        ? `${apiUrl}/appointments/${appointment!.id}`
        : `${apiUrl}/appointments`;
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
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

      if (response.status === 409 && errorPayload.code === 'APPOINTMENT_CONFLICT') {
        setConflictPending(true);
        setError(errorPayload.message || result.message);
        setSubmitting(false);
        return;
      }

      if (!response.ok) {
        const message = Array.isArray(result.message)
          ? result.message.join(', ')
          : typeof result.message === 'string'
            ? result.message
            : errorPayload.message || 'Falha ao salvar agendamento';
        throw new Error(message);
      }

      onSuccess(
        result.message ||
          (isEditing
            ? 'Agendamento reagendado com sucesso.'
            : 'Agendamento criado com sucesso.'),
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro inesperado.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingOptions) {
    return (
      <div className="flex items-center justify-center py-8 gap-2 opacity-50">
        <Loader2 className="animate-spin" size={20} />
        <span className="text-sm">Carregando formulário...</span>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
      className="space-y-4"
    >
      {error && (
        <div className="flex items-start gap-2 p-3 text-xs bg-red-50 border border-red-200 text-red-700 rounded-md dark:bg-red-950/20 dark:border-red-800 dark:text-red-300">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label className="text-xs font-medium opacity-50 block mb-1">Paciente *</label>
        <select
          value={patientId}
          onChange={(e) => setPatientId(e.target.value)}
          required
          className="w-full text-sm px-3 py-2 rounded-md border bg-transparent"
          style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
        >
          <option value="">Selecione o paciente</option>
          {patients.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs font-medium opacity-50 block mb-1">Dentista *</label>
        {lockedDentistId ? (
          <input
            type="text"
            value={dentists[0]?.name || storedUser.name || 'Você'}
            readOnly
            className="w-full text-sm px-3 py-2 rounded-md border bg-transparent opacity-70 cursor-not-allowed"
            style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
          />
        ) : (
          <select
            value={dentistId}
            onChange={(e) => handleDentistChange(e.target.value)}
            required
            className="w-full text-sm px-3 py-2 rounded-md border bg-transparent"
            style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
          >
            <option value="">Selecione o dentista</option>
            {dentists.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        )}
      </div>

      <div>
        <label className="text-xs font-medium opacity-50 block mb-1">Data *</label>
        <input
          type="date"
          value={date}
          onChange={(e) => handleDateChange(e.target.value)}
          required
          className="w-full text-sm px-3 py-2 rounded-md border bg-transparent"
          style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
        />
      </div>

      <div>
        <label className="text-xs font-medium opacity-50 block mb-2">Horário *</label>

        {!dentistId || !date ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Clock size={14} />
            Selecione o dentista e a data para ver os horários disponíveis.
          </p>
        ) : loadingSlots ? (
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 py-2">
            <Loader2 className="animate-spin" size={14} />
            Carregando horários...
          </div>
        ) : availableSlots.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {availableSlots.map((slot) => {
              const isSelected = time === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    setTime(slot);
                    setConflictPending(false);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    isSelected
                      ? 'bg-[var(--st-primary)] border-[var(--st-primary)] text-white'
                      : 'bg-slate-50 border-slate-300 text-slate-800 hover:border-[var(--st-primary)] hover:text-[var(--st-primary)] dark:bg-slate-800/60 dark:border-slate-500 dark:text-slate-100'
                  }`}
                >
                  {slot}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-md px-3 py-2">
            {slotsMessage || 'Nenhum horário disponível para este dia.'}
          </p>
        )}
      </div>

      <div>
        <label className="text-xs font-medium opacity-50 block mb-1">Tipo de procedimento *</label>
        <input
          type="text"
          value={procedureType}
          onChange={(e) => setProcedureType(e.target.value)}
          placeholder="Ex: Consulta, Limpeza, Restauração..."
          required
          className="w-full text-sm px-3 py-2 rounded-md border bg-transparent"
          style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
        />
      </div>

      <div>
        <label className="text-xs font-medium opacity-50 block mb-1">Observações</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="Informações adicionais (opcional)"
          className="w-full text-sm px-3 py-2 rounded-md border bg-transparent resize-none"
          style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
        />
      </div>

      <div className="border-t pt-4 flex justify-end gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
        <Button type="button" variant="outline" onClick={onCancel}>
          Voltar
        </Button>
        {conflictPending ? (
          <Button
            type="button"
            variant="destructive"
            disabled={submitting}
            onClick={() => submit(true)}
          >
            {submitting ? (
              <span className="flex items-center gap-1">
                <Loader2 className="animate-spin" size={14} />
                Agendando...
              </span>
            ) : (
              'Forçar agendamento'
            )}
          </Button>
        ) : (
          <Button type="submit" variant="teal" disabled={submitting || !time}>
            {submitting ? (
              <span className="flex items-center gap-1">
                <Loader2 className="animate-spin" size={14} />
                Salvando...
              </span>
            ) : isEditing ? (
              'Reagendar'
            ) : (
              'Confirmar agendamento'
            )}
          </Button>
        )}
      </div>
    </form>
  );
}
