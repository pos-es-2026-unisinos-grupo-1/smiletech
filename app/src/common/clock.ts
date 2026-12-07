export const CLOCK = Symbol('CLOCK');

/** Fonte da hora atual. Os testes trocam por um relógio fixo. */
export interface Clock {
  now(): Date;
}

export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
