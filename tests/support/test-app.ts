import { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../app/src/app.module';
import { CLOCK, Clock } from '../../app/src/common/clock';
import { APP_CONFIG, AppConfig } from '../../app/src/config/app-config';
import { setupApp, setupOpenApi } from '../../app/src/config/setup-app';
import { LLM_CLIENT, LlmClient } from '../../app/src/interpretation/llm-client';
import { FixedClock } from './fixed-clock';

export const TEST_API_KEY = 'chave-de-teste-0123456789';

export const TEST_CONFIG: AppConfig = {
  host: '127.0.0.1',
  port: 0,
  apiKey: TEST_API_KEY,
  databasePath: ':memory:',
  // Os testes não dependem de modelo (RNF-06): o padrão é o LLM desligado.
  llm: { provider: 'none', baseUrl: 'http://127.0.0.1:11434', model: 'modelo-de-teste', timeoutMs: 1000 },
};

export interface TestAppOptions {
  config?: Partial<AppConfig>;
  /** Padrão: quinta-feira, 10/12/2026, 09:00. */
  clock?: Clock;
  /** Controllers só de teste, registrados ao lado dos da aplicação. */
  controllers?: Type<unknown>[];
  /** LLM simulado. Sem ele, vale o provedor da configuração de teste (desligado). */
  llm?: LlmClient;
}

/** Sobe a aplicação inteira com banco em memória e relógio fixo, sem abrir porta. */
export async function createTestApp(options: TestAppOptions = {}): Promise<INestApplication> {
  let builder = Test.createTestingModule({
    imports: [AppModule],
    controllers: options.controllers ?? [],
  })
    .overrideProvider(APP_CONFIG)
    .useValue({ ...TEST_CONFIG, ...options.config })
    .overrideProvider(CLOCK)
    .useValue(options.clock ?? new FixedClock());
  if (options.llm) {
    builder = builder.overrideProvider(LLM_CLIENT).useValue(options.llm);
  }
  const moduleRef = await builder.compile();

  const app = moduleRef.createNestApplication();
  app.useLogger(false);
  setupApp(app);
  setupOpenApi(app);
  await app.init();
  return app;
}
