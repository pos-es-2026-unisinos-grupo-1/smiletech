export type AppointmentStatus = 'Confirmado' | 'Agendado' | 'Atendido' | 'Cancelado' | 'Aguardando' | 'Em atendimento';

export type PaymentStatus = 'Em aberto' | 'Vencido' | 'Pago';

export interface Appointment {
  id: string;
  title: string;
  dentist: string;
  dateLabel: string;
  time: string;
  status: AppointmentStatus;
  group: 'upcoming' | 'history';
  clinicId: string;
  scheduledAt: string;
}

export interface Payment {
  id: string;
  title: string;
  amount: number;
  dueDate: string;
  status: PaymentStatus;
  installment?: string;
  pixCode?: string;
  boletoLine?: string;
}

export interface AnamnesisRecord {
  id: string;
  title: string;
  date: string;
  summary: string;
}

export interface PatientDocument {
  id: string;
  title: string;
  type: 'Exame' | 'Documento';
  date: string;
  icon: 'tooth' | 'folder' | 'camera' | 'clipboard';
}

export interface PatientProfile {
  name: string;
  cpf: string;
  birthDate: string;
  phone: string;
  email: string;
  address: string;
  biometricEnabled?: boolean;
  biometricDeviceName?: string | null;
}

export interface NewAppointmentDraft {
  dentist: string;
  date: string;
  time: string;
  procedure: string;
  notes: string;
}
