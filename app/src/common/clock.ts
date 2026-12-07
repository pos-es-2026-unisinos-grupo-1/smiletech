export const CLOCK = Symbol('CLOCK');

/**
 * Fonte da hora atual. Os testes trocam por um relógio fixo.
 * A hora devolvida é lida como hora local da clínica; o fuso do processo é fixado por
 * applyClinicTimezone() em cada ponto de entrada.
 */
export interface Clock {
  now(): Date;
}

export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
