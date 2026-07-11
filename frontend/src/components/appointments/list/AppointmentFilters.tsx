import type { AppointmentFiltersProps } from '../types';

const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: 'Agendado',
  CONFIRMED: 'Confirmado',
  ATTENDED: 'Atendido',
  CANCELLED: 'Cancelado',
};

export function AppointmentFilters({
  startDate,
  endDate,
  dentistFilter,
  statusFilter,
  isDentist,
  dentists,
  onStartDateChange,
  onEndDateChange,
  onDentistFilterChange,
  onStatusFilterChange,
}: AppointmentFiltersProps) {
  return (
    <div
      className="p-4 rounded-lg border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      style={{
        backgroundColor: 'var(--st-card-bg)',
        borderColor: 'var(--st-card-border)',
        boxShadow: 'var(--st-card-shadow)',
      }}
    >
      <div>
        <label className="text-xs font-medium opacity-50 block mb-1">Data início</label>
        <input
          type="date"
          value={startDate}
          onChange={(e) => onStartDateChange(e.target.value)}
          className="w-full text-sm px-3 py-2 rounded-md border bg-transparent"
          style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
        />
      </div>
      <div>
        <label className="text-xs font-medium opacity-50 block mb-1">Data fim</label>
        <input
          type="date"
          value={endDate}
          onChange={(e) => onEndDateChange(e.target.value)}
          className="w-full text-sm px-3 py-2 rounded-md border bg-transparent"
          style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
        />
      </div>
      {!isDentist && (
        <div>
          <label className="text-xs font-medium opacity-50 block mb-1">Dentista</label>
          <select
            value={dentistFilter}
            onChange={(e) => onDentistFilterChange(e.target.value)}
            className="w-full text-sm px-3 py-2 rounded-md border bg-transparent"
            style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
          >
            <option value="">Todos</option>
            {dentists.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className={isDentist ? 'sm:col-span-2' : ''}>
        <label className="text-xs font-medium opacity-50 block mb-1">Status</label>
        <select
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          className="w-full text-sm px-3 py-2 rounded-md border bg-transparent"
          style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
        >
          <option value="">Todos</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
