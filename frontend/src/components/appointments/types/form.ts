import type { Appointment } from './appointment';

export interface Patient {
  id: string;
  name: string;
}

export interface Dentist {
  id: string;
  name: string;
}

export interface AvailableSlotsResponse {
  slots: string[];
  slotIntervalMinutes: number;
  message?: string;
}

export interface AppointmentFormProps {
  appointment?: Appointment;
  lockedDentistId?: string;
  onSuccess: (message: string) => void;
  onCancel: () => void;
}
