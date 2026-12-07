import { Period } from './period';
import { FutureTimeRule } from './rules/future-time.rule';
import { NoConflictRule } from './rules/no-conflict.rule';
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

/**
 * Aplica as regras de agendamento em ordem. Copiado e adaptado de
 * backend/src/modules/appointments/domain (ADR 0001): sem bloqueio de agenda
 * e sem "forçar encaixe", que estão fora do escopo deste projeto.
 */
export class AppointmentScheduler {
  constructor(private readonly rules: readonly SchedulingRule[]) {}

  static forNewTime(): AppointmentScheduler {
    return new AppointmentScheduler([
      new FutureTimeRule(),
      new WithinScheduleRule(),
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
      this.plan(request);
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
