import { useState, useEffect, useCallback } from 'react';
import {
  Clock,
  AlertCircle,
  Check,
  Loader2,
  X,
  Stethoscope,
  CalendarDays,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContentHeader } from '@/components/layout/ContentHeader';
import { useApi } from '@/contexts/ApiContext';

interface DentistOption {
  id: string;
  name: string;
  role: string;
  dentistSchedules: { id: string; dayOfWeek: number }[];
}

interface ScheduleDay {
  dayOfWeek: number;
  label: string;
  enabled: boolean;
  startTime: string;
  endTime: string;
  slotIntervalMinutes: number;
}

const DAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function getStoredUserRole(): string {
  const raw = localStorage.getItem('smiletech_user');
  if (!raw) return '';
  try {
    return JSON.parse(raw).role || '';
  } catch {
    return '';
  }
}

export function ScheduleSettings() {
  const { apiUrl } = useApi();
  const readOnly = getStoredUserRole() === 'RECEPTIONIST';

  const [dentists, setDentists] = useState<DentistOption[]>([]);
  const [selectedDentistId, setSelectedDentistId] = useState('');
  const [days, setDays] = useState<ScheduleDay[]>([]);
  const [loadingDentists, setLoadingDentists] = useState(true);
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchDentists = useCallback(async () => {
    setLoadingDentists(true);
    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/schedules/dentists`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Falha ao carregar dentistas');
      const data: DentistOption[] = await response.json();
      setDentists(data);
      if (data.length > 0) {
        setSelectedDentistId((current) => current || data[0].id);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dentistas.');
    } finally {
      setLoadingDentists(false);
    }
  }, [apiUrl]);

  const fetchSchedule = useCallback(async (dentistId: string) => {
    if (!dentistId) return;
    setLoadingSchedule(true);
    setError(null);
    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/schedules/${dentistId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Falha ao carregar grade de horários');
      const data = await response.json();
      setDays(data.days);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar grade.');
    } finally {
      setLoadingSchedule(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    fetchDentists();
  }, [fetchDentists]);

  useEffect(() => {
    if (selectedDentistId) {
      fetchSchedule(selectedDentistId);
    }
  }, [selectedDentistId, fetchSchedule]);

  const updateDay = (dayOfWeek: number, patch: Partial<ScheduleDay>) => {
    setDays((prev) =>
      prev.map((day) =>
        day.dayOfWeek === dayOfWeek ? { ...day, ...patch } : day,
      ),
    );
  };

  const handleSave = async () => {
    if (!selectedDentistId) return;
    setSaving(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/schedules/${selectedDentistId}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          days: days.map((day) => ({
            dayOfWeek: day.dayOfWeek,
            enabled: day.enabled,
            startTime: day.startTime,
            endTime: day.endTime,
            slotIntervalMinutes: day.slotIntervalMinutes,
          })),
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || 'Falha ao salvar grade');
      }

      setSuccessMessage(result.message || 'Grade de horários configurada com sucesso.');
      setDays(result.schedule.days);
      fetchDentists();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar.');
    } finally {
      setSaving(false);
    }
  };

  const selectedDentist = dentists.find((d) => d.id === selectedDentistId);

  return (
    <>
      <ContentHeader
        title="Grade de Horários"
        breadcrumbs={[
          { label: 'Home', href: '/dashboard' },
          ...(readOnly
            ? [{ label: 'Agenda', href: '/appointments' }]
            : [{ label: 'Configurações', href: '/settings/general' }]),
          { label: 'Grade de Horários' },
        ]}
      />

      <div className="p-6 space-y-6">
        <div>
          <h2 className="text-xl font-semibold tracking-tight" style={{ color: 'var(--st-header-color)' }}>
            {readOnly ? 'Horários dos Dentistas' : 'Configurar Grade de Atendimento'}
          </h2>
          <p className="text-sm opacity-50 mt-0.5">
            {readOnly
              ? 'Consulte os dias e horários de atendimento de cada dentista da clínica.'
              : 'Defina horários de início, fim e intervalo entre consultas para cada dentista.'}
          </p>
        </div>

        {successMessage && (
          <div className="flex items-center gap-3 p-4 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
            <Check size={18} />
            {successMessage}
            <button onClick={() => setSuccessMessage(null)} className="ml-auto opacity-60">
              <X size={16} />
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-3 p-4 rounded-md bg-red-50 border border-red-200 text-red-800 text-sm">
            <AlertCircle size={18} />
            {error}
            <button onClick={() => setError(null)} className="ml-auto opacity-60">
              <X size={16} />
            </button>
          </div>
        )}

        <div
          className="p-4 rounded-lg border"
          style={{
            backgroundColor: 'var(--st-card-bg)',
            borderColor: 'var(--st-card-border)',
            boxShadow: 'var(--st-card-shadow)',
          }}
        >
          <label className="text-xs font-medium opacity-50 block mb-2">Dentista</label>
          {loadingDentists ? (
            <div className="flex items-center gap-2 text-sm opacity-50">
              <Loader2 className="animate-spin" size={16} />
              Carregando dentistas...
            </div>
          ) : (
            <select
              value={selectedDentistId}
              onChange={(e) => setSelectedDentistId(e.target.value)}
              className="w-full max-w-md text-sm px-3 py-2 rounded-md border bg-transparent"
              style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
            >
              {dentists.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} {d.dentistSchedules.length > 0 ? '(configurado)' : '(não configurado)'}
                </option>
              ))}
            </select>
          )}
        </div>

        {selectedDentist && (
          <div
            className="rounded-lg border overflow-hidden"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
              boxShadow: 'var(--st-card-shadow)',
            }}
          >
            <div className="px-5 py-4 border-b flex items-center gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
              <CalendarDays size={18} className="text-[var(--st-primary)]" />
              <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>
                Grade de {selectedDentist.name}
              </h3>
            </div>

            {loadingSchedule ? (
              <div className="flex items-center justify-center py-12 gap-2 opacity-50">
                <Loader2 className="animate-spin" size={20} />
                <span className="text-sm">Carregando grade...</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-[11px] uppercase tracking-wider opacity-40" style={{ borderColor: 'var(--st-card-border)' }}>
                      <th className="py-3 px-5 text-left">Dia</th>
                      <th className="py-3 px-4 text-left">Ativo</th>
                      <th className="py-3 px-4 text-left">Início</th>
                      <th className="py-3 px-4 text-left">Fim</th>
                      <th className="py-3 px-5 text-left">Intervalo (min)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {days.map((day) => (
                      <tr key={day.dayOfWeek} className="border-b last:border-b-0" style={{ borderColor: 'var(--st-card-border)' }}>
                        <td className="py-3 px-5 font-medium" style={{ color: 'var(--st-header-color)' }}>
                          {day.label || DAY_SHORT[day.dayOfWeek]}
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="checkbox"
                            checked={day.enabled}
                            disabled={readOnly}
                            onChange={(e) => updateDay(day.dayOfWeek, { enabled: e.target.checked })}
                            className="rounded disabled:opacity-60"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="time"
                            value={day.startTime}
                            disabled={readOnly || !day.enabled}
                            onChange={(e) => updateDay(day.dayOfWeek, { startTime: e.target.value })}
                            className="text-sm px-2 py-1 rounded border bg-transparent disabled:opacity-40"
                            style={{ borderColor: 'var(--st-card-border)' }}
                          />
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="time"
                            value={day.endTime}
                            disabled={readOnly || !day.enabled}
                            onChange={(e) => updateDay(day.dayOfWeek, { endTime: e.target.value })}
                            className="text-sm px-2 py-1 rounded border bg-transparent disabled:opacity-40"
                            style={{ borderColor: 'var(--st-card-border)' }}
                          />
                        </td>
                        <td className="py-3 px-5">
                          <select
                            value={day.slotIntervalMinutes}
                            disabled={readOnly || !day.enabled}
                            onChange={(e) =>
                              updateDay(day.dayOfWeek, {
                                slotIntervalMinutes: Number(e.target.value),
                              })
                            }
                            className="text-sm px-2 py-1 rounded border bg-transparent disabled:opacity-40"
                            style={{ borderColor: 'var(--st-card-border)' }}
                          >
                            {[15, 20, 30, 45, 60].map((v) => (
                              <option key={v} value={v}>{v} min</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!readOnly && (
              <div className="px-5 py-4 border-t flex justify-end" style={{ borderColor: 'var(--st-card-border)' }}>
                <Button variant="teal" onClick={handleSave} disabled={saving || loadingSchedule}>
                  {saving ? (
                    <span className="flex items-center gap-1">
                      <Loader2 className="animate-spin" size={14} />
                      Salvando...
                    </span>
                  ) : (
                    <>
                      <Clock size={14} />
                      Salvar Grade
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        )}

        {!loadingDentists && dentists.length === 0 && (
          <div className="text-center py-12 opacity-50">
            <Stethoscope size={36} className="mx-auto mb-2 opacity-30" />
            <p className="text-sm">Nenhum dentista cadastrado na clínica.</p>
          </div>
        )}
      </div>
    </>
  );
}
