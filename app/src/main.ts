import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { existsSync } from 'node:fs';
import { AppModule } from './app.module';
import { applyClinicTimezone } from './common/clinic-timezone';
import { APP_CONFIG } from './config/app-config';
import type { AppConfig } from './config/app-config';
import { setupApp, setupOpenApi } from './config/setup-app';

async function bootstrap(): Promise<void> {
  if (existsSync('.env')) {
    process.loadEnvFile('.env');
  }
  // Antes de qualquer cálculo com datas: a clínica trabalha em hora local.
  applyClinicTimezone();

  const app = await NestFactory.create(AppModule);
  setupApp(app);
  setupOpenApi(app);

  const config = app.get<AppConfig>(APP_CONFIG);
  await app.listen(config.port, config.host);
  console.log(`SmileTech Agenda IA em http://${config.host}:${config.port} (documentação em /docs)`);
}

void bootstrap();
