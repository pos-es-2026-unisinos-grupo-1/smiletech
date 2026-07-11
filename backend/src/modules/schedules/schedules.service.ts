import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ScheduleDayDto } from './dto/upsert-schedule.dto';

const DAY_LABELS = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

@Injectable()
export class SchedulesService {
  constructor(private readonly prisma: PrismaService) {}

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
        dentistSchedules: {
          where: { clinicId },
          select: { id: true, dayOfWeek: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async getSchedule(clinicId: string, dentistId: string) {
    await this.ensureDentist(clinicId, dentistId);

    const schedules = await this.prisma.dentistSchedule.findMany({
      where: { clinicId, dentistId },
      orderBy: { dayOfWeek: 'asc' },
    });

    return {
      dentistId,
      days: Array.from({ length: 7 }, (_, dayOfWeek) => {
        const existing = schedules.find((s) => s.dayOfWeek === dayOfWeek);
        return {
          dayOfWeek,
          label: DAY_LABELS[dayOfWeek],
          enabled: !!existing,
          startTime: existing?.startTime ?? '08:00',
          endTime: existing?.endTime ?? '18:00',
          slotIntervalMinutes: existing?.slotIntervalMinutes ?? 30,
        };
      }),
    };
  }

  async upsertSchedule(
    clinicId: string,
    dentistId: string,
    days: ScheduleDayDto[],
  ) {
    await this.ensureDentist(clinicId, dentistId);
    this.validateDays(days);

    await this.prisma.$transaction(async (tx) => {
      await tx.dentistSchedule.deleteMany({
        where: { clinicId, dentistId },
      });

      const enabledDays = days.filter((day) => day.enabled);

      for (const day of enabledDays) {
        await tx.dentistSchedule.create({
          data: {
            clinicId,
            dentistId,
            dayOfWeek: day.dayOfWeek,
            startTime: day.startTime!,
            endTime: day.endTime!,
            slotIntervalMinutes: day.slotIntervalMinutes ?? 30,
          },
        });
      }
    });

    return {
      message: 'Grade de horários configurada com sucesso.',
      schedule: await this.getSchedule(clinicId, dentistId),
    };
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

  private validateDays(days: ScheduleDayDto[]) {
    if (!days || days.length === 0) {
      throw new BadRequestException(
        'Informe a configuração para os dias da semana.',
      );
    }

    for (const day of days) {
      if (!day.enabled) continue;

      if (day.dayOfWeek < 0 || day.dayOfWeek > 6) {
        throw new BadRequestException('Dia da semana inválido.');
      }

      if (!day.startTime || !day.endTime) {
        throw new BadRequestException(
          `${DAY_LABELS[day.dayOfWeek]}: horários de início e fim são obrigatórios.`,
        );
      }

      const startMinutes = this.parseTime(day.startTime);
      const endMinutes = this.parseTime(day.endTime);

      if (startMinutes >= endMinutes) {
        throw new BadRequestException(
          `${DAY_LABELS[day.dayOfWeek]}: horário de fim deve ser posterior ao de início.`,
        );
      }

      const interval = day.slotIntervalMinutes ?? 30;
      if (interval < 5 || interval > 240) {
        throw new BadRequestException(
          `${DAY_LABELS[day.dayOfWeek]}: intervalo deve estar entre 5 e 240 minutos.`,
        );
      }

      if ((endMinutes - startMinutes) % interval !== 0) {
        throw new BadRequestException(
          `${DAY_LABELS[day.dayOfWeek]}: o intervalo não divide uniformemente o período de atendimento.`,
        );
      }
    }
  }

  private parseTime(time: string): number {
    const match = /^(\d{2}):(\d{2})$/.exec(time);
    if (!match) {
      throw new BadRequestException(`Horário inválido: ${time}`);
    }
    return Number(match[1]) * 60 + Number(match[2]);
  }
}
