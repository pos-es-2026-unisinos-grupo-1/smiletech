import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../prisma/prisma.module';
import { MailModule } from '../modules/mail/mail.module';
import { RedisModule } from '../infrastructure/redis/redis.module';
import { MessagingModule } from '../infrastructure/messaging/messaging.module';
import { AppointmentNotificationWorker } from './appointment-notification.worker';

/**
 * Módulo raiz do worker independente (`notification-worker`).
 * Reutiliza os módulos de infraestrutura (Prisma, Redis, RabbitMQ e Mail)
 * sem inicializar servidor HTTP Express.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../.env'],
    }),
    PrismaModule,
    MailModule,
    RedisModule,
    MessagingModule,
  ],
  providers: [AppointmentNotificationWorker],
})
export class WorkerModule {}
