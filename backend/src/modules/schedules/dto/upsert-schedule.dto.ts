export class ScheduleDayDto {
  dayOfWeek: number;
  enabled: boolean;
  startTime?: string;
  endTime?: string;
  slotIntervalMinutes?: number;
}

export class UpsertScheduleDto {
  days: ScheduleDayDto[];
}
