export interface DentistOption {
  id: string;
  name: string;
}

export interface AffectedAppointment {
  id: string;
  scheduledAt: string;
  patientName: string;
  procedureType: string;
}

export interface BlockFormModalProps {
  defaultDentistId?: string;
  defaultDate?: Date;
  dentists: DentistOption[];
  onSuccess: (message: string) => void;
  onCancel: () => void;
}
