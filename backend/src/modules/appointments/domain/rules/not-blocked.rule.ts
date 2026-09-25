import { Period } from '../period';
import { BlockedTimeError } from '../scheduling-errors';
import { SchedulingContext, SchedulingRule } from './scheduling-rule';

export class NotBlockedRule implements SchedulingRule {
  check({ request, period }: SchedulingContext): void {
    const blocked = request.blocks.some((block) =>
      new Period(block.startAt, block.endAt).overlaps(period),
    );

    if (blocked) {
      throw new BlockedTimeError();
    }
  }
}
