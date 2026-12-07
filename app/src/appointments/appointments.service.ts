import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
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

  /** Confirma uma consulta futura. Confirmar de novo devolve a consulta sem alterar. */
  confirm(id: number): Appointment {
    const now = this.clock.now();

    return this.database.transaction(() => {
      const appointment = this.appointments.findById(id);
      if (!appointment) {
        throw new NotFoundException('Consulta não encontrada.');
      }
      if (appointment.status === 'CANCELLED') {
        throw new ConflictException('Não é possível confirmar uma consulta cancelada.');
      }
      if (appointment.status === 'CONFIRMED') {
        return appointment;
      }
      if ((parseLocalDateTime(appointment.startsAt) as Date) <= now) {
        throw new UnprocessableEntityException(
          'Não é possível confirmar uma consulta em horário que já passou.',
        );
      }
      return this.appointments.markConfirmed(id, formatLocalDateTime(now));
    });
  }

  list(filters: AppointmentFilters = {}): Appointment[] {
    return this.appointments.list(filters);
  }
}
