export const DAY_PERIODS = ['MORNING', 'AFTERNOON', 'EVENING'] as const;
export type DayPeriod = (typeof DAY_PERIODS)[number];

/** Manhã até 11:59, tarde de 12:00 a 17:59, noite a partir das 18:00 (SPEC, seção 7). */
export function periodOf(date: Date): DayPeriod {
  const hour = date.getHours();
  if (hour < 12) {
    return 'MORNING';
  }
  return hour < 18 ? 'AFTERNOON' : 'EVENING';
}
