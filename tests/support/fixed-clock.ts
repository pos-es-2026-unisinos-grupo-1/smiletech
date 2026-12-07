import { Clock } from '../../app/src/common/clock';
import { parseLocalDateTime } from '../../app/src/common/local-date-time';

/** Relógio de teste: a hora só muda quando o teste manda. */
export class FixedClock implements Clock {
  private current: Date;

  constructor(localDateTime = '2026-12-10T09:00') {
    this.current = FixedClock.parse(localDateTime);
  }

  now(): Date {
    return new Date(this.current);
  }

  set(localDateTime: string): void {
    this.current = FixedClock.parse(localDateTime);
  }

  private static parse(value: string): Date {
    const date = parseLocalDateTime(value);
    if (!date) {
      throw new Error(`Data e hora inválidas no teste: ${value}`);
    }
    return date;
  }
}
