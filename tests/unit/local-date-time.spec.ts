import {
  formatLocalDate,
  formatLocalDateTime,
  parseLocalDate,
  parseLocalDateTime,
} from '../../app/src/common/local-date-time';

describe('datas em hora local', () => {
  it('converte data e hora nos dois sentidos', () => {
    const date = parseLocalDateTime('2026-12-15T14:30');
    expect(date).toEqual(new Date(2026, 11, 15, 14, 30));
    expect(formatLocalDateTime(date as Date)).toBe('2026-12-15T14:30');
  });

  it('converte data nos dois sentidos, com zeros à esquerda', () => {
    const date = parseLocalDate('2026-03-05');
    expect(date).toEqual(new Date(2026, 2, 5));
    expect(formatLocalDate(date as Date)).toBe('2026-03-05');
  });

  it.each(['15/12/2026', '2026-12-15T14:00', '2026-02-30', '2026-13-01', '', null, 20261215])(
    'recusa data inválida: %p',
    (value) => {
      expect(parseLocalDate(value)).toBeNull();
    },
  );

  it.each(['2026-12-15', '2026-12-15T24:00', '2026-12-15T14:60', '2026-12-15T14:00:00', '2026-12-15 14:00', undefined])(
    'recusa data e hora inválidas: %p',
    (value) => {
      expect(parseLocalDateTime(value)).toBeNull();
    },
  );
});
