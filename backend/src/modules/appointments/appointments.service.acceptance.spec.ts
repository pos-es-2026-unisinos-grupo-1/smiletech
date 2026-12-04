/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return */
import { BadRequestException, ConflictException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service';
import { AppointmentsService } from './appointments.service';
import { Clock } from './providers/clock.provider';
import { DistributedLockService } from '../../infrastructure/redis/distributed-lock.service';
import { RabbitMqService } from '../../infrastructure/messaging/rabbitmq.service';

const CLINIC_ID = 'clinic-1';
const RECEPTIONIST_ID = 'rec-1';

const monday = (hours: number, minutes = 0) =>
  new Date(2026, 9, 5, hours, minutes);

const DEFAULT_NOW = new Date(2026, 9, 1, 8, 0);

const ana = {
  id: 'pac-ana',
  name: 'Ana Souza',
  clinicId: CLINIC_ID,
  active: true,
};
const bruno = {
  id: 'pac-bruno',
  name: 'Bruno Lima',
  clinicId: CLINIC_ID,
  active: true,
};
const draCarla = {
  id: 'den-carla',
  name: 'Dra. Carla Mendes',
  role: 'DENTIST',
  active: true,
};

const mondaySchedule = {
  id: 'sch-1',
  clinicId: CLINIC_ID,
  dentistId: draCarla.id,
  dayOfWeek: 1,
  startTime: '08:00',
  endTime: '12:00',
  slotIntervalMinutes: 30,
};

function createFakePrisma() {
  const patients = [ana, bruno];
  const appointments: any[] = [];
  const blocks: any[] = [];

  const matchesAppointmentWhere = (appointment: any, where: any = {}) =>
    (!where.status?.in || where.status.in.includes(appointment.status)) &&
    (!where.id?.not || appointment.id !== where.id.not);

  const prisma = {
    patient: {
      findFirst: jest.fn(({ where }) =>
        Promise.resolve(patients.find((p) => p.id === where.id) ?? null),
      ),
    },
    user: {
      findFirst: jest.fn(({ where }) =>
        Promise.resolve(where.id === draCarla.id ? draCarla : null),
      ),
    },
    dentistSchedule: {
      findMany: jest.fn(() => Promise.resolve([mondaySchedule])),
      findUnique: jest.fn(({ where }) =>
        Promise.resolve(
          where.clinicId_dentistId_dayOfWeek.dayOfWeek ===
            mondaySchedule.dayOfWeek
            ? mondaySchedule
            : null,
        ),
      ),
    },
    scheduleBlock: {
      findMany: jest.fn(() => Promise.resolve([...blocks])),
    },
    appointment: {
      findMany: jest.fn(({ where }) =>
        Promise.resolve(
          appointments.filter((a) => matchesAppointmentWhere(a, where)),
        ),
      ),
      create: jest.fn(({ data }) => {
        const patient = patients.find((p) => p.id === data.patientId);
        const created = {
          id: `ag-${appointments.length + 1}`,
          ...data,
          patient: { id: patient?.id, name: patient?.name },
        };
        appointments.push(created);
        return Promise.resolve(created);
      }),
    },
  };

  return { prisma, appointments, blocks };
}

async function setUpClinic(now: Date = DEFAULT_NOW) {
  const fake = createFakePrisma();
  const mockDistributedLock = {
    buildAppointmentAgendaKey: jest.fn(
      (clinicId: string, dentistId: string, scheduledAt: Date) =>
        `lock:agenda:${clinicId}:${dentistId}:${scheduledAt.getFullYear()}-${String(scheduledAt.getMonth() + 1).padStart(2, '0')}-${String(scheduledAt.getDate()).padStart(2, '0')}`,
    ),
    withLock: jest.fn((_key: string, fn: () => Promise<unknown>) => fn()),
    withLocks: jest.fn((_keys: string[], fn: () => Promise<unknown>) => fn()),
  };
  const mockRabbitMq = {
    publishAppointmentScheduled: jest.fn().mockResolvedValue(true),
  };

  const moduleRef = await Test.createTestingModule({
    providers: [
      AppointmentsService,
      { provide: PrismaService, useValue: fake.prisma },
      { provide: Clock, useValue: { now: () => new Date(now) } },
      { provide: DistributedLockService, useValue: mockDistributedLock },
      { provide: RabbitMqService, useValue: mockRabbitMq },
    ],
  }).compile();

  const service = moduleRef.get(AppointmentsService);

  const schedule = (
    patient: { id: string },
    start: Date,
    procedureType: string,
    forceConflict?: boolean,
  ) =>
    service.create(CLINIC_ID, RECEPTIONIST_ID, 'RECEPTIONIST', {
      patientId: patient.id,
      dentistId: draCarla.id,
      scheduledAt: start.toISOString(),
      procedureType,
      forceConflict,
    });

  const givenAppointment = (
    patient: { id: string; name: string },
    start: Date,
    status: string,
  ) => {
    const existing = {
      id: `existente-${fake.appointments.length + 1}`,
      clinicId: CLINIC_ID,
      patientId: patient.id,
      dentistId: draCarla.id,
      scheduledAt: start,
      durationMinutes: 30,
      procedureType: 'Canal',
      status,
      patient: { id: patient.id, name: patient.name },
    };
    fake.appointments.push(existing);
    return existing;
  };

  return { ...fake, schedule, givenAppointment };
}

async function captureError(action: () => Promise<unknown>): Promise<any> {
  try {
    await action();
  } catch (error) {
    return error;
  }
  throw new Error('Era esperado que a ação lançasse um erro.');
}

describe('História: Agendar consulta (UC_007 – variante "inserir")', () => {
  it('Cenário 1: agendar consulta em horário livre dentro da grade do dentista', async () => {
    const clinic = await setUpClinic();

    const appointment = await clinic.schedule(ana, monday(9, 0), 'Limpeza');

    expect(appointment.status).toBe('SCHEDULED');
    expect(appointment.scheduledAt).toEqual(monday(9, 0));
    expect(appointment.durationMinutes).toBe(30);
    expect(appointment.patientId).toBe(ana.id);
    expect(clinic.appointments).toHaveLength(1);
  });

  it('Cenário 2: recusar agendamento fora da grade de atendimento do dentista', async () => {
    const clinic = await setUpClinic();

    const error = await captureError(() =>
      clinic.schedule(ana, monday(14, 0), 'Avaliação'),
    );

    expect(error).toBeInstanceOf(BadRequestException);
    expect(error.message).toBe(
      'Horário fora da grade de atendimento do dentista selecionado.',
    );
    expect(clinic.appointments).toHaveLength(0);
  });

  it('Cenário 3: recusar horário que não coincide com o início de um intervalo da grade', async () => {
    const clinic = await setUpClinic();

    const error = await captureError(() =>
      clinic.schedule(ana, monday(9, 15), 'Limpeza'),
    );

    expect(error).toBeInstanceOf(BadRequestException);
    expect(error.message).toBe(
      'Horário fora da grade de atendimento do dentista selecionado.',
    );
    expect(clinic.appointments).toHaveLength(0);
  });

  it('Cenário 4: recusar agendamento em horário bloqueado pelo dentista', async () => {
    const clinic = await setUpClinic();
    clinic.blocks.push({
      id: 'blk-1',
      clinicId: CLINIC_ID,
      dentistId: draCarla.id,
      startAt: monday(10, 0),
      endAt: monday(11, 0),
      reason: 'Reunião clínica',
    });

    const error = await captureError(() =>
      clinic.schedule(ana, monday(10, 30), 'Restauração'),
    );

    expect(error).toBeInstanceOf(BadRequestException);
    expect(error.message).toBe(
      'Horário bloqueado pelo dentista. Escolha outro horário.',
    );
    expect(clinic.appointments).toHaveLength(0);
  });

  it('Cenário 5: alertar conflito quando o dentista já possui consulta no horário', async () => {
    const clinic = await setUpClinic();
    const brunoAppointment = clinic.givenAppointment(
      bruno,
      monday(9, 0),
      'SCHEDULED',
    );

    const error = await captureError(() =>
      clinic.schedule(ana, monday(9, 0), 'Limpeza'),
    );

    expect(error).toBeInstanceOf(ConflictException);
    expect(error.getResponse()).toEqual({
      message:
        'Conflito detectado: o dentista já possui agendamento neste horário. Deseja agendar mesmo assim?',
      code: 'APPOINTMENT_CONFLICT',
      conflicts: [
        {
          id: brunoAppointment.id,
          scheduledAt: monday(9, 0),
          patientName: 'Bruno Lima',
        },
      ],
    });
    expect(clinic.appointments).toEqual([brunoAppointment]);
  });

  it('Cenário 6: agendar em horário conflitante quando a recepcionista confirma o encaixe', async () => {
    const clinic = await setUpClinic();
    clinic.givenAppointment(bruno, monday(9, 0), 'SCHEDULED');

    const appointment = await clinic.schedule(
      ana,
      monday(9, 0),
      'Urgência',
      true,
    );

    expect(appointment.status).toBe('SCHEDULED');
    expect(clinic.appointments).toHaveLength(2);
  });

  it('Cenário 7: recusar agendamento em horário que já passou', async () => {
    const clinic = await setUpClinic(monday(10, 0));

    const error = await captureError(() =>
      clinic.schedule(ana, monday(9, 0), 'Limpeza'),
    );

    expect(error).toBeInstanceOf(BadRequestException);
    expect(error.message).toBe(
      'Não é possível agendar consultas em horário que já passou.',
    );
    expect(clinic.appointments).toHaveLength(0);
  });

  it('Cenário 8: horário de consulta cancelada volta a ficar disponível', async () => {
    const clinic = await setUpClinic();
    const brunoAppointment = clinic.givenAppointment(
      bruno,
      monday(9, 0),
      'CANCELLED',
    );

    const appointment = await clinic.schedule(ana, monday(9, 0), 'Limpeza');

    expect(appointment.status).toBe('SCHEDULED');
    expect(brunoAppointment.status).toBe('CANCELLED');
    expect(clinic.appointments).toHaveLength(2);
  });

  it('Cenário 9: paciente que já fez check-in continua ocupando o horário', async () => {
    const clinic = await setUpClinic();
    clinic.givenAppointment(bruno, monday(9, 0), 'WAITING');

    const error = await captureError(() =>
      clinic.schedule(ana, monday(9, 0), 'Limpeza'),
    );

    expect(error).toBeInstanceOf(ConflictException);
    expect(error.getResponse().conflicts).toHaveLength(1);
    expect(clinic.appointments).toHaveLength(1);
  });
});
