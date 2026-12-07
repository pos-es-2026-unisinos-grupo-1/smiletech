import type { DayPeriod } from '../appointments/domain/day-period';
import { Extraction, PeriodTerm, WEEKDAYS } from './extraction';
import { normalize, significantWords } from './text';

/**
 * Transforma os termos extraídos em intenção: dentista do cadastro e data do calendário.
 * São funções puras, usadas do mesmo jeito para a saída do LLM e para a do fallback (ADR 0002).
 */

export interface DentistRef {
  id: number;
  name: string;
  specialty: string;
}

export interface DentistResolution {
  dentist: DentistRef | null;
  /** Aviso fixo, nunca com texto vindo do modelo. */
  warning: string | null;
}

/** Jeitos comuns de citar cada especialidade. A chave é a especialidade sem acento. */
const SPECIALTY_ALIASES: Record<string, readonly string[]> = {
  ortodontia: ['ortodontista', 'aparelho'],
  endodontia: ['endodontista', 'canal'],
  odontopediatria: ['odontopediatra', 'pediatra', 'crianca'],
  implantodontia: ['implantodontista', 'implante'],
};

const specialtyTermsOf = (dentist: DentistRef): string[] => {
  const specialty = normalize(dentist.specialty);
  return [specialty, ...(SPECIALTY_ALIASES[specialty] ?? [])];
};

/** Termos pelos quais os dentistas do cadastro podem ser citados (para o interpretador por regras). */
export function knownDentistTerms(dentists: readonly DentistRef[]): string[] {
  const terms = dentists.flatMap((dentist) => [
    ...significantWords(dentist.name),
    ...specialtyTermsOf(dentist),
  ]);
  return [...new Set(terms)];
}

export function resolveDentist(term: string | null, dentists: readonly DentistRef[]): DentistResolution {
  const words = term ? significantWords(term) : [];
  if (words.length === 0) {
    return { dentist: null, warning: 'dentista não identificado' };
  }

  // Cada palavra citada precisa ser do nome ou da especialidade do mesmo dentista.
  const matches = dentists.filter((dentist) => {
    const ownWords = [...significantWords(dentist.name), ...specialtyTermsOf(dentist)];
    return words.every((word) => ownWords.includes(word));
  });

  if (matches.length === 1) {
    return { dentist: matches[0], warning: null };
  }
  if (matches.length > 1) {
    const names = matches.map((dentist) => dentist.name).join(', ');
    return { dentist: null, warning: `mais de um dentista corresponde ao pedido: ${names}` };
  }
  return { dentist: null, warning: 'dentista não encontrado no cadastro' };
}

const DAY_PERIOD_BY_TERM: Record<PeriodTerm, DayPeriod> = {
  manha: 'MORNING',
  tarde: 'AFTERNOON',
  noite: 'EVENING',
};

export function toDayPeriod(term: PeriodTerm | null): DayPeriod | null {
  return term ? DAY_PERIOD_BY_TERM[term] : null;
}

const RELATIVE_DAY_OFFSET = { hoje: 0, amanha: 1, depois_de_amanha: 2 } as const;

const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Devolve a data só se ela existir no calendário (31/02 não existe). */
function calendarDate(year: number, monthIndex: number, day: number): Date | null {
  const date = new Date(year, monthIndex, day);
  return date.getMonth() === ((monthIndex % 12) + 12) % 12 && date.getDate() === day ? date : null;
}

/**
 * Regras de data da SPEC (seção 7). Quando o texto traz mais de uma indicação,
 * vale a mais específica: dia do mês, depois dia relativo, depois dia da semana.
 */
export function resolveDate(extraction: Extraction, referenceDate: Date): Date | null {
  const reference = startOfDay(referenceDate);
  const { dayOfMonth, month, relativeDay, weekday } = extraction;

  if (dayOfMonth !== null && month !== null) {
    // "15/12": essa data no ano da referência, ou no seguinte se já passou.
    for (const year of [reference.getFullYear(), reference.getFullYear() + 1]) {
      const date = calendarDate(year, month - 1, dayOfMonth);
      if (date && date >= reference) {
        return date;
      }
    }
    return null;
  }

  if (dayOfMonth !== null) {
    // "dia 15": o próximo dia 15 a partir da referência (meses sem esse dia são pulados).
    for (let offset = 0; offset <= 12; offset += 1) {
      const date = calendarDate(reference.getFullYear(), reference.getMonth() + offset, dayOfMonth);
      if (date && date >= reference) {
        return date;
      }
    }
    return null;
  }

  if (relativeDay !== null) {
    const date = new Date(reference);
    date.setDate(date.getDate() + RELATIVE_DAY_OFFSET[relativeDay]);
    return date;
  }

  if (weekday !== null) {
    // Próxima ocorrência estritamente depois da referência.
    const distance = (WEEKDAYS.indexOf(weekday) - reference.getDay() + 7) % 7 || 7;
    const date = new Date(reference);
    date.setDate(date.getDate() + distance);
    return date;
  }

  return null;
}
