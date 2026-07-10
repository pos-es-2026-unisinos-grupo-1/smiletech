import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CalendarControlsProps {
  isDentist: boolean;
  viewAllClinic: boolean;
  dentistFilter: string;
  dentists: { id: string; name: string }[];
  userName?: string;
  onNavigate: (direction: -1 | 1) => void;
  onGoToday: () => void;
  onViewAllClinicChange: (value: boolean) => void;
  onDentistFilterChange: (value: string) => void;
}

export function CalendarControls({
  isDentist,
  viewAllClinic,
  dentistFilter,
  dentists,
  userName,
  onNavigate,
  onGoToday,
  onViewAllClinicChange,
  onDentistFilterChange,
}: CalendarControlsProps) {
  return (
    <div
      className="p-4 rounded-lg border flex flex-col sm:flex-row sm:items-center gap-4"
      style={{
        backgroundColor: 'var(--st-card-bg)',
        borderColor: 'var(--st-card-border)',
        boxShadow: 'var(--st-card-shadow)',
      }}
    >
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" onClick={() => onNavigate(-1)}>
          <ChevronLeft size={16} />
        </Button>
        <Button variant="outline" size="sm" onClick={onGoToday}>
          Hoje
        </Button>
        <Button variant="outline" size="icon" onClick={() => onNavigate(1)}>
          <ChevronRight size={16} />
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
        {isDentist && (
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={viewAllClinic}
              onChange={(e) => onViewAllClinicChange(e.target.checked)}
              className="rounded"
            />
            Ver clínica inteira
          </label>
        )}

        {(!isDentist || viewAllClinic) && (
          <select
            value={dentistFilter}
            onChange={(e) => onDentistFilterChange(e.target.value)}
            className="text-sm px-3 py-2 rounded-md border bg-transparent"
            style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
          >
            <option value="">Todos os dentistas</option>
            {dentists.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        )}

        {isDentist && !viewAllClinic && (
          <span className="text-sm opacity-60">Exibindo: {userName || 'Minha agenda'}</span>
        )}
      </div>
    </div>
  );
}
