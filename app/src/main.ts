import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { existsSync } from 'node:fs';
import { AppModule } from './app.module';
import { APP_CONFIG } from './config/app-config';
import type { AppConfig } from './config/app-config';
import { setupApp, setupOpenApi } from './config/setup-app';

async function bootstrap(): Promise<void> {
  // A clínica trabalha em hora local; fixar o fuso evita surpresa em servidor UTC.
  process.env.TZ ??= 'America/Sao_Paulo';
  if (existsSync('.env')) {
    process.loadEnvFile('.env');
  }

  const app = await NestFactory.create(AppModule);
  setupApp(app);
  setupOpenApi(app);

  const config = app.get<AppConfig>(APP_CONFIG);
  await app.listen(config.port, config.host);
  console.log(`SmileTech Agenda IA em http://${config.host}:${config.port} (documentação em /docs)`);
}

void bootstrap();
