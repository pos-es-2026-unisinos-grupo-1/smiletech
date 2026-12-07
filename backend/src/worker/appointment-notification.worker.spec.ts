import type { Channel, ConsumeMessage } from 'amqplib';
import { ConfigService } from '@nestjs/config';
import { AppointmentNotificationWorker } from './appointment-notification.worker';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../modules/mail/mail.service';
import { DistributedLockService } from '../infrastructure/redis/distributed-lock.service';
import {
  RABBITMQ_NOTIFICATIONS_QUEUE,
  RabbitMqService,
} from '../infrastructure/messaging/rabbitmq.service';
import {
  APPOINTMENT_EVENT_SCHEMA_VERSION,
  APPOINTMENT_SCHEDULED_EVENT_TYPE,
  AppointmentScheduledEvent,
  marshalAppointmentScheduledEvent,
} from '../infrastructure/messaging/appointment-events.contract';

function makeEvent(
  overrides: Partial<AppointmentScheduledEvent['payload']> = {},
): AppointmentScheduledEvent {
  return {
    schemaVersion: APPOINTMENT_EVENT_SCHEMA_VERSION,
    eventId: 'evt-uuid-001',
    eventType: APPOINTMENT_SCHEDULED_EVENT_TYPE,
    occurredAt: '2026-11-24T22:00:00.000Z',
    correlationId: 'corr-uuid-001',
    producerInstanceId: 'backend-1',
    payload: {
      appointmentId: 'app-1',
      clinicId: 'clinic-1',
      clinicName: 'Clínica SmileTech Central',
      patientId: 'pat-1',
      patientName: 'Carlos Alberto Silva',
      patientEmail: 'carlos.alberto@gmail.com',
      dentistId: 'den-1',
      dentistName: 'Dr. Cassio Fiuza',
      scheduledAt: '2026-11-26T12:00:00.000Z',
      durationMinutes: 30,
      ...overrides,
    },
  };
}

function makeMessage(
  content: Buffer,
  headers: Record<string, unknown> = {},
): ConsumeMessage {
  return {
    content,
    fields: {
      deliveryTag: 1,
      redelivered: false,
      exchange: 'smiletech.events',
      routingKey: 'appointment.scheduled',
    },
    properties: {
      headers,
      contentType: 'application/json',
      contentEncoding: undefined,
      deliveryMode: 2,
      priority: undefined,
      correlationId: 'corr-uuid-001',
      replyTo: undefined,
      expiration: undefined,
      messageId: 'evt-uuid-001',
      timestamp: undefined,
      type: undefined,
      userId: undefined,
      appId: undefined,
      clusterId: undefined,
    },
  } as unknown as ConsumeMessage;
}

describe('AppointmentNotificationWorker', () => {
  const prisma = {
    appointmentNotification: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
  };
  const mailService = {
    sendAppointmentConfirmationEmail: jest.fn(),
  };
  const distributedLock = {
    markEventProcessed: jest.fn(),
    clearProcessedEvent: jest.fn(),
  };
  const rabbitMq = {
    consumeAppointmentNotifications: jest.fn(),
  };
  const ackMock = jest.fn();
  const nackMock = jest.fn();
  const sendToQueueMock = jest.fn();
  const channel = {
    ack: ackMock,
    nack: nackMock,
    sendToQueue: sendToQueueMock,
  } as unknown as Channel;

  let worker: AppointmentNotificationWorker;

  beforeEach(() => {
    jest.resetAllMocks();
    distributedLock.markEventProcessed.mockResolvedValue(true);
    distributedLock.clearProcessedEvent.mockResolvedValue(undefined);
    mailService.sendAppointmentConfirmationEmail.mockResolvedValue(true);
    prisma.appointmentNotification.findFirst.mockResolvedValue(null);
    prisma.appointmentNotification.create.mockResolvedValue({ id: 'notif-1' });

    const config = {
      get: jest.fn((key: string) =>
        key === 'WORKER_RETRY_DELAY_MS' ? '0' : undefined,
      ),
    } as unknown as ConfigService;

    worker = new AppointmentNotificationWorker(
      prisma as unknown as PrismaService,
      mailService as unknown as MailService,
      distributedLock as unknown as DistributedLockService,
      rabbitMq as unknown as RabbitMqService,
      config,
    );
  });

  it('consome evento válido, envia e-mail de confirmação, cria AppointmentNotification e confirma ack', async () => {
    const event = makeEvent();
    const msg = makeMessage(marshalAppointmentScheduledEvent(event));

    await worker.handleMessage(msg, channel);

    expect(distributedLock.markEventProcessed).toHaveBeenCalledWith(
      event.eventId,
      86400,
    );
    expect(mailService.sendAppointmentConfirmationEmail).toHaveBeenCalledWith({
      to: 'carlos.alberto@gmail.com',
      patientName: 'Carlos Alberto Silva',
      clinicName: 'Clínica SmileTech Central',
      dentistName: 'Dr. Cassio Fiuza',
      scheduledAt: '2026-11-26T12:00:00.000Z',
      durationMinutes: 30,
    });
    expect(prisma.appointmentNotification.create).toHaveBeenCalledWith({
      data: { appointmentId: 'app-1' },
    });
    expect(ackMock).toHaveBeenCalledWith(msg);
    expect(nackMock).not.toHaveBeenCalled();
  });

  it('ignora evento duplicado via chave idempotente no Redis sem reenviar e-mail', async () => {
    distributedLock.markEventProcessed.mockResolvedValueOnce(false);
    const msg = makeMessage(marshalAppointmentScheduledEvent(makeEvent()));

    await worker.handleMessage(msg, channel);

    expect(mailService.sendAppointmentConfirmationEmail).not.toHaveBeenCalled();
    expect(prisma.appointmentNotification.create).not.toHaveBeenCalled();
    expect(ackMock).toHaveBeenCalledWith(msg);
  });

  it('não falha quando patientEmail é null e cria notificação in-app normalmente', async () => {
    const msg = makeMessage(
      marshalAppointmentScheduledEvent(makeEvent({ patientEmail: null })),
    );

    await worker.handleMessage(msg, channel);

    expect(mailService.sendAppointmentConfirmationEmail).not.toHaveBeenCalled();
    expect(prisma.appointmentNotification.create).toHaveBeenCalledWith({
      data: { appointmentId: 'app-1' },
    });
    expect(ackMock).toHaveBeenCalledWith(msg);
  });

  it('envia payload inválido imediatamente para DLQ via nack(msg, false, false)', async () => {
    const msg = makeMessage(Buffer.from('{"corrompido": true}', 'utf8'));

    await worker.handleMessage(msg, channel);

    expect(distributedLock.markEventProcessed).not.toHaveBeenCalled();
    expect(nackMock).toHaveBeenCalledWith(msg, false, false);
    expect(ackMock).not.toHaveBeenCalled();
  });

  it('retenta até 3 vezes em falhas transitórias republicando com x-retry-count incrementado', async () => {
    mailService.sendAppointmentConfirmationEmail.mockResolvedValueOnce(false);
    const content = marshalAppointmentScheduledEvent(makeEvent());
    const msg = makeMessage(content, { 'x-retry-count': 1 });

    await worker.handleMessage(msg, channel);

    expect(distributedLock.clearProcessedEvent).toHaveBeenCalledWith(
      'evt-uuid-001',
    );
    expect(sendToQueueMock).toHaveBeenCalledWith(
      RABBITMQ_NOTIFICATIONS_QUEUE,
      content,
      expect.objectContaining({
        persistent: true,
        deliveryMode: 2,
        headers: expect.objectContaining({ 'x-retry-count': 2 }) as Record<
          string,
          unknown
        >,
      }),
    );
    expect(ackMock).toHaveBeenCalledWith(msg);
    expect(nackMock).not.toHaveBeenCalled();
  });

  it('encaminha para DLQ após esgotar 3 tentativas de reprocessamento', async () => {
    mailService.sendAppointmentConfirmationEmail.mockResolvedValueOnce(false);
    const content = marshalAppointmentScheduledEvent(makeEvent());
    const msg = makeMessage(content, { 'x-retry-count': 3 });

    await worker.handleMessage(msg, channel);

    expect(distributedLock.clearProcessedEvent).toHaveBeenCalledWith(
      'evt-uuid-001',
    );
    expect(sendToQueueMock).not.toHaveBeenCalled();
    expect(nackMock).toHaveBeenCalledWith(msg, false, false);
  });
});
