import 'reflect-metadata';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { NestFactory } from '@nestjs/core';
import { existsSync } from 'node:fs';
import { AppModule } from '../app/src/app.module';
import { applyClinicTimezone } from '../app/src/common/clinic-timezone';
import { createMcpServer } from './server';

/**
 * Ponto de entrada do servidor MCP, por stdio. Uso (na raiz): npm run mcp -w app
 * Usa a mesma configuração e o mesmo banco da API (arquivo de ambiente da pasta app/).
 */
async function bootstrap(): Promise<void> {
  if (existsSync('.env')) {
    process.loadEnvFile('.env');
  }
  applyClinicTimezone();

  // O stdout é o canal do protocolo: os avisos do Nest vão para o stderr.
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: { log() {}, warn: console.error, error: console.error },
  });
  await createMcpServer(app).connect(new StdioServerTransport());
}

void bootstrap();
