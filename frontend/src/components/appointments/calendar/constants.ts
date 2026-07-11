import type { CalendarBlock } from '../types';
import { startOfDay } from '../calendar-utils';

export const HOURS = Array.from({ length: 14 }, (_, i) => i + 7);

export const BLOCK_STYLE =
  'bg-slate-100 border-slate-400 text-slate-900 dark:bg-slate-800/70 dark:border-slate-500 dark:text-slate-100';

export function blockOverlapsDay(block: CalendarBlock, day: Date) {
  const dayStart = startOfDay(day);
  const dayEnd = new Date(dayStart);
  dayEnd.setHours(23, 59, 59, 999);
  const start = new Date(block.startAt);
  const end = new Date(block.endAt);
  return start <= dayEnd && end >= dayStart;
}

export function getBlockPositionOnDay(block: CalendarBlock, day: Date) {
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
