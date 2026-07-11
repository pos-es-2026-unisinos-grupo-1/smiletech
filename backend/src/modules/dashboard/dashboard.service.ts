import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { FinancialService } from '../financial/financial.service';
import { Prisma } from '@prisma/client';

const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: 'Agendado',
  CONFIRMED: 'Confirmado',
  ATTENDED: 'Atendido',
  CANCELLED: 'Cancelado',
};

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly financialService: FinancialService,
  ) {}

  async getSummary(
    clinicId: string,
    role?: string,
    userId?: string,
  ) {
    const now = new Date();
    const todayStart = this.startOfDay(now);
    const todayEnd = this.endOfDay(now);
    const weekStart = this.startOfDay(new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000));

    const dentistFilter =
      role === 'DENTIST' && userId ? { dentistId: userId } : {};

    const todayWhere: Prisma.AppointmentWhereInput = {
      clinicId,
      ...dentistFilter,
      scheduledAt: { gte: todayStart, lte: todayEnd },
      status: { not: 'CANCELLED' },
    };

    const [todayAppointments, activePatients, newPatientsThisWeek, weekAppointments, financial] =
      await Promise.all([
        this.prisma.appointment.findMany({
          where: todayWhere,
          include: {
            patient: { select: { name: true } },
          },
          orderBy: { scheduledAt: 'asc' },
        }),
        this.prisma.patient.count({
          where: { clinicId, active: true },
        }),
        this.prisma.patient.count({
          where: {
            clinicId,
            createdAt: { gte: weekStart },
          },
        }),
        this.prisma.appointment.findMany({
          where: {
            clinicId,
            ...dentistFilter,
            scheduledAt: { gte: weekStart, lte: now },
            status: { in: ['ATTENDED', 'CANCELLED', 'SCHEDULED', 'CONFIRMED'] },
          },
          select: { status: true, scheduledAt: true },
        }),
        this.financialService.getSummary(clinicId),
      ]);

    const completedToday = todayAppointments.filter(
      (appointment) => appointment.status === 'ATTENDED',
    ).length;
    const pendingToday = todayAppointments.length - completedToday;

    const pastWeekAppointments = weekAppointments.filter(
      (appointment) => appointment.scheduledAt <= now,
    );
    const attendedWeek = pastWeekAppointments.filter(
      (appointment) => appointment.status === 'ATTENDED',
    ).length;
    const attendanceRate =
      pastWeekAppointments.length > 0
        ? Math.round((attendedWeek / pastWeekAppointments.length) * 100)
        : 100;

    return {
      todayAppointments: {
        total: todayAppointments.length,
        completed: completedToday,
        pending: pendingToday,
      },
      activePatients,
      newPatientsThisWeek,
      attendanceRate,
      upcomingToday: todayAppointments.map((appointment) => ({
        id: appointment.id,
        time: this.formatTime(appointment.scheduledAt),
        patient: appointment.patient.name,
        procedure: appointment.procedureType,
        status: appointment.status,
        statusLabel: STATUS_LABELS[appointment.status] ?? appointment.status,
      })),
      totalReceivedCents: financial.totalReceivedCents,
      pendingCount: financial.pendingCount,
      overdueCount: financial.overdueCount,
    };
  }

  private startOfDay(date: Date): Date {
    const value = new Date(date);
    value.setHours(0, 0, 0, 0);
    return value;
  }

  private endOfDay(date: Date): Date {
    const value = new Date(date);
    value.setHours(23, 59, 59, 999);
    return value;
  }

  private formatTime(date: Date): string {
    return date.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }
}
