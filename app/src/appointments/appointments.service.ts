import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { formatLocalDate, formatLocalDateTime, parseLocalDateTime } from '../common/local-date-time';
import { DatabaseService } from '../database/database.service';
import { DentistsService } from '../dentists/dentists.service';
import { PatientsRepository } from '../patients/patients.repository';
import {
  Appointment,
  AppointmentFilters,
  AppointmentsRepository,
} from './appointments.repository';
import { AppointmentScheduler } from './domain/appointment-scheduler';

export interface CreateAppointmentInput {
  dentistId: number;
  patientId: number;
  /** YYYY-MM-DDTHH:mm, hora local da clínica. */
  startsAt: string;
  notes?: string;
}

@Injectable()
export class AppointmentsService {
  private readonly scheduler = AppointmentScheduler.forNewTime();

  constructor(
    private readonly appointments: AppointmentsRepository,
    private readonly dentists: DentistsService,
    private readonly patients: PatientsRepository,
    private readonly database: DatabaseService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** Agenda aplicando RN-01 a RN-04. Lança SchedulingError quando uma regra de horário falha. */
  create(input: CreateAppointmentInput): Appointment {
    this.dentists.getOrFail(input.dentistId);
    if (!this.patients.findById(input.patientId)) {
      throw new NotFoundException('Paciente não encontrado.');
    }

    const scheduledAt = parseLocalDateTime(input.startsAt) as Date;
    const now = this.clock.now();

    // Checar conflito e gravar na mesma transação evita duas consultas no mesmo horário.
    return this.database.transaction(() => {
      const plan = this.scheduler.plan({
        scheduledAt,
        now,
        weeklySchedule: this.dentists.workingHoursOf(input.dentistId),
        appointments: this.appointments.findBookedOnDay(
          input.dentistId,
          formatLocalDate(scheduledAt),
        ),
      });

      return this.appointments.insert({
        dentistId: input.dentistId,
        patientId: input.patientId,
        startsAt: input.startsAt,
        durationMinutes: plan.durationMinutes,
        status: 'SCHEDULED',
        notes: input.notes ?? null,
        now: formatLocalDateTime(now),
      });
    });
  }

  /** Cancela aplicando RN-06. O horário volta a ficar livre (RN-07). */
  cancel(id: number, reason: string): Appointment {
    const now = this.clock.now();

    return this.database.transaction(() => {
      const appointment = this.appointments.findById(id);
      if (!appointment) {
        throw new NotFoundException('Consulta não encontrada.');
      }
      if (appointment.status === 'CANCELLED') {
        throw new ConflictException('A consulta já está cancelada.');
      }
      if ((parseLocalDateTime(appointment.startsAt) as Date) <= now) {
        throw new ConflictException('Não é possível cancelar uma consulta cujo horário já passou.');
      }
      return this.appointments.cancel(id, reason, formatLocalDateTime(now));
    });
  }

  list(filters: AppointmentFilters = {}): Appointment[] {
    return this.appointments.list(filters);
  }
}
