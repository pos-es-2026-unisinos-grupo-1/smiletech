import { Period } from '../period';
import { WorkingDay, WorkingHours } from '../working-day';

export interface ScheduleBlockSnapshot {
  startAt: Date;
  endAt: Date;
}

export interface BookedAppointment {
  id: string;
  scheduledAt: Date;
  durationMinutes: number;
  status: string;
  patientName?: string;
}

export interface SchedulingRequest {
  scheduledAt: Date;
  now: Date;
  forceConflict?: boolean;
  weeklySchedule: WorkingHours[];
  blocks: ScheduleBlockSnapshot[];
  appointments: BookedAppointment[];
}

export interface SchedulingContext {
  request: SchedulingRequest;
  workingDay?: WorkingDay;
  period: Period;
}

export interface SchedulingRule {
  check(context: SchedulingContext): void;
}
