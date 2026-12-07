/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-return */
import { ConflictException, ServiceUnavailableException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppointmentsService } from './appointments.service';
import { Clock } from './providers/clock.provider';
import { PrismaService } from '../../prisma/prisma.service';
import { BffService } from '../bff/bff.service';
import {
  DistributedLockService,
  RedisClientLike,
} from '../../infrastructure/redis/distributed-lock.service';
import { RabbitMqService } from '../../infrastructure/messaging/rabbitmq.service';

/**
 * Simulador em memória do Redis para validar exclusão mútua real sob concorrência.
 * Como o Event Loop do Node executa cada operação síncrona `set`/`eval` atomicamente,
 * múltiplas chamadas concorrentes com `Promise.all` competem de fato pelo mesmo lock.
 */
class InMemoryRedis implements RedisClientLike {
  private readonly store = new Map<
    string,
    { value: string; expiresAt: number }
  >();
  public failNextSet = false;

  private pruneIfExpired(key: string) {
    const entry = this.store.get(key);
    if (entry && entry.expiresAt <= Date.now()) {
      this.store.delete(key);
    }
  }

  set(
    key: string,
    value: string,
    expiryMode: 'PX' | 'EX',
    duration: number,
    setMode: 'NX',
  ): Promise<'OK' | null> {
    if (this.failNextSet) {
      return Promise.reject(new Error('Redis ECONNREFUSED'));
    }

    this.pruneIfExpired(key);
    if (setMode === 'NX' && this.store.has(key)) {
      return Promise.resolve(null);
    }

    const ttlMs = expiryMode === 'PX' ? duration : duration * 1000;
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
    return Promise.resolve('OK');
  }

  eval(
    _script: string,
    _numKeys: number,
    ...args: (string | number)[]
  ): Promise<number> {
    const key = String(args[0]);
    const expectedToken = String(args[1]);
    this.pruneIfExpired(key);

    const entry = this.store.get(key);
    if (entry && entry.value === expectedToken) {
      this.store.delete(key);
      return Promise.resolve(1);
    }
    return Promise.resolve(0);
  }

  del(...keys: string[]): Promise<number> {
    let deleted = 0;
    for (const key of keys) {
      if (this.store.delete(key)) {
        deleted += 1;
      }
    }
    return Promise.resolve(deleted);
  }

  ping(): Promise<string> {
    return Promise.resolve('PONG');
  }

  quit(): Promise<'OK'> {
    return Promise.resolve('OK');
  }

  disconnect(): void {
    // no-op
  }
}

describe('Concorrência em Agendamentos Distribuídos (Redis Lock + BFF + RabbitMQ)', () => {
  const CLINIC_ID = 'clinic-1';
  const ADMIN_ID = 'admin-1';
  const DENTIST_ID = 'den-cassio';
  const PATIENT_ID = 'pac-carlos';
  const NOW = new Date(2026, 9, 1, 8, 0);
  const targetDay = (hours: number, minutes = 0) =>
    new Date(2026, 9, 5, hours, minutes);

  let fakeRedis: InMemoryRedis;
  let appointments: any[];
  let appointmentsService: AppointmentsService;
  let bffService: BffService;
  let publishSpy: jest.Mock;

  beforeEach(async () => {
    fakeRedis = new InMemoryRedis();
    appointments = [];
    publishSpy = jest.fn().mockResolvedValue(true);

    const dentist = {
      id: DENTIST_ID,
      name: 'Dr. Cassio Fiuza',
      role: 'DENTIST',
      active: true,
    };
    const patient = {
      id: PATIENT_ID,
      name: 'Carlos Alberto Silva',
      email: 'carlos.alberto@gmail.com',
      clinicId: CLINIC_ID,
      active: true,
    };
    const mondaySchedule = {
      id: 'sch-1',
      clinicId: CLINIC_ID,
      dentistId: DENTIST_ID,
      dayOfWeek: 1,
      startTime: '08:00',
      endTime: '18:00',
      slotIntervalMinutes: 30,
    };

    const fakePrisma: any = {
      clinic: {
        findUnique: jest.fn(() =>
          Promise.resolve({ id: CLINIC_ID, name: 'Clínica SmileTech Central' }),
        ),
      },
      patient: {
        findUnique: jest.fn(() => Promise.resolve(patient)),
        findFirst: jest.fn(() => Promise.resolve(patient)),
      },
      user: {
        findFirst: jest.fn(({ where }: any) => {
          if (where?.role === 'ADMIN') {
            return Promise.resolve({
              id: ADMIN_ID,
              name: 'Admin SmileTech',
              role: 'ADMIN',
              active: true,
            });
          }
          return Promise.resolve(dentist);
        }),
      },
      dentistSchedule: {
        findMany: jest.fn(async () => {
          // Simula latência de I/O que provocaria race condition sem o lock distribuído
          await new Promise((r) => setTimeout(r, 8));
          return [mondaySchedule];
        }),
      },
      scheduleBlock: {
        findMany: jest.fn(() => Promise.resolve([])),
      },
      appointment: {
        findMany: jest.fn(async () => {
          await new Promise((r) => setTimeout(r, 8));
          return appointments.map((a) => ({
            ...a,
            patient: { name: patient.name },
          }));
        }),
        create: jest.fn(async ({ data }: any) => {
          // Pausa assíncrona entre leitura e escrita para expor qualquer falta de lock
          await new Promise((r) => setTimeout(r, 12));
          const created = {
            id: `app-${appointments.length + 1}`,
            ...data,
            patient: {
              id: patient.id,
              name: patient.name,
              email: patient.email,
            },
            dentist: { id: dentist.id, name: dentist.name },
            clinic: { id: CLINIC_ID, name: 'Clínica SmileTech Central' },
          };
          appointments.push(created);
          return created;
        }),
      },
    };

    const lockService = new DistributedLockService(fakeRedis);

    const moduleRef = await Test.createTestingModule({
      providers: [
        AppointmentsService,
        BffService,
        { provide: PrismaService, useValue: fakePrisma },
        { provide: Clock, useValue: { now: () => NOW } },
        { provide: DistributedLockService, useValue: lockService },
        {
          provide: RabbitMqService,
          useValue: { publishAppointmentScheduled: publishSpy },
        },
      ],
    }).compile();

    appointmentsService = moduleRef.get(AppointmentsService);
    bffService = moduleRef.get(BffService);
  });

  it('serializa 10 requisições simultâneas no mesmo horário: exatamente 1 sucesso e 9 ConflictException', async () => {
    const slotIso = targetDay(9, 0).toISOString();

    const results = await Promise.allSettled(
      Array.from({ length: 10 }, (_, idx) =>
        appointmentsService.create(CLINIC_ID, ADMIN_ID, 'ADMIN', {
          patientId: PATIENT_ID,
          dentistId: DENTIST_ID,
          scheduledAt: slotIso,
          procedureType: `Limpeza #${idx + 1}`,
        }),
      ),
    );

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter(
      (r): r is PromiseRejectedResult => r.status === 'rejected',
    );

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(9);
    for (const failure of rejected) {
      expect(failure.reason).toBeInstanceOf(ConflictException);
    }
    expect(appointments).toHaveLength(1);
    expect(publishSpy).toHaveBeenCalledTimes(1);
  });

  it('permite agendar em horários distintos do mesmo dentista e dia sem falso conflito', async () => {
    const results = await Promise.all([
      appointmentsService.create(CLINIC_ID, ADMIN_ID, 'ADMIN', {
        patientId: PATIENT_ID,
        dentistId: DENTIST_ID,
        scheduledAt: targetDay(10, 0).toISOString(),
        procedureType: 'Avaliação',
      }),
      appointmentsService.create(CLINIC_ID, ADMIN_ID, 'ADMIN', {
        patientId: PATIENT_ID,
        dentistId: DENTIST_ID,
        scheduledAt: targetDay(11, 0).toISOString(),
        procedureType: 'Restauração',
      }),
    ]);

    expect(results).toHaveLength(2);
    expect(appointments).toHaveLength(2);
    expect(publishSpy).toHaveBeenCalledTimes(2);
  });

  it('serializa disputa concorrente entre Staff e BFF Mobile e bloqueia forceConflict no BFF', async () => {
    const slotDate = targetDay(14, 0);

    const results = await Promise.allSettled([
      appointmentsService.create(CLINIC_ID, ADMIN_ID, 'ADMIN', {
        patientId: PATIENT_ID,
        dentistId: DENTIST_ID,
        scheduledAt: slotDate.toISOString(),
        procedureType: 'Canal',
      }),
      bffService.createAppointment(PATIENT_ID, {
        dentist: 'Dr. Cassio Fiuza',
        date: '2026-10-05',
        time: '14:00',
        procedure: 'Limpeza',
        forceConflict: true,
      } as unknown as Parameters<BffService['createAppointment']>[1]),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter(
      (r): r is PromiseRejectedResult => r.status === 'rejected',
    );

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(ConflictException);
    expect(appointments).toHaveLength(1);
  });

  it('falha com 503 ServiceUnavailableException (fail-closed) quando Redis está indisponível', async () => {
    fakeRedis.failNextSet = true;

    await expect(
      appointmentsService.create(CLINIC_ID, ADMIN_ID, 'ADMIN', {
        patientId: PATIENT_ID,
        dentistId: DENTIST_ID,
        scheduledAt: targetDay(15, 0).toISOString(),
        procedureType: 'Limpeza',
      }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);

    expect(appointments).toHaveLength(0);
    expect(publishSpy).not.toHaveBeenCalled();
  });

  it('preserva o agendamento persistido quando RabbitMQ está indisponível (degradação graciosa)', async () => {
    publishSpy.mockResolvedValueOnce(false);

    const created = await appointmentsService.create(
      CLINIC_ID,
      ADMIN_ID,
      'ADMIN',
      {
        patientId: PATIENT_ID,
        dentistId: DENTIST_ID,
        scheduledAt: targetDay(16, 0).toISOString(),
        procedureType: 'Profilaxia',
      },
    );

    expect(created.id).toBe('app-1');
    expect(appointments).toHaveLength(1);
    expect(publishSpy).toHaveBeenCalledTimes(1);
  });
});
