import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateScheduleBlockDto } from './dto/create-schedule-block.dto';
import { Prisma } from '@prisma/client';

const ACTIVE_APPOINTMENT_STATUSES = ['SCHEDULED', 'CONFIRMED'];

@Injectable()
export class ScheduleBlocksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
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

    const where: Prisma.ScheduleBlockWhereInput = {
      clinicId,
      startAt: { lte: new Date(`${filters.endDate}T23:59:59.999`) },
      endAt: { gte: new Date(`${filters.startDate}T00:00:00`) },
    };

    if (dentistId) {
      where.dentistId = dentistId;
    }

    return this.prisma.scheduleBlock.findMany({
      where,
      include: {
        dentist: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
      },
      orderBy: { startAt: 'asc' },
    });
  }

  async create(
    clinicId: string,
    userId: string,
    role: string,
    dto: CreateScheduleBlockDto,
  ) {
    const startAt = this.parseDateTime(dto.startAt);
    const endAt = this.parseDateTime(dto.endAt);

    if (startAt >= endAt) {
      throw new BadRequestException(
        'Horário de fim deve ser posterior ao horário de início.',
      );
    }

    const dentistId = this.resolveDentistId(userId, role, dto.dentistId);
    await this.ensureDentistWithSchedule(clinicId, dentistId);

    const affectedAppointments = await this.findAppointmentsInPeriod(
      clinicId,
      dentistId,
      startAt,
      endAt,
    );

    if (affectedAppointments.length > 0 && !dto.confirmExistingAppointments) {
      throw new ConflictException({
        message: `Existem ${affectedAppointments.length} agendamento(s) neste período. Os agendamentos existentes serão mantidos, mas novos agendamentos serão impedidos.`,
        code: 'APPOINTMENTS_IN_PERIOD',
        count: affectedAppointments.length,
        appointments: affectedAppointments.map((apt) => ({
          id: apt.id,
          scheduledAt: apt.scheduledAt,
          patientName: apt.patient.name,
          procedureType: apt.procedureType,
        })),
      });
    }

    return this.prisma.scheduleBlock.create({
      data: {
        clinicId,
        dentistId,
        startAt,
        endAt,
        reason: dto.reason?.trim() || null,
        createdById: userId,
      },
      include: {
        dentist: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
      },
    });
  }

  async remove(clinicId: string, userId: string, role: string, id: string) {
    const block = await this.prisma.scheduleBlock.findFirst({
      where: { id, clinicId },
    });

    if (!block) {
      throw new NotFoundException('Bloqueio não encontrado.');
    }

    if (role === 'DENTIST' && block.dentistId !== userId) {
      throw new ForbiddenException(
        'Você só pode remover bloqueios da sua própria agenda.',
      );
    }

    await this.prisma.scheduleBlock.delete({ where: { id } });
    return { message: 'Bloqueio removido com sucesso.' };
  }

  private resolveDentistId(
    userId: string,
    role: string,
    dentistId?: string,
  ): string {
    if (role === 'DENTIST') {
      if (dentistId && dentistId !== userId) {
        throw new ForbiddenException(
          'Dentistas só podem bloquear horários na própria agenda.',
        );
      }
      return userId;
    }

    if (!dentistId) {
      throw new BadRequestException('Informe o dentista para o bloqueio.');
    }

    return dentistId;
  }

  private async ensureDentistWithSchedule(clinicId: string, dentistId: string) {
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

    const scheduleCount = await this.prisma.dentistSchedule.count({
      where: { clinicId, dentistId },
    });

    if (scheduleCount === 0) {
      throw new BadRequestException(
        'Grade de horários não configurada para o dentista selecionado.',
      );
    }

    return dentist;
  }

  private async findAppointmentsInPeriod(
    clinicId: string,
    dentistId: string,
    startAt: Date,
    endAt: Date,
  ) {
    const appointments = await this.prisma.appointment.findMany({
      where: {
        clinicId,
        dentistId,
        status: { in: ACTIVE_APPOINTMENT_STATUSES },
        scheduledAt: { lt: endAt },
      },
      include: {
        patient: { select: { name: true } },
      },
    });

    return appointments.filter((apt) => {
      const aptEnd = new Date(
        apt.scheduledAt.getTime() + apt.durationMinutes * 60 * 1000,
      );
      return aptEnd > startAt;
    });
  }

  private parseDateTime(value: string): Date {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException('Data/horário inválidos.');
    }
    return date;
  }
}
