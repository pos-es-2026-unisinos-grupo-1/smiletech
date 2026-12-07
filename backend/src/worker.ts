import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './worker/worker.module';
import { AppointmentNotificationWorker } from './worker/appointment-notification.worker';

/**
 * Ponto de entrada do processo Worker independente (`notification-worker`).
 *
 * Diferente de `main.ts` (que sobe o servidor HTTP NestJS), este processo cria um
 * `ApplicationContext` puro voltado exclusivamente ao consumo assíncrono de eventos
 * do RabbitMQ, mantendo conexão com PostgreSQL, Redis, RabbitMQ e SMTP (Mailpit).
 */
async function bootstrapWorker() {
  const logger = new Logger('NotificationWorkerBootstrap');
  const app = await NestFactory.createApplicationContext(WorkerModule);
  app.enableShutdownHooks();

  const worker = app.get(AppointmentNotificationWorker);
  await worker.start();

  const instanceId = process.env.INSTANCE_ID || 'worker-1';
  logger.log(
    `Worker independente de notificações iniciado (instanceId=${instanceId})`,
  );

  const shutdown = async (signal: string) => {
    logger.log(`Recebido sinal ${signal}, encerrando worker graciosamente...`);
    await app.close();
    process.exit(0);
  };

  process.once('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.once('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

void bootstrapWorker();
