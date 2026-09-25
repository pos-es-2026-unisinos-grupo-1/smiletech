import { Period } from './period';
import { FutureTimeRule } from './rules/future-time.rule';
import { NoConflictRule } from './rules/no-conflict.rule';
import { NotBlockedRule } from './rules/not-blocked.rule';
import {
  SchedulingContext,
  SchedulingRequest,
  SchedulingRule,
} from './rules/scheduling-rule';
import { WithinScheduleRule } from './rules/within-schedule.rule';
import { SchedulingError } from './scheduling-errors';
import { WorkingDay } from './working-day';

const DEFAULT_DURATION_MINUTES = 30;

export interface SchedulingPlan {
  period: Period;
  durationMinutes: number;
}

export class AppointmentScheduler {
  constructor(private readonly rules: readonly SchedulingRule[]) {}

  static forNewTime(): AppointmentScheduler {
    return new AppointmentScheduler([
      new FutureTimeRule(),
      new WithinScheduleRule(),
      new NotBlockedRule(),
      new NoConflictRule(),
    ]);
  }

  static forUnchangedTime(): AppointmentScheduler {
    return new AppointmentScheduler([
      new WithinScheduleRule(),
      new NotBlockedRule(),
      new NoConflictRule(),
    ]);
  }

  plan(request: SchedulingRequest): SchedulingPlan {
    const context = this.buildContext(request);
    this.rules.forEach((rule) => rule.check(context));
    return {
      period: context.period,
      durationMinutes:
        context.workingDay?.slotIntervalMinutes ?? DEFAULT_DURATION_MINUTES,
    };
  }

  isAvailable(request: SchedulingRequest): boolean {
    try {
      this.plan({ ...request, forceConflict: false });
      return true;
    } catch (error) {
      if (error instanceof SchedulingError) {
        return false;
      }
      throw error;
    }
  }

  private buildContext(request: SchedulingRequest): SchedulingContext {
    const hours = request.weeklySchedule.find(
      (schedule) => schedule.dayOfWeek === request.scheduledAt.getDay(),
    );
    const workingDay = hours ? WorkingDay.from(hours) : undefined;
    const period = workingDay
      ? workingDay.periodStartingAt(request.scheduledAt)
      : Period.fromDuration(request.scheduledAt, DEFAULT_DURATION_MINUTES);

    return { request, workingDay, period };
  }
}
