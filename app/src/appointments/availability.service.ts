import { Inject, Injectable } from '@nestjs/common';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { formatLocalDate, formatLocalDateTime } from '../common/local-date-time';
import { DentistsService } from '../dentists/dentists.service';
import { AppointmentsRepository } from './appointments.repository';
import { AppointmentScheduler } from './domain/appointment-scheduler';
import { DayPeriod, periodOf } from './domain/day-period';
import { WorkingDay } from './domain/working-day';

@Injectable()
export class AvailabilityService {
  private readonly scheduler = AppointmentScheduler.forNewTime();

  constructor(
    private readonly dentists: DentistsService,
    private readonly appointments: AppointmentsRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** Horários livres do dentista no dia, opcionalmente só de um período. */
  availableSlots(dentistId: number, day: Date, period?: DayPeriod): string[] {
    this.dentists.getOrFail(dentistId);

    const weeklySchedule = this.dentists.workingHoursOf(dentistId);
    const hours = weeklySchedule.find((item) => item.dayOfWeek === day.getDay());
    if (!hours) {
      return [];
    }

    const appointments = this.appointments.findBookedOnDay(dentistId, formatLocalDate(day));
    const now = this.clock.now();

    return WorkingDay.from(hours)
      .slotStartsOn(day)
      .filter((start) => !period || periodOf(start) === period)
      .filter((scheduledAt) =>
        this.scheduler.isAvailable({ scheduledAt, now, weeklySchedule, appointments }),
      )
      .map(formatLocalDateTime);
  }
}
