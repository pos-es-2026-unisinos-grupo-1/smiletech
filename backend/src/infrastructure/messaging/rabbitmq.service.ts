import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqplib';
import type {
  Channel,
  ChannelModel,
  ConfirmChannel,
  ConsumeMessage,
} from 'amqplib';
import {
  AppointmentScheduledEvent,
  marshalAppointmentScheduledEvent,
} from './appointment-events.contract';

/**
 * Constantes da topologia AMQP (RabbitMQ) para eventos de agendamento.
 *
 * Arquitetura Broker + Dead-Lettering:
 * - Exchange principal (`smiletech.events`, topic, durable) recebe eventos de domínio.
 * - Fila de notificações (`smiletech.appointment.notifications`, durable) recebe eventos
 *   roteados por `appointment.scheduled`.
 * - Dead-Letter Exchange (`smiletech.dlx`, direct, durable) + DLQ
 *   (`smiletech.appointment.notifications.dlq`, durable) isolam mensagens inválidas ou
 *   que esgotaram tentativas de reprocessamento sem bloquear a fila principal.
 */
export const RABBITMQ_EXCHANGE = 'smiletech.events';
export const RABBITMQ_DLX = 'smiletech.dlx';
export const RABBITMQ_NOTIFICATIONS_QUEUE =
  'smiletech.appointment.notifications';
export const RABBITMQ_NOTIFICATIONS_DLQ =
  'smiletech.appointment.notifications.dlq';
export const RABBITMQ_ROUTING_KEY_SCHEDULED = 'appointment.scheduled';
export const RABBITMQ_DLQ_ROUTING_KEY = 'appointment.notifications.dlq';

export type NotificationMessageHandler = (
  msg: ConsumeMessage,
  channel: Channel,
) => Promise<void>;

/**
 * Serviço de comunicação indireta via RabbitMQ (`amqplib`).
 *
 * Conceitos de ESD aplicados:
 * - Comunicação indireta e desacoplamento temporal/espacial: produtores (réplicas da API)
 *   publicam eventos persistentes sem conhecer qual ou quantos workers estão consumindo.
 * - Durabilidade (Broker): exchanges, filas e mensagens persistentes (`deliveryMode: 2`)
 *   sobrevivem a reinicializações do RabbitMQ.
 * - Tolerância a falhas na publicação: caso o broker esteja indisponível no momento do
 *   agendamento, o erro é registrado em log e a API degrada graciosamente sem desfazer
 *   o agendamento já confirmado no PostgreSQL.
 */
@Injectable()
export class RabbitMqService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMqService.name);
  private readonly rabbitUrl: string;
  private readonly instanceId: string;

  private connection: ChannelModel | null = null;
  private confirmChannel: ConfirmChannel | null = null;
  private consumerChannel: Channel | null = null;
  private consumerHandler: NotificationMessageHandler | null = null;
  private connectingPromise: Promise<void> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private isShuttingDown = false;

  constructor(@Optional() private readonly configService?: ConfigService) {
    const explicitUrl =
      this.configService?.get<string>('RABBITMQ_URL') ||
      process.env.RABBITMQ_URL;
    if (explicitUrl) {
      this.rabbitUrl = explicitUrl;
    } else {
      const host =
        this.configService?.get<string>('RABBITMQ_HOST') ||
        process.env.RABBITMQ_HOST ||
        'localhost';
      const port =
        this.configService?.get<string>('RABBITMQ_PORT') ||
        process.env.RABBITMQ_PORT ||
        '5672';
      const user =
        this.configService?.get<string>('RABBITMQ_USER') ||
        process.env.RABBITMQ_USER ||
        'guest';
      const pass =
        this.configService?.get<string>('RABBITMQ_PASSWORD') ||
        process.env.RABBITMQ_PASSWORD ||
        'guest';
      this.rabbitUrl = `amqp://${encodeURIComponent(user)}:${encodeURIComponent(pass)}@${host}:${port}`;
    }

    this.instanceId =
      this.configService?.get<string>('INSTANCE_ID') ||
      process.env.INSTANCE_ID ||
      'backend-local';
  }

  async onModuleInit(): Promise<void> {
    await this.ensureConnected();
  }

  /**
   * Estabelece conexão com o RabbitMQ, declara toda a topologia durável e, se houver
   * um handler consumidor registrado (caso do worker), reativa o consumo.
   */
  async ensureConnected(): Promise<boolean> {
    if (this.isShuttingDown) {
      return false;
    }

    if (this.connection && this.confirmChannel) {
      return true;
    }

    if (this.connectingPromise) {
      await this.connectingPromise;
      return Boolean(this.connection && this.confirmChannel);
    }

    this.connectingPromise = this.connectAndDeclareTopology()
      .catch((error: unknown) => {
        const detail = error instanceof Error ? error.message : String(error);
        this.logger.warn(
          `[RABBITMQ_CONNECT_RETRY] instanceId=${this.instanceId} error="${detail}"`,
        );
        this.scheduleReconnect();
      })
      .finally(() => {
        this.connectingPromise = null;
      });

    await this.connectingPromise;
    return Boolean(this.connection && this.confirmChannel);
  }

  private async connectAndDeclareTopology(): Promise<void> {
    const conn = await amqp.connect(this.rabbitUrl, { timeout: 3000 });

    conn.on('error', (error: Error) => {
      if (!this.isShuttingDown) {
        this.logger.warn(
          `[RABBITMQ_CONNECTION_ERROR] instanceId=${this.instanceId} error="${error.message}"`,
        );
      }
    });

    conn.on('close', () => {
      this.connection = null;
      this.confirmChannel = null;
      this.consumerChannel = null;
      if (!this.isShuttingDown) {
        this.logger.warn(
          `[RABBITMQ_CONNECTION_CLOSED] instanceId=${this.instanceId} agendando reconexão...`,
        );
        this.scheduleReconnect();
      }
    });

    const channel = await conn.createConfirmChannel();
    channel.on('error', (error: Error) => {
      if (!this.isShuttingDown) {
        this.logger.warn(
          `[RABBITMQ_CHANNEL_ERROR] instanceId=${this.instanceId} error="${error.message}"`,
        );
      }
    });

    // Declaração idempotente da topologia durável (Exchange, DLX, DLQ e Fila principal)
    await channel.assertExchange(RABBITMQ_EXCHANGE, 'topic', { durable: true });
    await channel.assertExchange(RABBITMQ_DLX, 'direct', { durable: true });

    await channel.assertQueue(RABBITMQ_NOTIFICATIONS_DLQ, { durable: true });
    await channel.bindQueue(
      RABBITMQ_NOTIFICATIONS_DLQ,
      RABBITMQ_DLX,
      RABBITMQ_DLQ_ROUTING_KEY,
    );

    await channel.assertQueue(RABBITMQ_NOTIFICATIONS_QUEUE, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': RABBITMQ_DLX,
        'x-dead-letter-routing-key': RABBITMQ_DLQ_ROUTING_KEY,
      },
    });
    await channel.bindQueue(
      RABBITMQ_NOTIFICATIONS_QUEUE,
      RABBITMQ_EXCHANGE,
      RABBITMQ_ROUTING_KEY_SCHEDULED,
    );

    this.connection = conn;
    this.confirmChannel = channel;
    this.logger.log(
      `[RABBITMQ_READY] instanceId=${this.instanceId} topologia declarada (${RABBITMQ_EXCHANGE} -> ${RABBITMQ_NOTIFICATIONS_QUEUE})`,
    );

    if (this.consumerHandler) {
      await this.attachConsumer(this.consumerHandler);
    }
  }

  private scheduleReconnect(): void {
    if (this.isShuttingDown || this.reconnectTimer) {
      return;
    }

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      void this.ensureConnected();
    }, 3000);
    // Evita manter processos de teste ou scripts abertos por conta do timer de reconexão
    this.reconnectTimer.unref();
  }

  /**
   * Publica evento `appointment.scheduled` de forma persistente (com confirm channel)
   * após marshaling UTF-8 JSON. Degrada graciosamente se o broker estiver inacessível.
   */
  async publishAppointmentScheduled(
    event: AppointmentScheduledEvent,
  ): Promise<boolean> {
    const buffer = marshalAppointmentScheduledEvent(event);

    try {
      const ready = await this.ensureConnected();
      if (!ready || !this.confirmChannel) {
        this.logger.warn(
          `[EVENT_PUBLISH_SKIPPED] instanceId=${this.instanceId} eventId=${event.eventId} appointmentId=${event.payload.appointmentId} reason="RabbitMQ indisponível"`,
        );
        return false;
      }

      this.confirmChannel.publish(
        RABBITMQ_EXCHANGE,
        RABBITMQ_ROUTING_KEY_SCHEDULED,
        buffer,
        {
          persistent: true,
          deliveryMode: 2,
          contentType: 'application/json',
          messageId: event.eventId,
          correlationId: event.correlationId,
        },
      );
      await this.confirmChannel.waitForConfirms();

      this.logger.log(
        `[EVENT_PUBLISHED] instanceId=${this.instanceId} eventId=${event.eventId} correlationId=${event.correlationId} appointmentId=${event.payload.appointmentId}`,
      );
      return true;
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `[EVENT_PUBLISH_FAILED] instanceId=${this.instanceId} eventId=${event.eventId} appointmentId=${event.payload.appointmentId} error="${detail}"`,
      );
      return false;
    }
  }

  /**
   * Registra o consumidor da fila `smiletech.appointment.notifications` com
   * prefetch=1 e confirmação manual (ack/nack). Reanexa automaticamente em reconexões.
   */
  async consumeAppointmentNotifications(
    handler: NotificationMessageHandler,
  ): Promise<void> {
    this.consumerHandler = handler;
    const ready = await this.ensureConnected();
    if (!ready) {
      return;
    }

    if (!this.consumerChannel) {
      await this.attachConsumer(handler);
    }
  }

  private async attachConsumer(
    handler: NotificationMessageHandler,
  ): Promise<void> {
    if (!this.connection) {
      return;
    }

    const channel = await this.connection.createChannel();
    channel.on('error', (error: Error) => {
      if (!this.isShuttingDown) {
        this.logger.warn(
          `[RABBITMQ_CONSUMER_CHANNEL_ERROR] instanceId=${this.instanceId} error="${error.message}"`,
        );
      }
    });
    channel.on('close', () => {
      this.consumerChannel = null;
    });

    // Processa uma mensagem por vez para garantir justiça de carga e controle de backpressure
    await channel.prefetch(1);
    await channel.consume(
      RABBITMQ_NOTIFICATIONS_QUEUE,
      (msg) => {
        if (!msg) {
          return;
        }
        void handler(msg, channel);
      },
      { noAck: false },
    );

    this.consumerChannel = channel;
    this.logger.log(
      `[RABBITMQ_CONSUMER_ACTIVE] instanceId=${this.instanceId} queue=${RABBITMQ_NOTIFICATIONS_QUEUE} prefetch=1`,
    );
  }

  /**
   * Verifica conectividade ativa com o broker AMQP para o endpoint `/api/health/ready`.
   */
  async isHealthy(timeoutMs = 2000): Promise<boolean> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const check = async () => {
        const connected = await this.ensureConnected();
        if (!connected || !this.confirmChannel) {
          return false;
        }
        await this.confirmChannel.checkQueue(RABBITMQ_NOTIFICATIONS_QUEUE);
        return true;
      };

      return await Promise.race([
        check(),
        new Promise<boolean>((resolve) => {
          timer = setTimeout(() => resolve(false), timeoutMs);
        }),
      ]);
    } catch {
      return false;
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    this.isShuttingDown = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    try {
      if (this.consumerChannel) {
        await this.consumerChannel.close();
      }
    } catch {
      // ignora erro no encerramento
    }

    try {
      if (this.confirmChannel) {
        await this.confirmChannel.close();
      }
    } catch {
      // ignora erro no encerramento
    }

    try {
      if (this.connection) {
        await this.connection.close();
      }
    } catch {
      // ignora erro no encerramento
    }
  }
}
