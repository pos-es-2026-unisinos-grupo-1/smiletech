import { AppointmentScheduler } from '../../../app/src/appointments/domain/appointment-scheduler';
import {
  AppointmentConflictError,
  OutsideScheduleError,
  PastTimeError,
  ScheduleNotConfiguredError,
  SchedulingError,
} from '../../../app/src/appointments/domain/scheduling-errors';
import {
  SchedulingContext,
  SchedulingRequest,
  SchedulingRule,
} from '../../../app/src/appointments/domain/rules/scheduling-rule';

// Adaptado de backend/src/modules/appointments/domain/appointment-scheduler.spec.ts
// (saíram os casos de bloqueio de agenda e de encaixe forçado).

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
    appointments: [],
    ...overrides,
  };
}

const booked = (id: number, start: Date, status = 'SCHEDULED') => ({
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

  it('aponta todas as consultas que ocupam o horário', () => {
    const appointments = [
      booked(1, monday(9)),
      booked(2, monday(9), 'CONFIRMED'),
      booked(3, monday(9, 30)),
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
    ).toEqual([1, 2]);
  });

  it.each(['SCHEDULED', 'CONFIRMED'])(
    'consulta com status %s ocupa o horário',
    (status) => {
      expect(() =>
        scheduler.plan(
          request({ appointments: [booked(1, monday(9), status)] }),
        ),
      ).toThrow(AppointmentConflictError);
    },
  );

  it('consulta cancelada libera o horário', () => {
    expect(() =>
      scheduler.plan(
        request({ appointments: [booked(1, monday(9), 'CANCELLED')] }),
      ),
    ).not.toThrow();
  });

  it('valida o horário passado antes da grade e do conflito', () => {
    expect(() =>
      scheduler.plan(request({ scheduledAt: monday(14), now: monday(15) })),
    ).toThrow(PastTimeError);
  });

  it('isAvailable responde se o horário pode ser agendado', () => {
    expect(scheduler.isAvailable(request())).toBe(true);
    expect(
      scheduler.isAvailable(request({ appointments: [booked(1, monday(9))] })),
    ).toBe(false);
  });

  it('isAvailable não esconde erro que não é de agendamento', () => {
    class BrokenRule implements SchedulingRule {
      check(): void {
        throw new TypeError('defeito');
      }
    }
    expect(() =>
      new AppointmentScheduler([new BrokenRule()]).isAvailable(request()),
    ).toThrow(TypeError);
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
