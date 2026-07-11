import type { MonthViewProps } from '../types';
import { APPOINTMENT_STATUS_COLORS, formatTime, isSameDay } from '../calendar-utils';

const WEEKDAY_HEADERS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function MonthView({
  days,
  currentMonth,
  appointments,
  onSelectDay,
  onSelect,
}: MonthViewProps) {
  return (
    <div>
      <div className="grid grid-cols-7 border-b" style={{ borderColor: 'var(--st-card-border)' }}>
        {WEEKDAY_HEADERS.map((label) => (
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
