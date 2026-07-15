import type { AppointmentStatus } from '../types';

const appointmentIconColors: Record<AppointmentStatus, string> = {
  Confirmado: '#ecfdf5',
  Agendado: '#eff6ff',
  Atendido: '#f1f5f9',
  Cancelado: '#fef2f2',
  Aguardando: '#fff7ed',
  'Em atendimento': '#ecfdf5',
};

export function getAppointmentIconColor(status: AppointmentStatus) {
  return appointmentIconColors[status];
}

export function getAppointmentEmoji(status: AppointmentStatus) {
  if (status === 'Aguardando') return '⏳';
  if (status === 'Em atendimento') return '🩺';
  if (status === 'Atendido' || status === 'Cancelado') return '📅';
  return '🦷';
}
