import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { AvailabilityService } from '../appointments/availability.service';
import type { DayPeriod } from '../appointments/domain/day-period';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { formatLocalDate, parseLocalDate } from '../common/local-date-time';
import { DentistsService } from '../dentists/dentists.service';
import { Extraction, EXTRACTION_JSON_SCHEMA, parseExtraction } from './extraction';
import { knownDentistTerms, resolveDate, resolveDentist, toDayPeriod } from './intent-resolver';
import { LLM_CLIENT, LlmUnavailableError } from './llm-client';
import type { LlmClient, LlmFailureReason } from './llm-client';
import { buildUserMessage, SYSTEM_PROMPT } from './prompt';
import { extractByRules } from './rule-based-extractor';

export const MIN_TEXT_LENGTH = 3;
export const MAX_TEXT_LENGTH = 500;
const MAX_SUGGESTED_SLOTS = 5;

export interface InterpretInput {
  text: string;
  /** YYYY-MM-DD. Padrão: hoje, pelo relógio da clínica. */
  referenceDate?: string;
}

export interface Intent {
  dentistId: number | null;
  dentistName: string | null;
  date: string | null;
  period: DayPeriod | null;
  time: string | null;
}

/** Resposta de E8, no formato do contrato (SPEC, seção 7). */
export interface Interpretation {
  source: 'llm' | 'fallback';
  model: string | null;
  intent: Intent;
  suggestedSlots: string[];
  warnings: string[];
}

/** Por que o fallback foi usado. 'invalid_output' = o modelo respondeu, mas fora do schema. */
export type FallbackReason = LlmFailureReason | 'invalid_output';

/** Interpretação com dados de diagnóstico, para a avaliação em evals/. Não vai para a resposta da API. */
export interface InterpretationTrace {
  interpretation: Interpretation;
  fallbackReason: FallbackReason | null;
  /** Tempo gasto na chamada ao LLM, mesmo quando ela falha. */
  llmLatencyMs: number;
}

const minutesOf = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

@Injectable()
export class InterpretationService {
  private readonly logger = new Logger('Interpretação');

  constructor(
    @Inject(LLM_CLIENT) private readonly llm: LlmClient,
    private readonly dentists: DentistsService,
    private readonly availability: AvailabilityService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** Interpreta o pedido. Somente leitura: nunca cria, altera nem cancela consulta (RN-08). */
  async interpret(input: InterpretInput): Promise<Interpretation> {
    return (await this.interpretWithTrace(input)).interpretation;
  }

  async interpretWithTrace(input: InterpretInput): Promise<InterpretationTrace> {
    // O serviço valida a própria entrada: ele também é chamado sem DTO, pelo servidor MCP.
    const text = typeof input.text === 'string' ? input.text.trim() : '';
    if (text.length < MIN_TEXT_LENGTH || text.length > MAX_TEXT_LENGTH) {
      throw new BadRequestException(
        `text: informe de ${MIN_TEXT_LENGTH} a ${MAX_TEXT_LENGTH} caracteres.`,
      );
    }
    const referenceDate =
      input.referenceDate === undefined ? this.clock.now() : parseLocalDate(input.referenceDate);
    if (!referenceDate) {
      throw new BadRequestException('referenceDate: use uma data válida no formato YYYY-MM-DD.');
    }

    const dentists = this.dentists.list();
    const startedAt = Date.now();
    const attempt = await this.extractWithLlm(text);
    const llmLatencyMs = Date.now() - startedAt;

    const extraction = attempt.extraction ?? extractByRules(text, knownDentistTerms(dentists));
    const usedLlm = attempt.extraction !== null;

    const warnings: string[] = [];
    const { dentist, warning: dentistWarning } = resolveDentist(extraction.dentist, dentists);
    if (dentistWarning) {
      warnings.push(dentistWarning);
    }
    const date = resolveDate(extraction, referenceDate);
    if (!date) {
      warnings.push('data não identificada');
    }
    const period = toDayPeriod(extraction.period);

    let suggestedSlots: string[] = [];
    if (dentist && date) {
      suggestedSlots = this.suggestSlots(dentist.id, date, period, extraction.time, warnings);
    }

    return {
      interpretation: {
        source: usedLlm ? 'llm' : 'fallback',
        model: usedLlm ? this.llm.model : null,
        intent: {
          dentistId: dentist?.id ?? null,
          dentistName: dentist?.name ?? null,
          date: date ? formatLocalDate(date) : null,
          period,
          time: extraction.time,
        },
        suggestedSlots,
        warnings,
      },
      fallbackReason: attempt.reason,
      llmLatencyMs,
    };
  }

  /** Chama o modelo e valida a saída. Qualquer falha devolve o motivo, e quem chama usa o fallback (RN-10). */
  private async extractWithLlm(
    text: string,
  ): Promise<{ extraction: Extraction | null; reason: FallbackReason | null }> {
    let raw: string;
    try {
      raw = await this.llm.complete({
        system: SYSTEM_PROMPT,
        user: buildUserMessage(text),
        schema: EXTRACTION_JSON_SCHEMA,
      });
    } catch (error) {
      const reason = error instanceof LlmUnavailableError ? error.reason : 'unreachable';
      if (reason !== 'disabled') {
        // Só o motivo vai para o log: o texto do pedido pode ter dado pessoal.
        this.logger.warn(`LLM indisponível (${reason}); usando o interpretador por regras.`);
      }
      return { extraction: null, reason };
    }

    const extraction = parseExtraction(raw);
    if (!extraction) {
      this.logger.warn('Saída do LLM fora do schema; usando o interpretador por regras.');
      return { extraction: null, reason: 'invalid_output' };
    }
    return { extraction, reason: null };
  }

  /** Até cinco horários livres, do mesmo serviço de E3. Com hora pedida, o mais próximo dela vem primeiro. */
  private suggestSlots(
    dentistId: number,
    date: Date,
    period: DayPeriod | null,
    time: string | null,
    warnings: string[],
  ): string[] {
    const free = this.availability.availableSlots(dentistId, date, period ?? undefined);
    if (free.length === 0) {
      warnings.push('nenhum horário livre para o pedido');
      return [];
    }
    if (time === null) {
      return free.slice(0, MAX_SUGGESTED_SLOTS);
    }

    const wanted = minutesOf(time);
    const distance = (slot: string) => Math.abs(minutesOf(slot.slice(11)) - wanted);
    const byDistance = [...free].sort((a, b) => distance(a) - distance(b) || a.localeCompare(b));
    if (distance(byDistance[0]) !== 0) {
      warnings.push('o horário pedido não está livre');
    }
    return byDistance.slice(0, MAX_SUGGESTED_SLOTS);
  }
}
