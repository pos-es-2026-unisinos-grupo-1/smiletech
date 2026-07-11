import { Clock, Stethoscope, User, X } from 'lucide-react';
import type { AppointmentDetailModalProps } from '../types';
import { APPOINTMENT_STATUS_COLORS, APPOINTMENT_STATUS_LABELS } from '../calendar-utils';

export function AppointmentDetailModal({ appointment, onClose }: AppointmentDetailModalProps) {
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
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: 'var(--st-card-border)' }}
        >
          <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>
            Detalhes do Agendamento
          </h3>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-black/5 opacity-55">
            <X size={16} />
          </button>
        </div>
        <div className="p-5 space-y-3 text-sm">
          <span
            className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${colors.bg} ${colors.border} ${colors.text}`}
          >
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
          <p>
            <strong>Procedimento:</strong> {appointment.procedureType}
          </p>
        </div>
      </div>
    </div>
  );
}
