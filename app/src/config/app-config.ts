export const APP_CONFIG = Symbol('APP_CONFIG');

export interface AppConfig {
  /** Endereço em que a API escuta. Padrão: só a própria máquina. */
  host: string;
  port: number;
  apiKey: string;
  databasePath: string;
  llm: LlmConfig;
}

export const LLM_PROVIDERS = ['ollama', 'none'] as const;

export interface LlmConfig {
  /** 'none' desliga o LLM: a interpretação usa só as regras. */
  provider: (typeof LLM_PROVIDERS)[number];
  /** Endereço do Ollama. */
  baseUrl: string;
  model: string;
  /** Tempo máximo de espera pelo modelo; depois disso a API usa o fallback. */
  timeoutMs: number;
}

const MIN_API_KEY_LENGTH = 16;
/** Valor que vem no .env.example. Está público no repositório, então não vale como chave. */
export const EXAMPLE_API_KEY = 'troque-esta-chave-de-exemplo';

export class ConfigError extends Error {}

/** Lê e valida a configuração. Falha cedo: a API não sobe sem chave. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const apiKey = (env.API_KEY ?? '').trim();
  if (apiKey.length < MIN_API_KEY_LENGTH) {
    throw new ConfigError(
      `API_KEY ausente ou curta demais (mínimo de ${MIN_API_KEY_LENGTH} caracteres). Copie app/.env.example para app/.env.`,
    );
  }

  if (apiKey === EXAMPLE_API_KEY) {
    throw new ConfigError(
      'API_KEY ainda é o valor de exemplo, que é público. Rode "npm run setup -w app" para gerar uma chave ou edite app/.env.',
    );
  }

  const port = Number(env.PORT ?? 3100);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new ConfigError('PORT deve ser um número inteiro entre 1 e 65535.');
  }

  return {
    host: (env.HOST ?? '127.0.0.1').trim(),
    port,
    apiKey,
    databasePath: (env.DATABASE_PATH ?? 'data/agenda.db').trim(),
    llm: loadLlmConfig(env),
  };
}

function loadLlmConfig(env: NodeJS.ProcessEnv): LlmConfig {
  const provider = (env.LLM_PROVIDER ?? 'none').trim().toLowerCase();
  if (!LLM_PROVIDERS.includes(provider as LlmConfig['provider'])) {
    throw new ConfigError(`LLM_PROVIDER deve ser um destes: ${LLM_PROVIDERS.join(', ')}.`);
  }

  const baseUrl = (env.OLLAMA_URL ?? 'http://127.0.0.1:11434').trim().replace(/\/+$/, '');
  if (!/^https?:\/\/[^\s/]+/.test(baseUrl)) {
    throw new ConfigError('OLLAMA_URL deve ser um endereço http ou https.');
  }

  const model = (env.LLM_MODEL ?? 'qwen2.5:3b').trim();
  if (model.length === 0) {
    throw new ConfigError('LLM_MODEL não pode ficar vazio.');
  }

  const timeoutMs = Number(env.LLM_TIMEOUT_MS ?? 20000);
  if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 120000) {
    throw new ConfigError('LLM_TIMEOUT_MS deve ser um número inteiro entre 100 e 120000.');
  }

  return { provider: provider as LlmConfig['provider'], baseUrl, model, timeoutMs };
}
