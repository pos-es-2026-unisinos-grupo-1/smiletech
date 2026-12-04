/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return */
import { Test } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service';
import { AppointmentsService } from './appointments.service';
import { Clock } from './providers/clock.provider';
import { DistributedLockService } from '../../infrastructure/redis/distributed-lock.service';
import { RabbitMqService } from '../../infrastructure/messaging/rabbitmq.service';

function createMockLock() {
  return {
    buildAppointmentAgendaKey: jest.fn(
      (clinicId: string, dentistId: string, scheduledAt: Date) =>
        `lock:agenda:${clinicId}:${dentistId}:${scheduledAt.getFullYear()}-${String(scheduledAt.getMonth() + 1).padStart(2, '0')}-${String(scheduledAt.getDate()).padStart(2, '0')}`,
    ),
    withLock: jest.fn((_key: string, fn: () => Promise<unknown>) => fn()),
    withLocks: jest.fn((_keys: string[], fn: () => Promise<unknown>) => fn()),
  };
}

function createMockRabbitMq() {
  return {
    publishAppointmentScheduled: jest.fn().mockResolvedValue(true),
  };
}

const CLINIC_ID = 'clinic-1';
const DENTIST_ID = 'den-carla';

const monday = (hours: number, minutes = 0) =>
  new Date(2026, 9, 5, hours, minutes);

const mondaySchedule = {
  clinicId: CLINIC_ID,
  dentistId: DENTIST_ID,
  dayOfWeek: 1,
  startTime: '08:00',
  endTime: '10:00',
  slotIntervalMinutes: 30,
};

describe('AppointmentsService.getAvailableSlots', () => {
  let service: AppointmentsService;
  let now: Date;

  const prisma: any = {
    user: { findFirst: jest.fn() },
    dentistSchedule: { findMany: jest.fn(), findUnique: jest.fn() },
    scheduleBlock: { findMany: jest.fn() },
    appointment: { findMany: jest.fn() },
  };

  const givenSchedule = (schedules: (typeof mondaySchedule)[]) => {
    prisma.dentistSchedule.findMany.mockResolvedValue(schedules);
    prisma.dentistSchedule.findUnique.mockImplementation(({ where }: any) =>
      Promise.resolve(
        schedules.find(
          (s) => s.dayOfWeek === where.clinicId_dentistId_dayOfWeek.dayOfWeek,
        ) ?? null,
      ),
    );
  };

  const givenAppointments = (appointments: any[]) =>
    prisma.appointment.findMany.mockImplementation(({ where }: any) =>
      Promise.resolve(
        appointments.filter(
          (a) => !where.status?.in || where.status.in.includes(a.status),
        ),
      ),
    );

  const slots = async () =>
    (await service.getAvailableSlots(CLINIC_ID, DENTIST_ID, '2026-10-05'))
      .slots;

  beforeEach(async () => {
    jest.resetAllMocks();
    now = new Date(2026, 9, 1, 8, 0);
    prisma.user.findFirst.mockResolvedValue({ id: DENTIST_ID });
    prisma.scheduleBlock.findMany.mockResolvedValue([]);
    givenSchedule([mondaySchedule]);
    givenAppointments([]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        AppointmentsService,
        { provide: PrismaService, useValue: prisma },
        { provide: Clock, useValue: { now: () => now } },
        { provide: DistributedLockService, useValue: createMockLock() },
        { provide: RabbitMqService, useValue: createMockRabbitMq() },
      ],
    }).compile();
    service = moduleRef.get(AppointmentsService);
  });

  it('lista todos os intervalos da grade quando a agenda está livre', async () => {
    expect(await slots()).toEqual(['08:00', '08:30', '09:00', '09:30']);
  });

  it('informa quando o dentista não atende no dia', async () => {
    givenSchedule([{ ...mondaySchedule, dayOfWeek: 2 }]);

    const response = await service.getAvailableSlots(
      CLINIC_ID,
      DENTIST_ID,
      '2026-10-05',
    );

    expect(response.slots).toEqual([]);
    expect(response.message).toBe('Dentista não atende neste dia.');
  });

  it('retira intervalos bloqueados e ocupados, mas mantém os de consultas canceladas', async () => {
    prisma.scheduleBlock.findMany.mockResolvedValue([
      { startAt: monday(8), endAt: monday(8, 30) },
    ]);
    givenAppointments([
      {
        id: 'a',
        scheduledAt: monday(9),
        durationMinutes: 30,
        status: 'SCHEDULED',
        patient: { name: 'Bruno' },
      },
      {
        id: 'b',
        scheduledAt: monday(9, 30),
        durationMinutes: 30,
        status: 'CANCELLED',
        patient: { name: 'Ana' },
      },
    ]);

    expect(await slots()).toEqual(['08:30', '09:30']);
  });

  it('retira intervalos que já passaram no dia de hoje', async () => {
    now = monday(8, 30);

    expect(await slots()).toEqual(['09:00', '09:30']);
  });

  it('retira o intervalo de paciente que já fez check-in', async () => {
    givenAppointments([
      {
        id: 'a',
        scheduledAt: monday(9),
        durationMinutes: 30,
        status: 'WAITING',
        patient: { name: 'Bruno' },
      },
    ]);

    expect(await slots()).toEqual(['08:00', '08:30', '09:30']);
  });

  it('devolve lista vazia para data inválida', async () => {
    const response = await service.getAvailableSlots(
      CLINIC_ID,
      DENTIST_ID,
      '2026-02-30',
    );

    expect(response.slots).toEqual([]);
    expect(response.message).toBe('Data inválida.');
  });
});

describe('AppointmentsService.update (reagendar)', () => {
  let service: AppointmentsService;
  let now: Date;

  const existing = {
    id: 'ag-1',
    clinicId: CLINIC_ID,
    patientId: 'pac-ana',
    dentistId: DENTIST_ID,
    scheduledAt: monday(8),
    durationMinutes: 30,
    procedureType: 'Limpeza',
    notes: null,
    status: 'SCHEDULED',
    patient: { name: 'Ana Souza' },
  };

  const prisma: any = {
    patient: { findFirst: jest.fn() },
    user: { findFirst: jest.fn() },
    dentistSchedule: { findMany: jest.fn() },
    scheduleBlock: { findMany: jest.fn() },
    appointment: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
  };

  const reschedule = (dto: Record<string, unknown>) =>
    service.update(CLINIC_ID, 'rec-1', 'RECEPTIONIST', existing.id, dto);

  beforeEach(async () => {
    jest.resetAllMocks();
    now = new Date(2026, 9, 1, 8, 0);
    prisma.appointment.findFirst.mockResolvedValue(existing);
    prisma.patient.findFirst.mockResolvedValue({ id: existing.patientId });
    prisma.user.findFirst.mockResolvedValue({ id: DENTIST_ID });
    prisma.dentistSchedule.findMany.mockResolvedValue([mondaySchedule]);
    prisma.scheduleBlock.findMany.mockResolvedValue([]);
    prisma.appointment.findMany.mockResolvedValue([]);
    prisma.appointment.update.mockImplementation(({ data }: any) =>
      Promise.resolve({ ...existing, ...data }),
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        AppointmentsService,
        { provide: PrismaService, useValue: prisma },
        { provide: Clock, useValue: { now: () => now } },
        { provide: DistributedLockService, useValue: createMockLock() },
        { provide: RabbitMqService, useValue: createMockRabbitMq() },
      ],
    }).compile();
    service = moduleRef.get(AppointmentsService);
  });

  it('reagenda para um horário livre da grade', async () => {
    const updated = await reschedule({ scheduledAt: monday(9).toISOString() });

    expect(updated.scheduledAt).toEqual(monday(9));
    expect(updated.durationMinutes).toBe(30);
  });

  it('ignora o próprio agendamento ao procurar conflitos', async () => {
    await reschedule({ scheduledAt: monday(8, 30).toISOString() });

    expect(prisma.appointment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: { not: existing.id } }),
      }),
    );
  });

  it('recusa reagendar para um horário que já passou', async () => {
    now = monday(9, 30);

    await expect(
      reschedule({ scheduledAt: monday(9).toISOString() }),
    ).rejects.toThrow(
      'Não é possível agendar consultas em horário que já passou.',
    );
    expect(prisma.appointment.update).not.toHaveBeenCalled();
  });

  it('permite editar observações de consulta que já começou, sem mudar o horário', async () => {
    now = monday(8, 10);

    const updated = await reschedule({ notes: 'Paciente chegou atrasado' });

    expect(updated.notes).toBe('Paciente chegou atrasado');
    expect(updated.scheduledAt).toEqual(monday(8));
  });

  it('recusa reagendar para horário ocupado por outra consulta, sem forçar', async () => {
    prisma.appointment.findMany.mockResolvedValue([
      {
        ...existing,
        id: 'ag-2',
        scheduledAt: monday(9),
        patient: { name: 'Bruno Lima' },
      },
    ]);

    await expect(
      reschedule({ scheduledAt: monday(9).toISOString() }),
    ).rejects.toMatchObject({
      response: {
        code: 'APPOINTMENT_CONFLICT',
        conflicts: [{ id: 'ag-2', patientName: 'Bruno Lima' }],
      },
    });
  });
});
