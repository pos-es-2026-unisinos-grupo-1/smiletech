import type { AppointmentStatus } from '../types';

const appointmentIconColors: Record<AppointmentStatus, string> = {
  Confirmado: '#ecfdf5',
  Agendado: '#eff6ff',
  Atendido: '#f1f5f9',
  Cancelado: '#fef2f2',
};

export function getAppointmentIconColor(status: AppointmentStatus) {
  return appointmentIconColors[status];
}

export function getAppointmentEmoji(status: AppointmentStatus) {
  if (status === 'Atendido' || status === 'Cancelado') return '📅';
  return '🦷';
}
