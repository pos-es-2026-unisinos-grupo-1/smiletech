import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { Prisma } from '@prisma/client';

const ACTIVE_STATUSES = ['SCHEDULED', 'CONFIRMED', 'ATTENDED'];

type AppointmentValidationInput = {
  clinicId: string;
  dentistId: string;
  scheduledAt: Date;
  durationMinutes: number;
  excludeAppointmentId?: string;
  forceConflict?: boolean;
};

@Injectable()
export class AppointmentsService {
  constructor(private readonly prisma: PrismaService) {}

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

    const dayOfWeek = dayStart.getDay();
    const daySchedule = await this.prisma.dentistSchedule.findUnique({
      where: {
        clinicId_dentistId_dayOfWeek: {
          clinicId,
          dentistId,
          dayOfWeek,
        },
      },
    });

    if (!daySchedule) {
      return {
        date,
        dentistId,
        slotIntervalMinutes: 30,
        slots: [] as string[],
        message: 'Dentista não atende neste dia.',
      };
    }

    const dayEnd = new Date(`${date}T23:59:59.999`);
    const durationMinutes = daySchedule.slotIntervalMinutes;

    const [blocks, appointments] = await Promise.all([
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
          status: { in: ACTIVE_STATUSES },
          scheduledAt: { gte: dayStart, lte: dayEnd },
          ...(excludeAppointmentId
            ? { id: { not: excludeAppointmentId } }
            : {}),
        },
      }),
    ]);

    const slots: string[] = [];
    const now = new Date();
    const isToday =
      dayStart.getFullYear() === now.getFullYear() &&
      dayStart.getMonth() === now.getMonth() &&
      dayStart.getDate() === now.getDate();

    let currentMinutes = this.parseTimeString(daySchedule.startTime);
    const endMinutes = this.parseTimeString(daySchedule.endTime);

    while (currentMinutes < endMinutes) {
      const hours = Math.floor(currentMinutes / 60);
      const minutes = currentMinutes % 60;
      const time = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
      const scheduledAt = new Date(`${date}T${time}:00`);

      const slotEnd = this.addMinutes(scheduledAt, durationMinutes);
      const isPast = isToday && scheduledAt <= now;

      const isBlocked = blocks.some(
        (block) => block.startAt < slotEnd && block.endAt > scheduledAt,
      );

      const hasConflict = appointments.some((appointment) => {
        const appointmentEnd = this.addMinutes(
          appointment.scheduledAt,
          appointment.durationMinutes,
        );
        return (
          appointment.scheduledAt < slotEnd && appointmentEnd > scheduledAt
        );
      });

      if (!isPast && !isBlocked && !hasConflict) {
        slots.push(time);
      }

      currentMinutes += durationMinutes;
    }

    return {
      date,
      dentistId,
      slotIntervalMinutes: durationMinutes,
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

    const durationMinutes = await this.resolveDurationMinutes(
      clinicId,
      dentist.id,
      scheduledAt,
    );

    await this.validateAvailability({
      clinicId,
      dentistId: dentist.id,
      scheduledAt,
      durationMinutes,
      forceConflict: dto.forceConflict,
    });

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
      include: this.defaultInclude(),
    });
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

    const durationMinutes = await this.resolveDurationMinutes(
      clinicId,
      dentistId,
      scheduledAt,
    );

    await this.validateAvailability({
      clinicId,
      dentistId,
      scheduledAt,
      durationMinutes,
      excludeAppointmentId: id,
      forceConflict: dto.forceConflict,
    });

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

  private async resolveDurationMinutes(
    clinicId: string,
    dentistId: string,
    scheduledAt: Date,
  ): Promise<number> {
    const dayOfWeek = scheduledAt.getDay();
    const schedule = await this.prisma.dentistSchedule.findUnique({
      where: {
        clinicId_dentistId_dayOfWeek: {
          clinicId,
          dentistId,
          dayOfWeek,
        },
      },
    });

    return schedule?.slotIntervalMinutes ?? 30;
  }

  private async validateAvailability(input: AppointmentValidationInput) {
    const { clinicId, dentistId, scheduledAt, durationMinutes } = input;

    const schedules = await this.prisma.dentistSchedule.findMany({
      where: { clinicId, dentistId },
    });

    if (schedules.length === 0) {
      throw new BadRequestException(
        'Grade de horários não configurada para o dentista selecionado.',
      );
    }

    const dayOfWeek = scheduledAt.getDay();
    const daySchedule = schedules.find((s) => s.dayOfWeek === dayOfWeek);

    if (!daySchedule || !this.isWithinSchedule(scheduledAt, daySchedule)) {
      throw new BadRequestException(
        'Horário fora da grade de atendimento do dentista selecionado.',
      );
    }

    const endAt = this.addMinutes(scheduledAt, durationMinutes);

    const blocks = await this.prisma.scheduleBlock.findMany({
      where: {
        clinicId,
        dentistId,
        startAt: { lt: endAt },
        endAt: { gt: scheduledAt },
      },
    });

    if (blocks.length > 0) {
      throw new BadRequestException(
        'Horário bloqueado pelo dentista. Escolha outro horário.',
      );
    }

    const conflicts = await this.findConflicts(
      clinicId,
      dentistId,
      scheduledAt,
      durationMinutes,
      input.excludeAppointmentId,
    );

    if (conflicts.length > 0 && !input.forceConflict) {
      throw new ConflictException({
        message:
          'Conflito detectado: o dentista já possui agendamento neste horário. Deseja agendar mesmo assim?',
        code: 'APPOINTMENT_CONFLICT',
        conflicts: conflicts.map((c) => ({
          id: c.id,
          scheduledAt: c.scheduledAt,
          patientName: c.patient.name,
        })),
      });
    }
  }

  private isWithinSchedule(
    scheduledAt: Date,
    schedule: {
      startTime: string;
      endTime: string;
      slotIntervalMinutes: number;
    },
  ): boolean {
    const appointmentMinutes = this.timeToMinutes(
      scheduledAt.getHours(),
      scheduledAt.getMinutes(),
    );
    const startMinutes = this.parseTimeString(schedule.startTime);
    const endMinutes = this.parseTimeString(schedule.endTime);

    if (appointmentMinutes < startMinutes || appointmentMinutes >= endMinutes) {
      return false;
    }

    const offset = appointmentMinutes - startMinutes;
    return offset % schedule.slotIntervalMinutes === 0;
  }

  private async findConflicts(
    clinicId: string,
    dentistId: string,
    scheduledAt: Date,
    durationMinutes: number,
    excludeAppointmentId?: string,
  ) {
    const endAt = this.addMinutes(scheduledAt, durationMinutes);

    const appointments = await this.prisma.appointment.findMany({
      where: {
        clinicId,
        dentistId,
        status: { in: ACTIVE_STATUSES },
        ...(excludeAppointmentId ? { id: { not: excludeAppointmentId } } : {}),
        scheduledAt: { lt: endAt },
      },
      include: {
        patient: { select: { name: true } },
      },
    });

    return appointments.filter((appointment) => {
      const appointmentEnd = this.addMinutes(
        appointment.scheduledAt,
        appointment.durationMinutes,
      );
      return appointmentEnd > scheduledAt;
    });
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

  private parseTimeString(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  private timeToMinutes(hours: number, minutes: number): number {
    return hours * 60 + minutes;
  }

  private addMinutes(date: Date, minutes: number): Date {
    return new Date(date.getTime() + minutes * 60 * 1000);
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
