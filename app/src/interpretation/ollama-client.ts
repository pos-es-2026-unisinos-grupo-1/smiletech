import { LlmClient, LlmRequest, LlmUnavailableError } from './llm-client';

export interface OllamaOptions {
  baseUrl: string;
  model: string;
  timeoutMs: number;
}

export type FetchFn = typeof fetch;

/** Limite de texto gerado: o JSON de extração cabe com folga. */
const MAX_OUTPUT_TOKENS = 160;

/**
 * Cliente do Ollama (API /api/chat). O modelo não recebe ferramentas nem acesso a dados:
 * entra uma instrução e um texto, sai um texto.
 */
export class OllamaClient implements LlmClient {
  constructor(
    private readonly options: OllamaOptions,
    /** Recebido por parâmetro para os testes não abrirem conexão. */
    private readonly fetchFn: FetchFn = fetch,
  ) {}

  get model(): string {
    return this.options.model;
  }

  async complete(request: LlmRequest): Promise<string> {
    let response: Response;
    try {
      response = await this.fetchFn(`${this.options.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          model: this.options.model,
          stream: false,
          format: request.schema,
          keep_alive: '10m',
          options: { temperature: 0, num_predict: MAX_OUTPUT_TOKENS },
          messages: [
            { role: 'system', content: request.system },
            { role: 'user', content: request.user },
          ],
        }),
        signal: AbortSignal.timeout(this.options.timeoutMs),
      });
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'TimeoutError';
      throw timedOut
        ? new LlmUnavailableError('timeout', `Ollama não respondeu em ${this.options.timeoutMs} ms.`)
        : new LlmUnavailableError('unreachable', 'Ollama inacessível.');
    }

    if (!response.ok) {
      throw new LlmUnavailableError('bad_response', `Ollama respondeu com status ${response.status}.`);
    }

    let content: unknown;
    try {
      const body = (await response.json()) as { message?: { content?: unknown } };
      content = body?.message?.content;
    } catch {
      throw new LlmUnavailableError('bad_response', 'Ollama devolveu um corpo que não é JSON.');
    }
    if (typeof content !== 'string') {
      throw new LlmUnavailableError('bad_response', 'Ollama devolveu uma resposta sem conteúdo.');
    }
    return content;
  }
}
