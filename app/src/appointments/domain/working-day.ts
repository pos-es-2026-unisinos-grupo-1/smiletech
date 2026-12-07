import { Period } from './period';

export interface WorkingHours {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotIntervalMinutes: number;
}

function parseTime(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

export class WorkingDay {
  private readonly startMinutes: number;
  private readonly endMinutes: number;

  private constructor(
    readonly dayOfWeek: number,
    readonly slotIntervalMinutes: number,
    startTime: string,
    endTime: string,
  ) {
    this.startMinutes = parseTime(startTime);
    this.endMinutes = parseTime(endTime);
  }

  static from(hours: WorkingHours): WorkingDay {
    return new WorkingDay(
      hours.dayOfWeek,
      hours.slotIntervalMinutes,
      hours.startTime,
      hours.endTime,
    );
  }

  periodStartingAt(start: Date): Period {
    return Period.fromDuration(start, this.slotIntervalMinutes);
  }

  accepts(start: Date): boolean {
    const minutes = minutesOfDay(start);
    return (
      start.getDay() === this.dayOfWeek &&
      start.getSeconds() === 0 &&
      start.getMilliseconds() === 0 &&
      minutes >= this.startMinutes &&
      // A consulta inteira precisa caber no expediente (RN-02). No backend de origem bastava
      // começar antes do fim; aqui a regra foi corrigida depois da revisão do PR #51.
      minutes + this.slotIntervalMinutes <= this.endMinutes &&
      (minutes - this.startMinutes) % this.slotIntervalMinutes === 0
    );
  }

  slotStartsOn(day: Date): Date[] {
    const starts: Date[] = [];
    for (
      let minutes = this.startMinutes;
      minutes + this.slotIntervalMinutes <= this.endMinutes;
      minutes += this.slotIntervalMinutes
    ) {
      starts.push(
        new Date(
          day.getFullYear(),
          day.getMonth(),
          day.getDate(),
          Math.floor(minutes / 60),
          minutes % 60,
        ),
      );
    }
    return starts;
  }
}
