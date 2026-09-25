import { AppointmentScheduler } from './appointment-scheduler';
import {
  AppointmentConflictError,
  BlockedTimeError,
  OutsideScheduleError,
  PastTimeError,
  ScheduleNotConfiguredError,
  SchedulingError,
} from './scheduling-errors';
import {
  SchedulingContext,
  SchedulingRequest,
  SchedulingRule,
} from './rules/scheduling-rule';

const monday = (hours: number, minutes = 0) =>
  new Date(2026, 9, 5, hours, minutes);

function request(
  overrides: Partial<SchedulingRequest> = {},
): SchedulingRequest {
  return {
    scheduledAt: monday(9),
    now: new Date(2026, 9, 1, 8, 0),
    weeklySchedule: [
      {
        dayOfWeek: 1,
        startTime: '08:00',
        endTime: '12:00',
        slotIntervalMinutes: 30,
      },
    ],
    blocks: [],
    appointments: [],
    ...overrides,
  };
}

const booked = (id: string, start: Date, status = 'SCHEDULED') => ({
  id,
  scheduledAt: start,
  durationMinutes: 30,
  status,
});

describe('AppointmentScheduler', () => {
  const scheduler = AppointmentScheduler.forNewTime();

  it('devolve o período da consulta com a duração do intervalo da grade', () => {
    const plan = scheduler.plan(
      request({
        weeklySchedule: [
          {
            dayOfWeek: 1,
            startTime: '08:00',
            endTime: '12:00',
            slotIntervalMinutes: 45,
          },
        ],
        scheduledAt: monday(8, 45),
      }),
    );

    expect(plan.period.start).toEqual(monday(8, 45));
    expect(plan.period.end).toEqual(monday(9, 30));
    expect(plan.durationMinutes).toBe(45);
  });

  it('recusa quando o dentista não tem nenhuma grade configurada', () => {
    expect(() => scheduler.plan(request({ weeklySchedule: [] }))).toThrow(
      ScheduleNotConfiguredError,
    );
  });

  it('recusa horário fora da grade, inclusive em dia sem expediente', () => {
    expect(() => scheduler.plan(request({ scheduledAt: monday(14) }))).toThrow(
      OutsideScheduleError,
    );
    expect(() =>
      scheduler.plan(request({ scheduledAt: new Date(2026, 9, 6, 9) })),
    ).toThrow(OutsideScheduleError);
  });

  it('recusa horário que já passou ou que começa exatamente agora', () => {
    expect(() => scheduler.plan(request({ now: monday(10) }))).toThrow(
      PastTimeError,
    );
    expect(() => scheduler.plan(request({ now: monday(9) }))).toThrow(
      PastTimeError,
    );
  });

  it('recusa horário que se sobrepõe a um bloqueio', () => {
    const blocks = [{ startAt: monday(8, 45), endAt: monday(9, 15) }];

    expect(() => scheduler.plan(request({ blocks }))).toThrow(BlockedTimeError);
  });

  it('ignora bloqueio que apenas encosta no horário da consulta', () => {
    const blocks = [{ startAt: monday(8), endAt: monday(9) }];

    expect(() => scheduler.plan(request({ blocks }))).not.toThrow();
  });

  it('aponta todas as consultas que ocupam o horário', () => {
    const appointments = [
      booked('a', monday(9)),
      booked('b', monday(9), 'IN_PROGRESS'),
      booked('c', monday(9, 30)),
    ];

    let error: unknown;
    try {
      scheduler.plan(request({ appointments }));
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(AppointmentConflictError);
    expect(
      (error as AppointmentConflictError).conflicts.map((c) => c.id),
    ).toEqual(['a', 'b']);
  });

  it.each(['SCHEDULED', 'CONFIRMED', 'WAITING', 'IN_PROGRESS', 'ATTENDED'])(
    'consulta com status %s ocupa o horário',
    (status) => {
      expect(() =>
        scheduler.plan(
          request({ appointments: [booked('a', monday(9), status)] }),
        ),
      ).toThrow(AppointmentConflictError);
    },
  );

  it('consulta cancelada libera o horário', () => {
    expect(() =>
      scheduler.plan(
        request({ appointments: [booked('a', monday(9), 'CANCELLED')] }),
      ),
    ).not.toThrow();
  });

  it('permite forçar o encaixe em caso de conflito', () => {
    expect(() =>
      scheduler.plan(
        request({
          appointments: [booked('a', monday(9))],
          forceConflict: true,
        }),
      ),
    ).not.toThrow();
  });

  it('não permite forçar o agendamento em horário bloqueado', () => {
    expect(() =>
      scheduler.plan(
        request({
          blocks: [{ startAt: monday(9), endAt: monday(10) }],
          forceConflict: true,
        }),
      ),
    ).toThrow(BlockedTimeError);
  });

  it('valida o horário passado antes da grade, do bloqueio e do conflito', () => {
    expect(() =>
      scheduler.plan(request({ scheduledAt: monday(14), now: monday(15) })),
    ).toThrow(PastTimeError);
  });

  it('forUnchangedTime não recusa consulta que já começou, mas mantém as demais regras', () => {
    const unchanged = AppointmentScheduler.forUnchangedTime();

    expect(() => unchanged.plan(request({ now: monday(10) }))).not.toThrow();
    expect(() =>
      unchanged.plan(request({ now: monday(10), scheduledAt: monday(14) })),
    ).toThrow(OutsideScheduleError);
  });

  it('isAvailable responde se o horário pode ser agendado sem forçar conflito', () => {
    expect(scheduler.isAvailable(request())).toBe(true);
    expect(
      scheduler.isAvailable(
        request({ appointments: [booked('a', monday(9))] }),
      ),
    ).toBe(false);
  });

  it('aceita novas regras sem alterar o agendador', () => {
    class OnlyMorningsRule implements SchedulingRule {
      check({ period }: SchedulingContext): void {
        if (period.start.getHours() >= 10) {
          throw new SchedulingError('Somente pela manhã.');
        }
      }
    }
    const custom = new AppointmentScheduler([new OnlyMorningsRule()]);

    expect(() =>
      custom.plan(request({ scheduledAt: monday(9) })),
    ).not.toThrow();
    expect(() => custom.plan(request({ scheduledAt: monday(10) }))).toThrow(
      'Somente pela manhã.',
    );
  });
});
