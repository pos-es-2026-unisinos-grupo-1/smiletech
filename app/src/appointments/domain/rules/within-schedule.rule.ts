import {
  OutsideScheduleError,
  ScheduleNotConfiguredError,
} from '../scheduling-errors';
import { SchedulingContext, SchedulingRule } from './scheduling-rule';

export class WithinScheduleRule implements SchedulingRule {
  check({ request, workingDay, period }: SchedulingContext): void {
    if (request.weeklySchedule.length === 0) {
      throw new ScheduleNotConfiguredError();
    }
    if (!workingDay?.accepts(period.start)) {
      throw new OutsideScheduleError();
    }
  }
}
