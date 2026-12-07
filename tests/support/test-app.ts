import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../app/src/app.module';
import { APP_CONFIG, AppConfig } from '../../app/src/config/app-config';
import { setupApp } from '../../app/src/config/setup-app';

export const TEST_API_KEY = 'chave-de-teste-0123456789';

export const TEST_CONFIG: AppConfig = {
  port: 0,
  apiKey: TEST_API_KEY,
  databasePath: ':memory:',
};

/** Sobe a aplicação inteira com banco em memória, sem abrir porta. */
export async function createTestApp(
  overrides: Partial<AppConfig> = {},
): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(APP_CONFIG)
    .useValue({ ...TEST_CONFIG, ...overrides })
    .compile();

  const app = moduleRef.createNestApplication();
  setupApp(app);
  await app.init();
  return app;
}
