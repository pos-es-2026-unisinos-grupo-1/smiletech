export class CreateScheduleBlockDto {
  dentistId?: string;
  startAt: string;
  endAt: string;
  reason?: string;
  confirmExistingAppointments?: boolean;
}
