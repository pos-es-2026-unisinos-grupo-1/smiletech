import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Channel, ConsumeMessage } from 'amqplib';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../modules/mail/mail.service';
import { DistributedLockService } from '../infrastructure/redis/distributed-lock.service';
import {
  RABBITMQ_NOTIFICATIONS_QUEUE,
  RabbitMqService,
} from '../infrastructure/messaging/rabbitmq.service';
import {
  AppointmentScheduledEvent,
  unmarshalAppointmentScheduledEvent,
} from '../infrastructure/messaging/appointment-events.contract';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Worker consumidor independente para notificações assíncronas de agendamentos.
 *
 * Conceitos de Engenharia de Software Distribuído (ESD) aplicados:
 * - Desacoplamento produtor/consumidor: executa em container/processo separado da API
 *   HTTP, sem expor portas HTTP, processando eventos da fila `smiletech.appointment.notifications`.
 * - Unmarshaling + validação de contrato: mensagens corrompidas/fora do schema são
 *   rejeitadas sem requeue (`nack(msg, false, false)`), indo direto para a DLQ.
 * - Idempotência distribuída via Redis (`SET processed:event:{eventId} 1 NX EX 86400`):
 *   assegura semântica efetiva "at-least-once com efeito exactly-once" (sem e-mails duplicados).
 * - Tolerância a falhas transitórias: retenta até 3 vezes antes de encaminhar à DLQ.
 */
@Injectable()
export class AppointmentNotificationWorker {
  private readonly logger = new Logger(AppointmentNotificationWorker.name);
  private readonly maxRetries = 3;
  private readonly retryBaseDelayMs: number;
  private readonly instanceId: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly distributedLock: DistributedLockService,
    private readonly rabbitMq: RabbitMqService,
    @Optional() private readonly configService?: ConfigService,
  ) {
    const configuredDelay = Number(
      this.configService?.get<string>('WORKER_RETRY_DELAY_MS'),
    );
    this.retryBaseDelayMs = Number.isFinite(configuredDelay)
      ? configuredDelay
      : 500;
    this.instanceId =
      this.configService?.get<string>('INSTANCE_ID') ||
      process.env.INSTANCE_ID ||
      'worker-1';
  }

  /**
   * Inicia o consumo contínuo da fila RabbitMQ com prefetch=1.
   */
  async start(): Promise<void> {
    await this.rabbitMq.consumeAppointmentNotifications((msg, channel) =>
      this.handleMessage(msg, channel),
    );
  }

  /**
   * Processa uma mensagem individual recebida do broker RabbitMQ.
   */
  async handleMessage(msg: ConsumeMessage, channel: Channel): Promise<void> {
    let event: AppointmentScheduledEvent;

    try {
      // Unmarshaling estrito: converte Buffer JSON UTF-8 e valida o contrato
      event = unmarshalAppointmentScheduledEvent(msg.content);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `[EVENT_DLQ] instanceId=${this.instanceId} reason="invalid_payload" error="${detail}"`,
      );
      // Payload inválido não tem recuperação: envia imediatamente à DLQ (requeue=false)
      channel.nack(msg, false, false);
      return;
    }

    let markedAsProcessed = false;

    try {
      // Idempotência via Redis: garante processamento único mesmo em reentregas do broker
      const isFirstExecution = await this.distributedLock.markEventProcessed(
        event.eventId,
        86400,
      );

      if (!isFirstExecution) {
        this.logger.warn(
          `[EVENT_DUPLICATE_SKIPPED] instanceId=${this.instanceId} eventId=${event.eventId} appointmentId=${event.payload.appointmentId}`,
        );
        channel.ack(msg);
        return;
      }

      markedAsProcessed = true;

      // 1. Disparo assíncrono do e-mail de confirmação (SMTP -> Mailpit)
      if (event.payload.patientEmail) {
        const sent = await this.mailService.sendAppointmentConfirmationEmail({
          to: event.payload.patientEmail,
          patientName: event.payload.patientName,
          clinicName: event.payload.clinicName,
          dentistName: event.payload.dentistName,
          scheduledAt: event.payload.scheduledAt,
          durationMinutes: event.payload.durationMinutes,
        });

        if (!sent) {
          throw new Error(
            'Falha transitória ao enviar e-mail de confirmação via SMTP.',
          );
        }
      }

      // 2. Garante registro de notificação pendente para o app mobile (idempotente)
      const existingNotification =
        await this.prisma.appointmentNotification.findFirst({
          where: { appointmentId: event.payload.appointmentId },
        });

      if (!existingNotification) {
        await this.prisma.appointmentNotification.create({
          data: { appointmentId: event.payload.appointmentId },
        });
      }

      this.logger.log(
        `[EVENT_CONSUMED] instanceId=${this.instanceId} eventId=${event.eventId} correlationId=${event.correlationId} appointmentId=${event.payload.appointmentId} producer=${event.producerInstanceId}`,
      );
      channel.ack(msg);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);

      // Se a marcação de idempotência já havia sido gravada antes da falha transitória,
      // remove a chave para permitir que a retentativa execute os efeitos colaterais.
      if (markedAsProcessed) {
        await this.distributedLock.clearProcessedEvent(event.eventId);
      }

      const headers = (msg.properties.headers ?? {}) as Record<string, unknown>;
      const retryCount = Number(headers['x-retry-count'] ?? 0);

      if (retryCount < this.maxRetries) {
        const nextAttempt = retryCount + 1;
        this.logger.warn(
          `[EVENT_RETRY] instanceId=${this.instanceId} eventId=${event.eventId} appointmentId=${event.payload.appointmentId} attempt=${nextAttempt}/${this.maxRetries} error="${detail}"`,
        );

        if (this.retryBaseDelayMs > 0) {
          await sleep(this.retryBaseDelayMs * nextAttempt);
        }

        channel.sendToQueue(RABBITMQ_NOTIFICATIONS_QUEUE, msg.content, {
          persistent: true,
          deliveryMode: 2,
          contentType: 'application/json',
          messageId: event.eventId,
          correlationId: event.correlationId,
          headers: {
            ...headers,
            'x-retry-count': nextAttempt,
          },
        });
        channel.ack(msg);
        return;
      }

      this.logger.error(
        `[EVENT_DLQ] instanceId=${this.instanceId} eventId=${event.eventId} appointmentId=${event.payload.appointmentId} retries=${retryCount} error="${detail}"`,
      );
      // Esgotou retentativas: encaminha para a Dead-Letter Queue (smiletech.appointment.notifications.dlq)
      channel.nack(msg, false, false);
    }
  }
}
