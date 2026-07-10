import { Ban } from 'lucide-react';
import { APPOINTMENT_STATUS_COLORS, APPOINTMENT_STATUS_LABELS } from '../calendar-utils';
import { BLOCK_STYLE } from './constants';

export function CalendarLegend() {
  return (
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
  );
}
