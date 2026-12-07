export const LLM_CLIENT = Symbol('LLM_CLIENT');

export interface LlmRequest {
  /** Instrução fixa, escrita por nós. */
  system: string;
  /** Mensagem com o texto do usuário já delimitado. */
  user: string;
  /** JSON Schema da resposta esperada, para provedores que restringem a geração. */
  schema: object;
}

export type LlmFailureReason = 'disabled' | 'unreachable' | 'timeout' | 'bad_response';

/** O provedor não respondeu de forma utilizável. Quem chama cai no interpretador por regras (RN-10). */
export class LlmUnavailableError extends Error {
  constructor(
    readonly reason: LlmFailureReason,
    message: string,
  ) {
    super(message);
    this.name = 'LlmUnavailableError';
  }
}

/** Provedor de LLM. Trocar de provedor é escrever outra implementação desta interface (ADR 0002). */
export interface LlmClient {
  /** Nome do modelo; null quando não há modelo. */
  readonly model: string | null;
  /** Devolve o texto bruto gerado pelo modelo. Lança LlmUnavailableError em qualquer falha. */
  complete(request: LlmRequest): Promise<string>;
}

/** LLM_PROVIDER=none: a API funciona só com o interpretador por regras. */
export class DisabledLlmClient implements LlmClient {
  readonly model = null;

  complete(): Promise<string> {
    return Promise.reject(new LlmUnavailableError('disabled', 'LLM desligado (LLM_PROVIDER=none).'));
  }
}
