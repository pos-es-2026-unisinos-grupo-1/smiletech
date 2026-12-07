import { Extraction, PeriodTerm, RelativeDay, Weekday } from './extraction';
import { normalize } from './text';

/**
 * Interpretador determinístico (fallback, RN-10): expressões regulares e um dicionário
 * pequeno de termos em pt-BR. Produz a mesma estrutura que se pede ao modelo.
 * Não entende paráfrases nem erros de digitação; isso é o que o LLM acrescenta.
 */

const MONTHS = [
  'janeiro',
  'fevereiro',
  'marco',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

const WEEKDAY_PATTERN = /\b(domingo|segunda|terca|quarta|quinta|sexta|sabado)\b/;

const PERIOD_PATTERNS: ReadonlyArray<[PeriodTerm, RegExp]> = [
  ['manha', /\b(manha|cedo)\b/],
  ['tarde', /\b(tarde|depois do almoco)\b/],
  ['noite', /\bnoite\b/],
];

const escapeForRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function weekdayIn(text: string): Weekday | null {
  return (WEEKDAY_PATTERN.exec(text)?.[1] as Weekday | undefined) ?? null;
}

function relativeDayIn(text: string): RelativeDay | null {
  if (/\bdepois de amanha\b/.test(text)) {
    return 'depois_de_amanha';
  }
  if (/\bamanha\b/.test(text)) {
    return 'amanha';
  }
  return /\bhoje\b/.test(text) ? 'hoje' : null;
}

function periodIn(text: string): PeriodTerm | null {
  return PERIOD_PATTERNS.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
}

function dateIn(text: string): Pick<Extraction, 'dayOfMonth' | 'month'> {
  const inRange = (day: number, month: number | null) =>
    day >= 1 && day <= 31 && (month === null || (month >= 1 && month <= 12));

  // 15/12
  const numeric = /\b(\d{1,2})\s*\/\s*(\d{1,2})\b/.exec(text);
  if (numeric && inRange(Number(numeric[1]), Number(numeric[2]))) {
    return { dayOfMonth: Number(numeric[1]), month: Number(numeric[2]) };
  }

  // 15 de dezembro
  const named = new RegExp(`\\b(\\d{1,2})\\s+de\\s+(${MONTHS.join('|')})\\b`).exec(text);
  if (named && inRange(Number(named[1]), null)) {
    return { dayOfMonth: Number(named[1]), month: MONTHS.indexOf(named[2]) + 1 };
  }

  // dia 15
  const dayOnly = /\bdia\s+(\d{1,2})\b/.exec(text);
  if (dayOnly && inRange(Number(dayOnly[1]), null)) {
    return { dayOfMonth: Number(dayOnly[1]), month: null };
  }

  return { dayOfMonth: null, month: null };
}

function timeIn(text: string): string | null {
  if (/\bmeio[- ]dia\b/.test(text)) {
    return '12:00';
  }

  const match =
    /\b(\d{1,2}):(\d{2})\b/.exec(text) ?? // 14:30
    /\b(\d{1,2})\s*(?:horas|hora|hrs|hs|h)(?:\s*(\d{2}))?\b/.exec(text) ?? // 14h, 14h30, 14 horas
    /\bas\s+(\d{1,2})\b(?!\s*\/)/.exec(text); // às 14
  if (!match) {
    return null;
  }

  const hour = Number(match[1]);
  const minute = Number(match[2] ?? 0);
  if (hour > 23 || minute > 59) {
    return null;
  }
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function dentistIn(text: string, knownTerms: readonly string[]): string | null {
  // "Dra. Ana", "doutor Bruno": a palavra depois do título, e a seguinte se também for de um nome conhecido.
  const titled = /\b(?:dra?|doutora?)\b\.?\s+([a-z]+)(?:\s+([a-z]+))?/.exec(text);
  if (titled) {
    return titled[2] && knownTerms.includes(titled[2]) ? `${titled[1]} ${titled[2]}` : titled[1];
  }

  // Sem título: nomes e especialidades do cadastro que aparecem no texto, na ordem em que aparecem.
  const found = knownTerms
    .map((term) => ({ term, index: text.search(new RegExp(`\\b${escapeForRegExp(term)}\\b`)) }))
    .filter((item) => item.index >= 0)
    .sort((a, b) => a.index - b.index)
    .map((item) => item.term);
  return found.length > 0 ? found.join(' ') : null;
}

/**
 * @param knownTerms nomes e especialidades do cadastro, já sem acento (ver knownDentistTerms).
 */
export function extractByRules(text: string, knownTerms: readonly string[] = []): Extraction {
  const normalized = normalize(text);
  return {
    dentist: dentistIn(normalized, knownTerms),
    weekday: weekdayIn(normalized),
    relativeDay: relativeDayIn(normalized),
    ...dateIn(normalized),
    period: periodIn(normalized),
    time: timeIn(normalized),
  };
}
