import { useState, useEffect, useCallback, useMemo } from 'react';
import { AlertCircle, Ban, Check, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContentHeader } from '@/components/layout/ContentHeader';
import { useApi } from '@/contexts/ApiContext';
import { AppointmentDetailModal } from './calendar/AppointmentDetailModal';
import { BlockDetailModal } from './calendar/BlockDetailModal';
import { BlockFormWrapper } from './calendar/BlockFormWrapper';
import { CalendarControls } from './calendar/CalendarControls';
import { CalendarLegend } from './calendar/CalendarLegend';
import { DayView } from './calendar/DayView';
import { MonthView } from './calendar/MonthView';
import { WeekView } from './calendar/WeekView';
import { blockOverlapsDay } from './calendar/constants';
import {
  addDays,
  getRangeForView,
  getStoredUser,
  isSameDay,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from './calendar-utils';
import type { CalendarAppointment, CalendarBlock, CalendarView } from './types';

export function AppointmentCalendar() {
  const { apiUrl } = useApi();
  const user = getStoredUser();
  const role = user?.role ?? '';
  const isDentist = role === 'DENTIST';
  const canBlock = isDentist || role === 'ADMIN';

  const [view, setView] = useState<CalendarView>('week');
  const [currentDate, setCurrentDate] = useState(() => startOfDay(new Date()));
  const [appointments, setAppointments] = useState<CalendarAppointment[]>([]);
  const [blocks, setBlocks] = useState<CalendarBlock[]>([]);
  const [dentists, setDentists] = useState<{ id: string; name: string }[]>([]);
  const [dentistFilter, setDentistFilter] = useState('');
  const [viewAllClinic, setViewAllClinic] = useState(!isDentist);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<CalendarAppointment | null>(null);
  const [selectedBlock, setSelectedBlock] = useState<CalendarBlock | null>(null);
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [deleteBlockLoading, setDeleteBlockLoading] = useState(false);

  const range = useMemo(() => getRangeForView(view, currentDate), [view, currentDate]);

  const periodLabel = useMemo(() => {
    if (view === 'day') {
      return currentDate.toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });
    }
    if (view === 'week') {
      const end = addDays(range.start, 6);
      return `${range.start.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} – ${end.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}`;
    }
    return currentDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  }, [view, currentDate, range.start]);

  const fetchDentists = useCallback(async () => {
    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/appointments/dentists`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        setDentists(await response.json());
      }
    } catch {
      // non-blocking
    }
  }, [apiUrl]);

  const fetchCalendarData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('smiletech_token');
      const params = new URLSearchParams({
        startDate: range.start.toISOString().split('T')[0],
        endDate: range.end.toISOString().split('T')[0],
      });

      if (isDentist && !viewAllClinic) {
        params.set('viewAll', 'false');
      } else if (isDentist && viewAllClinic) {
        params.set('viewAll', 'true');
      }

      if (dentistFilter) {
        params.set('dentistId', dentistFilter);
      }

      const headers = { Authorization: `Bearer ${token}` };
      const query = params.toString();

      const [appointmentsRes, blocksRes] = await Promise.all([
        fetch(`${apiUrl}/appointments/calendar?${query}`, { headers }),
        canBlock
          ? fetch(`${apiUrl}/schedule-blocks?${query}`, { headers })
          : Promise.resolve(null),
      ]);

      if (!appointmentsRes.ok) {
        throw new Error('Falha ao carregar calendário');
      }

      setAppointments(await appointmentsRes.json());

      if (blocksRes) {
        if (blocksRes.ok) {
          setBlocks(await blocksRes.json());
        } else {
          setBlocks([]);
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro inesperado.');
    } finally {
      setLoading(false);
    }
  }, [apiUrl, range, dentistFilter, isDentist, viewAllClinic, canBlock]);

  useEffect(() => {
    fetchDentists();
  }, [fetchDentists]);

  useEffect(() => {
    fetchCalendarData();
  }, [fetchCalendarData]);

  const handleDeleteBlock = async () => {
    if (!selectedBlock) return;
    setDeleteBlockLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/schedule-blocks/${selectedBlock.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || 'Falha ao remover bloqueio');
      }
      setSuccessMessage(result.message || 'Bloqueio removido com sucesso.');
      setSelectedBlock(null);
      fetchCalendarData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao remover bloqueio.');
    } finally {
      setDeleteBlockLoading(false);
    }
  };

  const navigate = (direction: -1 | 1) => {
    const next = new Date(currentDate);
    if (view === 'day') next.setDate(next.getDate() + direction);
    else if (view === 'week') next.setDate(next.getDate() + direction * 7);
    else next.setMonth(next.getMonth() + direction);
    setCurrentDate(startOfDay(next));
  };

  const goToday = () => setCurrentDate(startOfDay(new Date()));

  const blocksForDay = (day: Date) => blocks.filter((block) => blockOverlapsDay(block, day));

  const defaultBlockDentistId = isDentist ? user?.id : dentistFilter || dentists[0]?.id;

  const monthDays = useMemo(() => {
    const days: Date[] = [];
    let cursor = startOfWeek(startOfMonth(currentDate));
    for (let i = 0; i < 42; i++) {
      days.push(new Date(cursor));
      cursor = addDays(cursor, 1);
    }
    return days;
  }, [currentDate]);

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => addDays(range.start, i));
  }, [range.start]);

  return (
    <>
      <ContentHeader
        title="Calendário"
        breadcrumbs={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Agenda', href: '/appointments/calendar' },
          { label: 'Calendário' },
        ]}
      />

      <div className="p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2
              className="text-xl font-semibold tracking-tight capitalize"
              style={{ color: 'var(--st-header-color)' }}
            >
              {periodLabel}
            </h2>
            <p className="text-sm opacity-50 mt-0.5">
              Visualize agendamentos por dia, semana ou mês.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canBlock && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setBlockModalOpen(true)}
                className="flex items-center gap-1.5"
              >
                <Ban size={14} />
                Bloquear Horário
              </Button>
            )}
            {(['day', 'week', 'month'] as CalendarView[]).map((v) => (
              <Button
                key={v}
                variant={view === v ? 'teal' : 'outline'}
                size="sm"
                onClick={() => setView(v)}
              >
                {v === 'day' ? 'Dia' : v === 'week' ? 'Semana' : 'Mês'}
              </Button>
            ))}
          </div>
        </div>

        <CalendarControls
          isDentist={isDentist}
          viewAllClinic={viewAllClinic}
          dentistFilter={dentistFilter}
          dentists={dentists}
          userName={user?.name}
          onNavigate={navigate}
          onGoToday={goToday}
          onViewAllClinicChange={(value) => {
            setViewAllClinic(value);
            if (!value) setDentistFilter('');
          }}
          onDentistFilterChange={setDentistFilter}
        />

        <CalendarLegend />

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
          </div>
        )}

        <div
          className="rounded-lg border overflow-hidden min-h-[400px]"
          style={{
            backgroundColor: 'var(--st-card-bg)',
            borderColor: 'var(--st-card-border)',
            boxShadow: 'var(--st-card-shadow)',
          }}
        >
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-2 opacity-50">
              <Loader2 className="animate-spin" size={24} />
              <p className="text-sm">Carregando calendário...</p>
            </div>
          ) : view === 'day' ? (
            <DayView
              day={currentDate}
              appointments={appointments.filter((apt) =>
                isSameDay(new Date(apt.scheduledAt), currentDate),
              )}
              blocks={blocksForDay(currentDate)}
              onSelect={setSelectedAppointment}
              onSelectBlock={setSelectedBlock}
            />
          ) : view === 'week' ? (
            <WeekView
              days={weekDays}
              appointments={appointments}
              blocks={blocks}
              onSelect={setSelectedAppointment}
              onSelectBlock={setSelectedBlock}
            />
          ) : (
            <MonthView
              days={monthDays}
              currentMonth={currentDate.getMonth()}
              appointments={appointments}
              onSelectDay={(day) => {
                setCurrentDate(day);
                setView('day');
              }}
              onSelect={setSelectedAppointment}
            />
          )}
        </div>
      </div>

      {selectedAppointment && (
        <AppointmentDetailModal
          appointment={selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
        />
      )}

      {selectedBlock && (
        <BlockDetailModal
          block={selectedBlock}
          canRemove={canBlock}
          deleteLoading={deleteBlockLoading}
          onDelete={handleDeleteBlock}
          onClose={() => setSelectedBlock(null)}
        />
      )}

      {blockModalOpen && (
        <BlockFormWrapper
          defaultDentistId={defaultBlockDentistId}
          defaultDate={currentDate}
          dentists={dentists}
          onSuccess={(message) => {
            setBlockModalOpen(false);
            setSuccessMessage(message);
            fetchCalendarData();
          }}
          onClose={() => setBlockModalOpen(false)}
        />
      )}
    </>
  );
}
