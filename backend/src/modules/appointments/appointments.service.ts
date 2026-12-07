import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { Prisma } from '@prisma/client';
import { Clock } from './providers/clock.provider';
import {
  AppointmentScheduler,
  SchedulingPlan,
} from './domain/appointment-scheduler';
import { SchedulingRequest } from './domain/rules/scheduling-rule';
import {
  AppointmentConflictError,
  SchedulingError,
} from './domain/scheduling-errors';
import { WorkingDay } from './domain/working-day';
import { DistributedLockService } from '../../infrastructure/redis/distributed-lock.service';
import { RabbitMqService } from '../../infrastructure/messaging/rabbitmq.service';
import {
  APPOINTMENT_EVENT_SCHEMA_VERSION,
  APPOINTMENT_SCHEDULED_EVENT_TYPE,
} from '../../infrastructure/messaging/appointment-events.contract';

type SchedulingData = Omit<SchedulingRequest, 'scheduledAt' | 'forceConflict'>;

@Injectable()
export class AppointmentsService {
  private readonly newTimeScheduler = AppointmentScheduler.forNewTime();
  private readonly unchangedTimeScheduler =
    AppointmentScheduler.forUnchangedTime();

  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: Clock,
    private readonly distributedLock: DistributedLockService,
    private readonly rabbitMq: RabbitMqService,
  ) {}

  async findAll(
    clinicId: string,
    filters: {
      startDate?: string;
      endDate?: string;
      dentistId?: string;
      status?: string;
    },
  ) {
    const where: Prisma.AppointmentWhereInput = { clinicId };

    if (filters.dentistId) {
      where.dentistId = filters.dentistId;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.startDate || filters.endDate) {
      where.scheduledAt = {};
      if (filters.startDate) {
        where.scheduledAt.gte = new Date(`${filters.startDate}T00:00:00`);
      }
      if (filters.endDate) {
        where.scheduledAt.lte = new Date(`${filters.endDate}T23:59:59.999`);
      }
    }

    return this.prisma.appointment.findMany({
      where,
      include: this.defaultInclude(),
      orderBy: { scheduledAt: 'asc' },
    });
  }

  async findOne(clinicId: string, id: string, role?: string, userId?: string) {
    const appointment = await this.prisma.appointment.findFirst({
      where: { id, clinicId },
      include: this.defaultInclude(),
    });

    if (!appointment) {
      throw new NotFoundException('Agendamento não encontrado.');
    }

    this.assertOwnAppointment(role, userId, appointment.dentistId);

    return appointment;
  }

  async queueNotification(
    clinicId: string,
    appointmentId: string,
    role?: string,
    userId?: string,
  ) {
    const appointment = await this.findOne(
      clinicId,
      appointmentId,
      role,
      userId,
    );

    if (
      appointment.status !== 'SCHEDULED' &&
      appointment.status !== 'CONFIRMED'
    ) {
      throw new BadRequestException(
        'Só é possível notificar consultas agendadas ou confirmadas.',
      );
    }

    const pending = await this.prisma.appointmentNotification.findFirst({
      where: { appointmentId, consumedAt: null },
    });

    if (pending) {
      throw new ConflictException(
        'Já existe uma notificação pendente para este agendamento.',
      );
    }

    return this.prisma.appointmentNotification.create({
      data: { appointmentId },
    });
  }

  async listDentists(clinicId: string) {
    return this.prisma.user.findMany({
      where: {
        active: true,
        role: { in: ['DENTIST', 'ADMIN'] },
        clinics: { some: { id: clinicId } },
      },
      select: {
        id: true,
        name: true,
        role: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async findForCalendar(
    clinicId: string,
    userId: string,
    role: string,
    filters: {
      startDate: string;
      endDate: string;
      dentistId?: string;
      viewAll?: boolean;
    },
  ) {
    let dentistId = filters.dentistId;

    if (role === 'DENTIST' && !filters.viewAll) {
      dentistId = userId;
    }

    return this.findAll(clinicId, {
      startDate: filters.startDate,
      endDate: filters.endDate,
      dentistId,
    });
  }

  async getAvailableSlots(
    clinicId: string,
    dentistId: string,
    date: string,
    excludeAppointmentId?: string,
    role?: string,
    userId?: string,
  ) {
    if (!dentistId || !date) {
      throw new BadRequestException('Dentista e data são obrigatórios.');
    }

    this.assertOwnAppointment(role, userId, dentistId);

    const dayStart = this.parseStrictDateInput(date);
    if (!dayStart) {
      return this.emptyAvailableSlotsResponse(
        date,
        dentistId,
        'Data inválida.',
      );
    }

    await this.ensureDentist(clinicId, dentistId);

    const data = await this.loadSchedulingData(
      clinicId,
      dentistId,
      dayStart,
      excludeAppointmentId,
    );
    const daySchedule = data.weeklySchedule.find(
      (schedule) => schedule.dayOfWeek === dayStart.getDay(),
    );

    if (!daySchedule) {
      return {
        date,
        dentistId,
        slotIntervalMinutes: 30,
        slots: [] as string[],
        message: 'Dentista não atende neste dia.',
      };
    }

    const slots = WorkingDay.from(daySchedule)
      .slotStartsOn(dayStart)
      .filter((start) =>
        this.newTimeScheduler.isAvailable({ ...data, scheduledAt: start }),
      )
      .map((start) => this.formatTime(start));

    return {
      date,
      dentistId,
      slotIntervalMinutes: daySchedule.slotIntervalMinutes,
      slots,
      message:
        slots.length === 0
          ? 'Nenhum horário disponível para este dia.'
          : undefined,
    };
  }

  async create(
    clinicId: string,
    userId: string,
    role: string,
    dto: CreateAppointmentDto,
  ) {
    const dentistId = role === 'DENTIST' ? userId : dto.dentistId;
    const patient = await this.ensureActivePatient(clinicId, dto.patientId);
    const dentist = await this.ensureDentist(clinicId, dentistId);
    const scheduledAt = this.parseScheduledAt(dto.scheduledAt);

    if (!dto.procedureType?.trim()) {
      throw new BadRequestException('Tipo de procedimento é obrigatório.');
    }

    // Chave de exclusão mútua distribuída por clínica, dentista e data (YYYY-MM-DD):
    // serializa leituras/escritas concorrentes (check-then-act) entre réplicas do backend.
    const lockKey = this.distributedLock.buildAppointmentAgendaKey(
      clinicId,
      dentist.id,
      scheduledAt,
    );

    // Região Crítica Distribuída: validação de grade/conflito + persistência atômica
    // sob proteção do lock no Redis (mantendo forceConflict serializado para staff).
    const created = await this.distributedLock.withLock(lockKey, async () => {
      const { durationMinutes } = await this.planAppointment(
        this.newTimeScheduler,
        clinicId,
        dentist.id,
        scheduledAt,
        { forceConflict: dto.forceConflict },
      );

      return this.prisma.appointment.create({
        data: {
          clinicId,
          patientId: patient.id,
          dentistId: dentist.id,
          scheduledAt,
          durationMinutes,
          procedureType: dto.procedureType.trim(),
          notes: dto.notes?.trim() || null,
          status: 'SCHEDULED',
          createdById: userId,
        },
        include: {
          ...this.defaultInclude(),
          clinic: {
            select: { id: true, name: true },
          },
        },
      });
    });

    // Comunicação Indireta (RabbitMQ): após liberar o lock e confirmar a persistência
    // no PostgreSQL, publica evento persistente para processamento assíncrono pelo worker.
    // Em caso de indisponibilidade do broker, degrada graciosamente sem desfazer a consulta.
    const instanceId = process.env.INSTANCE_ID || 'backend-local';
    const rawPatientEmail =
      (created.patient as { email?: string | null } | undefined)?.email ??
      patient.email ??
      null;
    const patientEmail =
      rawPatientEmail && rawPatientEmail.trim().length > 0
        ? rawPatientEmail.trim()
        : null;
    const clinicName =
      (created as { clinic?: { name?: string } }).clinic?.name?.trim() ||
      'Clínica SmileTech';
    const dentistName =
      (created as { dentist?: { name?: string } }).dentist?.name?.trim() ||
      dentist.name;

    await this.rabbitMq.publishAppointmentScheduled({
      schemaVersion: APPOINTMENT_EVENT_SCHEMA_VERSION,
      eventId: crypto.randomUUID(),
      eventType: APPOINTMENT_SCHEDULED_EVENT_TYPE,
      occurredAt: new Date().toISOString(),
      correlationId: crypto.randomUUID(),
      producerInstanceId: instanceId,
      payload: {
        appointmentId: created.id,
        clinicId,
        clinicName,
        patientId: patient.id,
        patientName: created.patient?.name ?? patient.name,
        patientEmail,
        dentistId: dentist.id,
        dentistName,
        scheduledAt: created.scheduledAt.toISOString(),
        durationMinutes: created.durationMinutes,
      },
    });

    return created;
  }

  async update(
    clinicId: string,
    userId: string,
    role: string,
    id: string,
    dto: UpdateAppointmentDto,
  ) {
    const appointment = await this.findOne(clinicId, id, role, userId);

    if (appointment.status === 'CANCELLED') {
      throw new BadRequestException(
        'Não é possível alterar um agendamento cancelado.',
      );
    }

    if (appointment.status === 'ATTENDED') {
      throw new BadRequestException(
        'Não é possível reagendar um agendamento já atendido.',
      );
    }

    const patientId = dto.patientId ?? appointment.patientId;
    const dentistId =
      role === 'DENTIST' ? userId : (dto.dentistId ?? appointment.dentistId);
    const scheduledAt = dto.scheduledAt
      ? this.parseScheduledAt(dto.scheduledAt)
      : appointment.scheduledAt;

    await this.ensureActivePatient(clinicId, patientId);
    await this.ensureDentist(clinicId, dentistId);

    const keepsTime =
      scheduledAt.getTime() === appointment.scheduledAt.getTime() &&
      dentistId === appointment.dentistId;

    const executeUpdate = async () => {
      const { durationMinutes } = await this.planAppointment(
        keepsTime ? this.unchangedTimeScheduler : this.newTimeScheduler,
        clinicId,
        dentistId,
        scheduledAt,
        { forceConflict: dto.forceConflict, excludeAppointmentId: id },
      );

      return this.prisma.appointment.update({
        where: { id },
        data: {
          patientId,
          dentistId,
          scheduledAt,
          durationMinutes,
          procedureType: dto.procedureType?.trim() ?? appointment.procedureType,
          notes:
            dto.notes !== undefined
              ? dto.notes?.trim() || null
              : appointment.notes,
          updatedById: userId,
        },
        include: this.defaultInclude(),
      });
    };

    // Quando apenas campos descritivos mudam (sem alterar dentista nem horário),
    // não há risco de double booking e não é necessário bloquear a agenda.
    if (keepsTime) {
      return executeUpdate();
    }

    // Quando dentista ou data/horário mudam, adquire locks ordenados sobre a agenda
    // de origem e de destino para prevenir deadlocks e sobreposições concorrentes.
    const oldLockKey = this.distributedLock.buildAppointmentAgendaKey(
      clinicId,
      appointment.dentistId,
      appointment.scheduledAt,
    );
    const newLockKey = this.distributedLock.buildAppointmentAgendaKey(
      clinicId,
      dentistId,
      scheduledAt,
    );

    return this.distributedLock.withLocks(
      [oldLockKey, newLockKey],
      executeUpdate,
    );
  }

  async cancel(
    clinicId: string,
    userId: string,
    role: string,
    id: string,
    cancelReason: string,
  ) {
    const appointment = await this.findOne(clinicId, id, role, userId);

    if (appointment.status === 'CANCELLED') {
      throw new BadRequestException('Agendamento já está cancelado.');
    }

    if (appointment.status === 'ATTENDED') {
      throw new BadRequestException(
        'Não é possível cancelar um agendamento já atendido.',
      );
    }

    if (!cancelReason?.trim()) {
      throw new BadRequestException('Motivo do cancelamento é obrigatório.');
    }

    return this.prisma.appointment.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        cancelReason: cancelReason.trim(),
        updatedById: userId,
      },
      include: this.defaultInclude(),
    });
  }

  private assertOwnAppointment(
    role: string | undefined,
    userId: string | undefined,
    dentistId: string,
  ) {
    if (role === 'DENTIST' && userId && dentistId !== userId) {
      throw new ForbiddenException(
        'Dentistas só podem gerenciar seus próprios agendamentos.',
      );
    }
  }

  private defaultInclude(): Prisma.AppointmentInclude {
    return {
      patient: {
        select: { id: true, name: true, phone: true, email: true },
      },
      dentist: {
        select: { id: true, name: true },
      },
      createdBy: {
        select: { id: true, name: true },
      },
    };
  }

  private async ensureActivePatient(clinicId: string, patientId: string) {
    const patient = await this.prisma.patient.findFirst({
      where: { id: patientId, clinicId, active: true },
    });

    if (!patient) {
      throw new NotFoundException('Paciente não encontrado ou inativo.');
    }

    return patient;
  }

  private async ensureDentist(clinicId: string, dentistId: string) {
    const dentist = await this.prisma.user.findFirst({
      where: {
        id: dentistId,
        active: true,
        role: { in: ['DENTIST', 'ADMIN'] },
        clinics: { some: { id: clinicId } },
      },
    });

    if (!dentist) {
      throw new NotFoundException('Dentista não encontrado nesta clínica.');
    }

    return dentist;
  }

  private parseScheduledAt(value: string): Date {
    const scheduledAt = new Date(value);
    if (Number.isNaN(scheduledAt.getTime())) {
      throw new BadRequestException('Data/horário inválidos.');
    }
    return scheduledAt;
  }

  private async planAppointment(
    scheduler: AppointmentScheduler,
    clinicId: string,
    dentistId: string,
    scheduledAt: Date,
    options: { forceConflict?: boolean; excludeAppointmentId?: string },
  ): Promise<SchedulingPlan> {
    const data = await this.loadSchedulingData(
      clinicId,
      dentistId,
      scheduledAt,
      options.excludeAppointmentId,
    );

    try {
      return scheduler.plan({
        ...data,
        scheduledAt,
        forceConflict: options.forceConflict,
      });
    } catch (error) {
      throw this.toHttpException(error);
    }
  }

  private async loadSchedulingData(
    clinicId: string,
    dentistId: string,
    day: Date,
    excludeAppointmentId?: string,
  ): Promise<SchedulingData> {
    const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate());
    const dayEnd = new Date(
      day.getFullYear(),
      day.getMonth(),
      day.getDate() + 1,
    );

    const [weeklySchedule, blocks, appointments] = await Promise.all([
      this.prisma.dentistSchedule.findMany({ where: { clinicId, dentistId } }),
      this.prisma.scheduleBlock.findMany({
        where: {
          clinicId,
          dentistId,
          startAt: { lt: dayEnd },
          endAt: { gt: dayStart },
        },
      }),
      this.prisma.appointment.findMany({
        where: {
          clinicId,
          dentistId,
          scheduledAt: { gte: dayStart, lt: dayEnd },
          ...(excludeAppointmentId
            ? { id: { not: excludeAppointmentId } }
            : {}),
        },
        include: { patient: { select: { name: true } } },
      }),
    ]);

    return {
      now: this.clock.now(),
      weeklySchedule,
      blocks,
      appointments: appointments.map((appointment) => ({
        id: appointment.id,
        scheduledAt: appointment.scheduledAt,
        durationMinutes: appointment.durationMinutes,
        status: appointment.status,
        patientName: appointment.patient.name,
      })),
    };
  }

  private toHttpException(error: unknown): unknown {
    if (error instanceof AppointmentConflictError) {
      return new ConflictException({
        message: error.message,
        code: 'APPOINTMENT_CONFLICT',
        conflicts: error.conflicts.map((conflict) => ({
          id: conflict.id,
          scheduledAt: conflict.scheduledAt,
          patientName: conflict.patientName,
        })),
      });
    }
    if (error instanceof SchedulingError) {
      return new BadRequestException(error.message);
    }
    return error;
  }

  private parseStrictDateInput(value: string): Date | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

    const [yearStr, monthStr, dayStr] = value.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    const day = Number(dayStr);

    const parsed = new Date(year, month - 1, day);
    if (
      parsed.getFullYear() !== year ||
      parsed.getMonth() !== month - 1 ||
      parsed.getDate() !== day
    ) {
      return null;
    }

    return parsed;
  }

  private emptyAvailableSlotsResponse(
    date: string,
    dentistId: string,
    message: string,
  ) {
    return {
      date,
      dentistId,
      slotIntervalMinutes: 30,
      slots: [] as string[],
      message,
    };
  }

  private formatTime(date: Date): string {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }

  async getQueue(clinicId: string, userId: string, role: string) {
    const start = new Date();
    start.setHours(0, 0, 0, 0);

    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const where: Prisma.AppointmentWhereInput = {
      clinicId,
      scheduledAt: {
        gte: start,
        lte: end,
      },
      status: {
        in: ['WAITING', 'IN_PROGRESS'],
      },
    };

    if (role === 'DENTIST') {
      where.dentistId = userId;
    }

    return this.prisma.appointment.findMany({
      where,
      include: {
        patient: true,
        dentist: true,
      },
      orderBy: {
        checkedInAt: 'asc',
      },
    });
  }

  async callPatient(
    clinicId: string,
    id: string,
    userId: string,
    role: string,
  ) {
    const appointment = await this.findOne(clinicId, id, role, userId);

    if (appointment.status !== 'WAITING') {
      throw new BadRequestException(
        'O paciente não está aguardando atendimento.',
      );
    }

    return this.prisma.appointment.update({
      where: { id },
      data: {
        status: 'IN_PROGRESS',
        updatedById: userId,
      },
      include: this.defaultInclude(),
    });
  }

  async concludeAppointment(
    clinicId: string,
    id: string,
    userId: string,
    role: string,
    sessionNotes?: string,
  ) {
    const appointment = await this.findOne(clinicId, id, role, userId);

    if (appointment.status !== 'IN_PROGRESS') {
      throw new BadRequestException(
        'O paciente precisa estar em atendimento para poder ser concluído.',
      );
    }

    return this.prisma.appointment.update({
      where: { id },
      data: {
        status: 'ATTENDED',
        sessionNotes: sessionNotes?.trim() || null,
        updatedById: userId,
      },
      include: this.defaultInclude(),
    });
  }
}
