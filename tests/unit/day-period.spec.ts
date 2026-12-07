import { periodOf } from '../../app/src/appointments/domain/day-period';

describe('periodOf', () => {
  it.each([
    [8, 0, 'MORNING'],
    [11, 59, 'MORNING'],
    [12, 0, 'AFTERNOON'],
    [17, 59, 'AFTERNOON'],
    [18, 0, 'EVENING'],
    [21, 0, 'EVENING'],
  ])('%i:%i é %s', (hours, minutes, expected) => {
    expect(periodOf(new Date(2026, 11, 15, hours, minutes))).toBe(expected);
  });
});
