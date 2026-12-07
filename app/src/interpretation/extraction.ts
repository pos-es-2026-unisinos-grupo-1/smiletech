/**
 * O que o modelo (ou o interpretador por regras) extrai do texto do pedido.
 * São só termos citados no texto: nenhuma data calculada, nenhum identificador (ADR 0002).
 */

/** O índice de cada dia é o mesmo de Date.getDay(). */
export const WEEKDAYS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'] as const;
export const RELATIVE_DAYS = ['hoje', 'amanha', 'depois_de_amanha'] as const;
export const PERIOD_TERMS = ['manha', 'tarde', 'noite'] as const;

export type Weekday = (typeof WEEKDAYS)[number];
export type RelativeDay = (typeof RELATIVE_DAYS)[number];
export type PeriodTerm = (typeof PERIOD_TERMS)[number];

export interface Extraction {
  /** Nome ou especialidade citada, como está no texto. */
  dentist: string | null;
  weekday: Weekday | null;
  relativeDay: RelativeDay | null;
  dayOfMonth: number | null;
  month: number | null;
  period: PeriodTerm | null;
  /** HH:mm, 24 horas. */
  time: string | null;
}

export const EMPTY_EXTRACTION: Extraction = {
  dentist: null,
  weekday: null,
  relativeDay: null,
  dayOfMonth: null,
  month: null,
  period: null,
  time: null,
};

const MAX_DENTIST_TERM_LENGTH = 80;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const nullable = (schema: object) => ({ anyOf: [schema, { type: 'null' }] });

/** Schema enviado ao provedor para ele restringir a geração. A validação de verdade é parseExtraction. */
export const EXTRACTION_JSON_SCHEMA = {
  type: 'object',
  properties: {
    dentist: nullable({ type: 'string' }),
    weekday: nullable({ type: 'string', enum: WEEKDAYS }),
    relativeDay: nullable({ type: 'string', enum: RELATIVE_DAYS }),
    dayOfMonth: nullable({ type: 'integer', minimum: 1, maximum: 31 }),
    month: nullable({ type: 'integer', minimum: 1, maximum: 12 }),
    period: nullable({ type: 'string', enum: PERIOD_TERMS }),
    time: nullable({ type: 'string' }),
  },
  required: ['dentist', 'weekday', 'relativeDay', 'dayOfMonth', 'month', 'period', 'time'],
} as const;

/** Marca interna: valor fora do domínio. */
const INVALID = Symbol('invalid');
type Checked<T> = T | null | typeof INVALID;

/** Modelos pequenos às vezes devolvem "" no lugar de null; os dois significam "não citado". */
const isAbsent = (value: unknown): boolean => value === null || value === '';

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): Checked<T> {
  if (isAbsent(value)) {
    return null;
  }
  return allowed.includes(value as T) ? (value as T) : INVALID;
}

function integerBetween(value: unknown, min: number, max: number): Checked<number> {
  if (isAbsent(value)) {
    return null;
  }
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
    ? value
    : INVALID;
}

function dentistTerm(value: unknown): Checked<string> {
  if (isAbsent(value)) {
    return null;
  }
  if (typeof value !== 'string') {
    return INVALID;
  }
  const term = value.trim();
  if (term.length === 0) {
    return null;
  }
  return term.length <= MAX_DENTIST_TERM_LENGTH ? term : INVALID;
}

function timeOfDay(value: unknown): Checked<string> {
  if (isAbsent(value)) {
    return null;
  }
  return typeof value === 'string' && TIME_PATTERN.test(value) ? value : INVALID;
}

/**
 * Valida o texto devolvido pelo modelo (RN-09).
 * Precisa ser um objeto JSON com os sete campos. Campo a mais é descartado;
 * campo faltando ou valor fora do domínio invalida a saída inteira (devolve null).
 */
export function parseExtraction(raw: string): Extraction | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return null;
  }

  const source = data as Record<string, unknown>;
  const hasAllFields = EXTRACTION_JSON_SCHEMA.required.every((field) =>
    Object.prototype.hasOwnProperty.call(source, field),
  );
  if (!hasAllFields) {
    return null;
  }

  const checked = {
    dentist: dentistTerm(source.dentist),
    weekday: oneOf(source.weekday, WEEKDAYS),
    relativeDay: oneOf(source.relativeDay, RELATIVE_DAYS),
    dayOfMonth: integerBetween(source.dayOfMonth, 1, 31),
    month: integerBetween(source.month, 1, 12),
    period: oneOf(source.period, PERIOD_TERMS),
    time: timeOfDay(source.time),
  };

  if (Object.values(checked).some((value) => value === INVALID)) {
    return null;
  }
  return checked as Extraction;
}
