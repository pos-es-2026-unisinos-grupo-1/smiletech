import { occupiesSchedule } from '../appointment-status';
import { Period } from '../period';
import { AppointmentConflictError } from '../scheduling-errors';
import { SchedulingContext, SchedulingRule } from './scheduling-rule';

export class NoConflictRule implements SchedulingRule {
  check({ request, period }: SchedulingContext): void {
    if (request.forceConflict) {
      return;
    }

    const conflicts = request.appointments.filter(
      (appointment) =>
        occupiesSchedule(appointment.status) &&
        Period.fromDuration(
          appointment.scheduledAt,
          appointment.durationMinutes,
        ).overlaps(period),
    );

    if (conflicts.length > 0) {
      throw new AppointmentConflictError(conflicts);
    }
  }
}
