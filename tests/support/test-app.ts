import { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../app/src/app.module';
import { CLOCK, Clock } from '../../app/src/common/clock';
import { APP_CONFIG, AppConfig } from '../../app/src/config/app-config';
import { setupApp, setupOpenApi } from '../../app/src/config/setup-app';
import { FixedClock } from './fixed-clock';

export const TEST_API_KEY = 'chave-de-teste-0123456789';

export const TEST_CONFIG: AppConfig = {
  host: '127.0.0.1',
  port: 0,
  apiKey: TEST_API_KEY,
  databasePath: ':memory:',
};

export interface TestAppOptions {
  config?: Partial<AppConfig>;
  /** Padrão: quinta-feira, 10/12/2026, 09:00. */
  clock?: Clock;
  /** Controllers só de teste, registrados ao lado dos da aplicação. */
  controllers?: Type<unknown>[];
}

/** Sobe a aplicação inteira com banco em memória e relógio fixo, sem abrir porta. */
export async function createTestApp(options: TestAppOptions = {}): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
    controllers: options.controllers ?? [],
  })
    .overrideProvider(APP_CONFIG)
    .useValue({ ...TEST_CONFIG, ...options.config })
    .overrideProvider(CLOCK)
    .useValue(options.clock ?? new FixedClock())
    .compile();

  const app = moduleRef.createNestApplication();
  app.useLogger(false);
  setupApp(app);
  setupOpenApi(app);
  await app.init();
  return app;
}
