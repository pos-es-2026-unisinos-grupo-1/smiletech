import { PastTimeError } from '../scheduling-errors';
import { SchedulingContext, SchedulingRule } from './scheduling-rule';

export class FutureTimeRule implements SchedulingRule {
  check({ request, period }: SchedulingContext): void {
    if (period.start <= request.now) {
      throw new PastTimeError();
    }
  }
}
