import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Loader2,
  X,
  Clock,
  User,
  Stethoscope,
  Ban,
  Trash2,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContentHeader } from '@/components/layout/ContentHeader';
import { useApi } from '@/contexts/ApiContext';
import { BlockFormModal } from './BlockFormModal';
import {
  APPOINTMENT_STATUS_COLORS,
  APPOINTMENT_STATUS_LABELS,
  type CalendarAppointment,
  type CalendarBlock,
  type CalendarView,
  addDays,
  formatDayHeader,
  formatTime,
  getRangeForView,
  getStoredUser,
  isSameDay,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from './calendar-utils';

const HOURS = Array.from({ length: 14 }, (_, i) => i + 7);
const BLOCK_STYLE = 'bg-slate-100 border-slate-400 text-slate-900 dark:bg-slate-800/70 dark:border-slate-500 dark:text-slate-100';

function blockOverlapsDay(block: CalendarBlock, day: Date) {
  const dayStart = startOfDay(day);
  const dayEnd = new Date(dayStart);
  dayEnd.setHours(23, 59, 59, 999);
  const start = new Date(block.startAt);
  const end = new Date(block.endAt);
  return start <= dayEnd && end >= dayStart;
}

function getBlockPositionOnDay(block: CalendarBlock, day: Date) {
  const dayStart = startOfDay(day);
  const dayEnd = new Date(dayStart);
  dayEnd.setHours(23, 59, 59, 999);

  const start = new Date(Math.max(new Date(block.startAt).getTime(), dayStart.getTime()));
  const end = new Date(Math.min(new Date(block.endAt).getTime(), dayEnd.getTime()));

  const top = ((start.getHours() - 7) * 60 + start.getMinutes()) * (64 / 60);
  const durationMinutes = (end.getTime() - start.getTime()) / 60000;
  const height = Math.max(durationMinutes * (64 / 60), 24);

  return { top, height };
}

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

  const blocksForDay = (day: Date) =>
    blocks.filter((block) => blockOverlapsDay(block, day));

  const defaultBlockDentistId = isDentist
    ? user?.id
    : dentistFilter || dentists[0]?.id;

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
            <h2 className="text-xl font-semibold tracking-tight capitalize" style={{ color: 'var(--st-header-color)' }}>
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

        {/* Controls */}
        <div
          className="p-4 rounded-lg border flex flex-col sm:flex-row sm:items-center gap-4"
          style={{
            backgroundColor: 'var(--st-card-bg)',
            borderColor: 'var(--st-card-border)',
            boxShadow: 'var(--st-card-shadow)',
          }}
        >
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => navigate(-1)}>
              <ChevronLeft size={16} />
            </Button>
            <Button variant="outline" size="sm" onClick={goToday}>
              Hoje
            </Button>
            <Button variant="outline" size="icon" onClick={() => navigate(1)}>
              <ChevronRight size={16} />
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
            {isDentist && (
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={viewAllClinic}
                  onChange={(e) => {
                    setViewAllClinic(e.target.checked);
                    if (!e.target.checked) setDentistFilter('');
                  }}
                  className="rounded"
                />
                Ver clínica inteira
              </label>
            )}

            {(!isDentist || viewAllClinic) && (
              <select
                value={dentistFilter}
                onChange={(e) => setDentistFilter(e.target.value)}
                className="text-sm px-3 py-2 rounded-md border bg-transparent"
                style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
              >
                <option value="">Todos os dentistas</option>
                {dentists.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            )}

            {isDentist && !viewAllClinic && (
              <span className="text-sm opacity-60">
                Exibindo: {user?.name || 'Minha agenda'}
              </span>
            )}
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-3 text-xs font-medium">
          {Object.entries(APPOINTMENT_STATUS_LABELS).map(([status, label]) => {
            const colors = APPOINTMENT_STATUS_COLORS[status];
            return (
              <span
                key={status}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${colors?.bg} ${colors?.border} ${colors?.text}`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${colors?.dot}`} />
                {label}
              </span>
            );
          })}
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-medium ${BLOCK_STYLE}`}>
            <Ban size={10} />
            Bloqueado
          </span>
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
          </div>
        )}

        {/* Calendar body */}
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
              appointments={appointments.filter((apt) => isSameDay(new Date(apt.scheduledAt), currentDate))}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div
            className="w-full max-w-lg rounded-lg border shadow-xl overflow-hidden"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
            }}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--st-card-border)' }}>
              <div className="flex items-center gap-2 text-[var(--st-primary)]">
                <Ban size={18} />
                <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>Bloquear Horário</h3>
              </div>
              <button onClick={() => setBlockModalOpen(false)} className="p-1 rounded-md hover:bg-black/5 opacity-55">
                <X size={16} />
              </button>
            </div>
            <div className="p-5">
              <BlockFormModal
                defaultDentistId={defaultBlockDentistId}
                defaultDate={currentDate}
                dentists={dentists}
                onSuccess={(message) => {
                  setBlockModalOpen(false);
                  setSuccessMessage(message);
                  fetchCalendarData();
                }}
                onCancel={() => setBlockModalOpen(false)}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function DayView({
  day,
  appointments,
  blocks,
  onSelect,
  onSelectBlock,
}: {
  day: Date;
  appointments: CalendarAppointment[];
  blocks: CalendarBlock[];
  onSelect: (apt: CalendarAppointment) => void;
  onSelectBlock: (block: CalendarBlock) => void;
}) {
  return (
    <div className="flex">
      <div className="w-16 shrink-0 border-r" style={{ borderColor: 'var(--st-card-border)' }}>
        {HOURS.map((hour) => (
          <div
            key={hour}
            className="h-16 text-[10px] opacity-40 pr-2 text-right pt-1 border-b"
            style={{ borderColor: 'var(--st-card-border)' }}
          >
            {String(hour).padStart(2, '0')}:00
          </div>
        ))}
      </div>
      <div className="flex-1 relative">
        {HOURS.map((hour) => (
          <div
            key={hour}
            className="h-16 border-b"
            style={{ borderColor: 'var(--st-card-border)' }}
          />
        ))}
        {blocks.map((block) => {
          const { top, height } = getBlockPositionOnDay(block, day);
          return (
            <button
              key={block.id}
              onClick={() => onSelectBlock(block)}
              className={`absolute left-2 right-[55%] rounded-md border px-2 py-1 text-left text-xs overflow-hidden opacity-90 ${BLOCK_STYLE}`}
              style={{ top: `${top}px`, height: `${height}px`, backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(0,0,0,0.04) 4px, rgba(0,0,0,0.04) 8px)' }}
            >
              <p className="font-semibold truncate flex items-center gap-1">
                <Ban size={10} /> Bloqueado
              </p>
              <p className="truncate text-slate-700 dark:text-slate-300">
                {block.reason || 'Sem motivo informado'}
              </p>
            </button>
          );
        })}
        {appointments.map((apt) => {
          const start = new Date(apt.scheduledAt);
          const top = ((start.getHours() - 7) * 60 + start.getMinutes()) * (64 / 60);
          const height = Math.max(apt.durationMinutes * (64 / 60), 28);
          const colors = APPOINTMENT_STATUS_COLORS[apt.status] || APPOINTMENT_STATUS_COLORS.SCHEDULED;

          return (
            <button
              key={apt.id}
              onClick={() => onSelect(apt)}
              className={`absolute left-[52%] right-2 rounded-md border px-2 py-1 text-left text-xs overflow-hidden ${colors.bg} ${colors.border} ${colors.text}`}
              style={{ top: `${top}px`, height: `${height}px` }}
            >
              <p className="font-semibold truncate">{formatTime(apt.scheduledAt)} · {apt.patient.name}</p>
              <p className={`truncate ${colors.subtext}`}>{apt.procedureType}</p>
            </button>
          );
        })}
        {appointments.length === 0 && blocks.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center opacity-40 text-sm">
            <Calendar size={20} className="mr-2" />
            Sem agendamentos em {formatDayHeader(day)}
          </div>
        )}
      </div>
    </div>
  );
}

function WeekView({
  days,
  appointments,
  blocks,
  onSelect,
  onSelectBlock,
}: {
  days: Date[];
  appointments: CalendarAppointment[];
  blocks: CalendarBlock[];
  onSelect: (apt: CalendarAppointment) => void;
  onSelectBlock: (block: CalendarBlock) => void;
}) {
  return (
    <div className="grid grid-cols-7 divide-x" style={{ borderColor: 'var(--st-card-border)' }}>
      {days.map((day) => {
        const dayAppointments = appointments
          .filter((apt) => isSameDay(new Date(apt.scheduledAt), day))
          .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
        const dayBlocks = blocks.filter((block) => blockOverlapsDay(block, day));

        const isToday = isSameDay(day, new Date());

        return (
          <div key={day.toISOString()} className="min-h-[320px]">
            <div
              className={`px-2 py-2 text-center text-xs font-semibold border-b ${isToday ? 'bg-[var(--st-primary-light)] text-[var(--st-primary-hover)]' : ''}`}
              style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
            >
              {formatDayHeader(day)}
            </div>
            <div className="p-1 space-y-1">
              {dayBlocks.map((block) => (
                <button
                  key={block.id}
                  onClick={() => onSelectBlock(block)}
                  className={`w-full text-left rounded border px-1.5 py-1 text-[10px] leading-tight ${BLOCK_STYLE}`}
                >
                  <p className="font-semibold flex items-center gap-1">
                    <Ban size={9} /> Bloqueado
                  </p>
                  <p className="truncate text-slate-700 dark:text-slate-300">
                    {formatTime(block.startAt)} – {formatTime(block.endAt)}
                  </p>
                </button>
              ))}
              {dayAppointments.map((apt) => {
                const colors = APPOINTMENT_STATUS_COLORS[apt.status] || APPOINTMENT_STATUS_COLORS.SCHEDULED;
                return (
                  <button
                    key={apt.id}
                    onClick={() => onSelect(apt)}
                    className={`w-full text-left rounded border px-1.5 py-1 text-[10px] leading-tight ${colors.bg} ${colors.border} ${colors.text}`}
                  >
                    <p className="font-semibold">{formatTime(apt.scheduledAt)}</p>
                    <p className={`truncate ${colors.subtext}`}>{apt.patient.name}</p>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MonthView({
  days,
  currentMonth,
  appointments,
  onSelectDay,
  onSelect,
}: {
  days: Date[];
  currentMonth: number;
  appointments: CalendarAppointment[];
  onSelectDay: (day: Date) => void;
  onSelect: (apt: CalendarAppointment) => void;
}) {
  const weekdayHeaders = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  return (
    <div>
      <div className="grid grid-cols-7 border-b" style={{ borderColor: 'var(--st-card-border)' }}>
        {weekdayHeaders.map((label) => (
          <div key={label} className="py-2 text-center text-[11px] font-semibold opacity-40 uppercase">
            {label}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const dayAppointments = appointments.filter((apt) =>
            isSameDay(new Date(apt.scheduledAt), day),
          );
          const isCurrentMonth = day.getMonth() === currentMonth;
          const isToday = isSameDay(day, new Date());

          return (
            <div
              key={day.toISOString()}
              className={`min-h-[100px] border-b border-r p-1 ${!isCurrentMonth ? 'opacity-30' : ''}`}
              style={{ borderColor: 'var(--st-card-border)' }}
            >
              <button
                onClick={() => onSelectDay(day)}
                className={`w-6 h-6 rounded-full text-xs font-medium mb-1 ${isToday ? 'bg-[var(--st-primary)] text-white' : 'hover:bg-black/5'}`}
              >
                {day.getDate()}
              </button>
              <div className="space-y-0.5">
                {dayAppointments.slice(0, 3).map((apt) => {
                  const colors = APPOINTMENT_STATUS_COLORS[apt.status] || APPOINTMENT_STATUS_COLORS.SCHEDULED;
                  return (
                    <button
                      key={apt.id}
                      onClick={() => onSelect(apt)}
                      className={`w-full truncate text-left text-[9px] px-1 py-0.5 rounded border ${colors.bg} ${colors.border} ${colors.text}`}
                    >
                      {formatTime(apt.scheduledAt)} {apt.patient.name}
                    </button>
                  );
                })}
                {dayAppointments.length > 3 && (
                  <p className="text-[9px] opacity-50 px-1">+{dayAppointments.length - 3} mais</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BlockDetailModal({
  block,
  canRemove,
  deleteLoading,
  onDelete,
  onClose,
}: {
  block: CalendarBlock;
  canRemove: boolean;
  deleteLoading: boolean;
  onDelete: () => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div
        className="w-full max-w-md rounded-lg border shadow-xl overflow-hidden"
        style={{
          backgroundColor: 'var(--st-card-bg)',
          borderColor: 'var(--st-card-border)',
        }}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--st-card-border)' }}>
          <h3 className="font-semibold flex items-center gap-2" style={{ color: 'var(--st-header-color)' }}>
            <Ban size={16} className="opacity-60" />
            Horário Bloqueado
          </h3>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-black/5 opacity-55">
            <X size={16} />
          </button>
        </div>
        <div className="p-5 space-y-3 text-sm">
          <p className="flex items-center gap-2">
            <Clock size={14} className="opacity-40" />
            {new Date(block.startAt).toLocaleString('pt-BR')} — {new Date(block.endAt).toLocaleString('pt-BR')}
          </p>
          <p className="flex items-center gap-2">
            <Stethoscope size={14} className="opacity-40" />
            {block.dentist.name}
          </p>
          <p><strong>Motivo:</strong> {block.reason || 'Não informado'}</p>
          <p className="text-xs opacity-50">Registrado por {block.createdBy.name}</p>
        </div>
        {canRemove && (
          <div className="px-5 py-4 border-t flex justify-end" style={{ borderColor: 'var(--st-card-border)' }}>
            <Button variant="destructive" size="sm" onClick={onDelete} disabled={deleteLoading}>
              {deleteLoading ? (
                <Loader2 className="animate-spin" size={14} />
              ) : (
                <>
                  <Trash2 size={14} />
                  Remover bloqueio
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function AppointmentDetailModal({
  appointment,
  onClose,
}: {
  appointment: CalendarAppointment;
  onClose: () => void;
}) {
  const colors = APPOINTMENT_STATUS_COLORS[appointment.status] || APPOINTMENT_STATUS_COLORS.SCHEDULED;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div
        className="w-full max-w-md rounded-lg border shadow-xl overflow-hidden"
        style={{
          backgroundColor: 'var(--st-card-bg)',
          borderColor: 'var(--st-card-border)',
        }}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--st-card-border)' }}>
          <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>Detalhes do Agendamento</h3>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-black/5 opacity-55">
            <X size={16} />
          </button>
        </div>
        <div className="p-5 space-y-3 text-sm">
          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${colors.bg} ${colors.border} ${colors.text}`}>
            {APPOINTMENT_STATUS_LABELS[appointment.status] || appointment.status}
          </span>
          <p className="flex items-center gap-2">
            <Clock size={14} className="opacity-40" />
            {new Date(appointment.scheduledAt).toLocaleString('pt-BR')} ({appointment.durationMinutes} min)
          </p>
          <p className="flex items-center gap-2">
            <User size={14} className="opacity-40" />
            {appointment.patient.name}
          </p>
          <p className="flex items-center gap-2">
            <Stethoscope size={14} className="opacity-40" />
            {appointment.dentist.name}
          </p>
          <p><strong>Procedimento:</strong> {appointment.procedureType}</p>
        </div>
      </div>
    </div>
  );
}
