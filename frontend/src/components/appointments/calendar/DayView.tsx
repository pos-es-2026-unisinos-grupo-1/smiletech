import { Calendar, Ban } from 'lucide-react';
import type { DayViewProps } from '../types';
import { APPOINTMENT_STATUS_COLORS, formatDayHeader, formatTime } from '../calendar-utils';
import { BLOCK_STYLE, HOURS, getBlockPositionOnDay } from './constants';

export function DayView({
  day,
  appointments,
  blocks,
  onSelect,
  onSelectBlock,
}: DayViewProps) {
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
              style={{
                top: `${top}px`,
                height: `${height}px`,
                backgroundImage:
                  'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(0,0,0,0.04) 4px, rgba(0,0,0,0.04) 8px)',
              }}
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
              <p className="font-semibold truncate">
                {formatTime(apt.scheduledAt)} · {apt.patient.name}
              </p>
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
