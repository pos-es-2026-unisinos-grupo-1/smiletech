import { Ban, Bell, Calendar, Clock, Edit2, Loader2, Stethoscope, User } from 'lucide-react';
import type { AppointmentTableProps } from '../types';
import { formatDateTime } from '../utils/list-utils';

const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: 'Agendado',
  CONFIRMED: 'Confirmado',
  ATTENDED: 'Atendido',
  CANCELLED: 'Cancelado',
};

const STATUS_COLORS: Record<string, string> = {
  SCHEDULED: 'bg-sky-100 text-sky-800 dark:bg-sky-950/30 dark:text-sky-300',
  CONFIRMED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300',
  ATTENDED: 'bg-violet-100 text-violet-800 dark:bg-violet-950/30 dark:text-violet-300',
  CANCELLED: 'bg-gray-100 text-gray-600 dark:bg-gray-800/30 dark:text-gray-400',
};

function canModify(status: string) {
  return status === 'SCHEDULED' || status === 'CONFIRMED';
}

export function AppointmentTable({
  appointments,
  isDentist,
  onEdit,
  onCancel,
  onNotify,
  notifyingAppointmentId,
}: AppointmentTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr
            className="border-b text-[11px] uppercase tracking-wider font-semibold opacity-40"
            style={{ borderColor: 'var(--st-card-border)' }}
          >
            <th className="py-3 px-5">Data/Hora</th>
            <th className="py-3 px-4">Paciente</th>
            {!isDentist && <th className="py-3 px-4">Dentista</th>}
            <th className="py-3 px-4">Procedimento</th>
            <th className="py-3 px-4">Status</th>
            <th className="py-3 px-5 text-right">Ações</th>
          </tr>
        </thead>
        <tbody className="text-sm">
          {appointments.map((apt) => (
            <tr
              key={apt.id}
              className="border-b last:border-b-0 hover:bg-black/[0.01] transition-colors"
              style={{ borderColor: 'var(--st-card-border)' }}
            >
              <td className="py-3 px-5">
                <span
                  className="flex items-center gap-1.5 font-medium"
                  style={{ color: 'var(--st-header-color)' }}
                >
                  <Clock size={14} className="opacity-40" />
                  {formatDateTime(apt.scheduledAt)}
                </span>
                <span className="text-[11px] opacity-40">{apt.durationMinutes} min</span>
              </td>
              <td className="py-3 px-4">
                <span className="flex items-center gap-1.5">
                  <User size={14} className="opacity-40" />
                  {apt.patient.name}
                </span>
              </td>
              {!isDentist && (
                <td className="py-3 px-4 opacity-70">
                  <span className="flex items-center gap-1.5">
                    <Stethoscope size={14} className="opacity-40" />
                    {apt.dentist.name}
                  </span>
                </td>
              )}
              <td className="py-3 px-4 opacity-70">{apt.procedureType}</td>
              <td className="py-3 px-4">
                <span
                  className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[apt.status] || ''}`}
                >
                  {STATUS_LABELS[apt.status] || apt.status}
                </span>
              </td>
              <td className="py-3 px-5 text-right space-x-1 whitespace-nowrap">
                {canModify(apt.status) && (
                  <>
                    <button
                      onClick={() => onNotify(apt)}
                      disabled={notifyingAppointmentId === apt.id}
                      className="inline-flex items-center justify-center p-1.5 rounded-md hover:bg-black/5 text-teal-600 hover:text-teal-800 disabled:opacity-50 dark:hover:bg-white/5 transition-colors"
                      title="Enviar notificação ao paciente"
                      aria-label={`Enviar notificação para ${apt.patient.name}`}
                    >
                      {notifyingAppointmentId === apt.id ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <Bell size={15} />
                      )}
                    </button>
                    <button
                      onClick={() => onEdit(apt)}
                      className="inline-flex items-center justify-center p-1.5 rounded-md hover:bg-black/5 text-gray-500 hover:text-gray-800 dark:hover:bg-white/5 dark:text-gray-400 dark:hover:text-white transition-colors"
                      title="Reagendar"
                    >
                      <Edit2 size={15} />
                    </button>
                    <button
                      onClick={() => onCancel(apt)}
                      className="inline-flex items-center justify-center p-1.5 rounded-md hover:bg-black/5 text-red-500 hover:text-red-700 dark:hover:bg-white/5 transition-colors"
                      title="Cancelar"
                    >
                      <Ban size={15} />
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AppointmentTableLoading() {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-2 opacity-50">
      <Loader2 className="animate-spin" size={24} />
      <p className="text-sm">Carregando agendamentos...</p>
    </div>
  );
}

export function AppointmentTableEmpty() {
  return (
    <div className="text-center py-12 opacity-50 space-y-2">
      <Calendar size={40} className="mx-auto opacity-30" />
      <p className="text-sm font-medium">Nenhum agendamento encontrado.</p>
    </div>
  );
}
