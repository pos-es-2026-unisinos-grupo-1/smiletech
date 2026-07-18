import type { ReactNode } from 'react';
import type { Appointment } from './appointment';

export interface AppointmentModalProps {
  title: string;
  icon: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

export interface CancelAppointmentModalProps {
  appointment: Appointment;
  cancelReason: string;
  error: string | null;
  loading: boolean;
  onCancelReasonChange: (value: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}

export interface AppointmentFiltersProps {
  startDate: string;
  endDate: string;
  dentistFilter: string;
  statusFilter: string;
  isDentist: boolean;
  dentists: { id: string; name: string }[];
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onDentistFilterChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
}

export interface AppointmentTableProps {
  appointments: Appointment[];
  isDentist: boolean;
  onEdit: (appointment: Appointment) => void;
  onCancel: (appointment: Appointment) => void;
  onNotify: (appointment: Appointment) => void;
  notifyingAppointmentId: string | null;
}
