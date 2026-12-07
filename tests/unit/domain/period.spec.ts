import { Period } from '../../../app/src/appointments/domain/period';

const at = (hours: number, minutes = 0) => new Date(2026, 9, 5, hours, minutes);

describe('Period', () => {
  it('cria um período a partir do início e da duração em minutos', () => {
    const period = Period.fromDuration(at(9), 30);

    expect(period.start).toEqual(at(9));
    expect(period.end).toEqual(at(9, 30));
  });

  it('não aceita fim anterior ou igual ao início', () => {
    expect(() => new Period(at(10), at(10))).toThrow(
      'O fim do período deve ser posterior ao início.',
    );
    expect(() => new Period(at(10), at(9))).toThrow(
      'O fim do período deve ser posterior ao início.',
    );
  });

  it.each([
    ['mesmo intervalo', at(9), at(9, 30), true],
    ['começa no meio', at(9, 15), at(9, 45), true],
    ['engloba o outro', at(8, 30), at(10), true],
    ['termina exatamente quando o outro começa', at(8, 30), at(9), false],
    ['começa exatamente quando o outro termina', at(9, 30), at(10), false],
  ])(
    'sobreposição com 09:00–09:30: %s',
    (_description, start: Date, end: Date, expected: boolean) => {
      const appointment = new Period(at(9), at(9, 30));

      expect(appointment.overlaps(new Period(start, end))).toBe(expected);
    },
  );
});
