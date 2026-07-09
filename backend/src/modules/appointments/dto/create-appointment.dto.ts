export class CreateAppointmentDto {
  patientId: string;
  dentistId: string;
  scheduledAt: string;
  procedureType: string;
  notes?: string;
  forceConflict?: boolean;
}
