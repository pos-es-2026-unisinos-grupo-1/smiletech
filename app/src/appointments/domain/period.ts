const MS_PER_MINUTE = 60 * 1000;

export class Period {
  constructor(
    readonly start: Date,
    readonly end: Date,
  ) {
    if (end.getTime() <= start.getTime()) {
      throw new Error('O fim do período deve ser posterior ao início.');
    }
  }

  static fromDuration(start: Date, minutes: number): Period {
    return new Period(
      start,
      new Date(start.getTime() + minutes * MS_PER_MINUTE),
    );
  }

  overlaps(other: Period): boolean {
    return this.start < other.end && other.start < this.end;
  }
}
