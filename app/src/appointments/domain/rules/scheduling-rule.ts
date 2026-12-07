import { Period } from '../period';
import { WorkingDay, WorkingHours } from '../working-day';

export interface BookedAppointment {
  id: number;
  scheduledAt: Date;
  durationMinutes: number;
  status: string;
}

export interface SchedulingRequest {
  scheduledAt: Date;
  now: Date;
  weeklySchedule: WorkingHours[];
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
