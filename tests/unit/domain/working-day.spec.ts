import { WorkingDay } from '../../../app/src/appointments/domain/working-day';

const monday = (hours: number, minutes = 0) =>
  new Date(2026, 9, 5, hours, minutes);
const tuesday = (hours: number, minutes = 0) =>
  new Date(2026, 9, 6, hours, minutes);

describe('WorkingDay', () => {
  const workingDay = WorkingDay.from({
    dayOfWeek: 1,
    startTime: '08:00',
    endTime: '12:00',
    slotIntervalMinutes: 30,
  });

  it('usa o intervalo da grade como duração da consulta', () => {
    expect(workingDay.periodStartingAt(monday(11, 30)).end).toEqual(monday(12));
  });

  it('aceita horários alinhados aos intervalos, do início até o último intervalo do expediente', () => {
    expect(workingDay.accepts(monday(8))).toBe(true);
    expect(workingDay.accepts(monday(10, 30))).toBe(true);
    expect(workingDay.accepts(monday(11, 30))).toBe(true);
  });

  it('recusa horários antes do início ou a partir do fim do expediente', () => {
    expect(workingDay.accepts(monday(7, 30))).toBe(false);
    expect(workingDay.accepts(monday(12))).toBe(false);
    expect(workingDay.accepts(monday(14))).toBe(false);
  });

  it('recusa horários que não coincidem com o início de um intervalo', () => {
    expect(workingDay.accepts(monday(10, 15))).toBe(false);
    expect(workingDay.accepts(new Date(2026, 9, 5, 10, 0, 30))).toBe(false);
  });

  it('recusa horário cuja consulta terminaria depois do expediente', () => {
    const uneven = WorkingDay.from({
      dayOfWeek: 1,
      startTime: '08:00',
      endTime: '10:00',
      slotIntervalMinutes: 45,
    });
    expect(uneven.accepts(monday(8, 45))).toBe(true);
    expect(uneven.accepts(monday(9, 30))).toBe(false);
  });

  it('recusa horários em outro dia da semana', () => {
    expect(workingDay.accepts(tuesday(9))).toBe(false);
  });

  it('lista os inícios de todos os intervalos do expediente na data informada', () => {
    const slots = WorkingDay.from({
      dayOfWeek: 1,
      startTime: '08:00',
      endTime: '10:00',
      slotIntervalMinutes: 45,
    }).slotStartsOn(monday(0));

    // 09:30 ficaria até 10:15, depois do fim do expediente; não é oferecido.
    expect(slots).toEqual([monday(8), monday(8, 45)]);
  });
});
