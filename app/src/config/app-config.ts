export const APP_CONFIG = Symbol('APP_CONFIG');

export interface AppConfig {
  /** Endereço em que a API escuta. Padrão: só a própria máquina. */
  host: string;
  port: number;
  apiKey: string;
  databasePath: string;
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
  };
}
