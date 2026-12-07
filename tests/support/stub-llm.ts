import {
  LlmClient,
  LlmFailureReason,
  LlmRequest,
  LlmUnavailableError,
} from '../../app/src/interpretation/llm-client';

/** LLM simulado: responde o que o teste mandar e guarda o que recebeu. Começa indisponível. */
export class StubLlmClient implements LlmClient {
  readonly model = 'modelo-simulado';
  readonly requests: LlmRequest[] = [];
  private answer: () => Promise<string> = () =>
    Promise.reject(new LlmUnavailableError('unreachable', 'LLM simulado indisponível.'));

  respondWith(raw: string): this {
    this.answer = () => Promise.resolve(raw);
    return this;
  }

  failWith(reason: LlmFailureReason): this {
    this.answer = () => Promise.reject(new LlmUnavailableError(reason, `LLM simulado: ${reason}.`));
    return this;
  }

  complete(request: LlmRequest): Promise<string> {
    this.requests.push(request);
    return this.answer();
  }
}
