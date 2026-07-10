import { Ban } from 'lucide-react';
import type { WeekViewProps } from '../types';
import { APPOINTMENT_STATUS_COLORS, formatDayHeader, formatTime, isSameDay } from '../calendar-utils';
import { BLOCK_STYLE, blockOverlapsDay } from './constants';

export function WeekView({
  days,
  appointments,
  blocks,
  onSelect,
  onSelectBlock,
}: WeekViewProps) {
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
