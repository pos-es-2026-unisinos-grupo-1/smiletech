export const APPOINTMENT_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: 'Agendado',
  CONFIRMED: 'Confirmado',
  ATTENDED: 'Atendido',
  CANCELLED: 'Cancelado',
};

export const APPOINTMENT_STATUS_COLORS: Record<string, { bg: string; border: string; text: string; subtext: string; dot: string }> = {
  SCHEDULED: {
    bg: 'bg-sky-50 dark:bg-sky-950/60',
    border: 'border-sky-400 dark:border-sky-500',
    text: 'text-sky-950 dark:text-sky-50',
    subtext: 'text-sky-800 dark:text-sky-200',
    dot: 'bg-sky-600 dark:bg-sky-300',
  },
  CONFIRMED: {
    bg: 'bg-emerald-50 dark:bg-emerald-950/60',
    border: 'border-emerald-400 dark:border-emerald-500',
    text: 'text-emerald-950 dark:text-emerald-50',
    subtext: 'text-emerald-800 dark:text-emerald-200',
    dot: 'bg-emerald-600 dark:bg-emerald-300',
  },
  ATTENDED: {
    bg: 'bg-violet-50 dark:bg-violet-950/60',
    border: 'border-violet-400 dark:border-violet-500',
    text: 'text-violet-950 dark:text-violet-50',
    subtext: 'text-violet-800 dark:text-violet-200',
    dot: 'bg-violet-600 dark:bg-violet-300',
  },
  CANCELLED: {
    bg: 'bg-gray-100 dark:bg-gray-800/60',
    border: 'border-gray-400 dark:border-gray-500',
    text: 'text-gray-800 dark:text-gray-100',
    subtext: 'text-gray-700 dark:text-gray-300',
    dot: 'bg-gray-500 dark:bg-gray-300',
  },
};

export interface CalendarBlock {
  id: string;
  startAt: string;
  endAt: string;
  reason: string | null;
  dentist: { id: string; name: string };
  createdBy: { id: string; name: string };
}

export interface CalendarAppointment {
  id: string;
  scheduledAt: string;
  durationMinutes: number;
  procedureType: string;
  status: string;
  patient: { id: string; name: string };
  dentist: { id: string; name: string };
}

export type CalendarView = 'day' | 'week' | 'month';

export function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function startOfWeek(date: Date) {
  const d = startOfDay(date);
  const day = d.getDay();
  d.setDate(d.getDate() - day);
  return d;
}

export function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

export function getRangeForView(view: CalendarView, anchor: Date) {
  if (view === 'day') {
    const start = startOfDay(anchor);
    const end = new Date(start);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  if (view === 'week') {
    const start = startOfWeek(anchor);
    const end = addDays(start, 6);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  const start = startOfMonth(anchor);
  const monthEnd = endOfMonth(anchor);
  const gridStart = startOfWeek(start);
  const gridEnd = addDays(startOfWeek(monthEnd), 6);
  gridEnd.setHours(23, 59, 59, 999);
  return { start: gridStart, end: gridEnd };
}

export function toDateInput(date: Date) {
  return date.toISOString().split('T')[0];
}

export function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDayHeader(date: Date) {
  return date.toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
}

export function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function getStoredUser() {
  const raw = localStorage.getItem('smiletech_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as { id?: string; role?: string; name?: string };
  } catch {
    return null;
  }
}
