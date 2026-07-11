export interface Appointment {
  id: string;
  scheduledAt: string;
  durationMinutes: number;
  procedureType: string;
  notes: string | null;
  status: string;
  cancelReason: string | null;
  patient: { id: string; name: string; phone: string | null };
  dentist: { id: string; name: string };
}
