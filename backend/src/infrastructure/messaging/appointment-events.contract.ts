/**
 * Contrato explícito de serialização (Marshaling / Unmarshaling) para eventos de agendamento.
 *
 * Conceitos de Engenharia de Software Distribuído (ESD) aplicados:
 * - Marshaling (empacotamento): converte o objeto tipado em memória para uma representação
 *   externa padronizada e independente de plataforma (Buffer JSON UTF-8), garantindo validação
 *   prévia antes do envio pelo barramento de mensagens.
 * - Unmarshaling (desempacotamento): reconstrói a estrutura tipada a partir dos bytes recebidos
 *   do broker RabbitMQ, validando estritamente schema, versão e tipos obrigatórios para evitar
 *   que mensagens malformadas corrompam consumidores (sendo redirecionadas à DLQ).
 * - Versionamento de contrato (schemaVersion) e rastreabilidade distribuída (correlationId,
 *   eventId, producerInstanceId) entre réplicas produtoras e workers consumidores.
 */

export const APPOINTMENT_EVENT_SCHEMA_VERSION = '1.0' as const;
export const APPOINTMENT_SCHEDULED_EVENT_TYPE =
  'appointment.scheduled' as const;

export interface AppointmentScheduledPayload {
  appointmentId: string;
  clinicId: string;
  clinicName: string;
  patientId: string;
  patientName: string;
  patientEmail: string | null;
  dentistId: string;
  dentistName: string;
  scheduledAt: string;
  durationMinutes: number;
}

export interface AppointmentScheduledEvent {
  schemaVersion: typeof APPOINTMENT_EVENT_SCHEMA_VERSION;
  eventId: string;
  eventType: typeof APPOINTMENT_SCHEDULED_EVENT_TYPE;
  occurredAt: string;
  correlationId: string;
  producerInstanceId: string;
  payload: AppointmentScheduledPayload;
}

/**
 * Erro explícito lançado quando um evento não respeita o contrato esperado.
 * No worker consumidor, esse erro sinaliza falha permanente de contrato e
 * provoca o encaminhamento imediato da mensagem para a Dead-Letter Queue (DLQ).
 */
export class EventContractValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EventContractValidationError';
  }
}

function assertPlainObject(
  value: unknown,
  fieldName: string,
): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new EventContractValidationError(
      `Campo "${fieldName}" deve ser um objeto JSON válido.`,
    );
  }
  return value as Record<string, unknown>;
}

function assertNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new EventContractValidationError(
      `Campo "${fieldName}" deve ser uma string não vazia.`,
    );
  }
  return value;
}

function assertValidIsoDateString(value: unknown, fieldName: string): string {
  const str = assertNonEmptyString(value, fieldName);
  if (Number.isNaN(Date.parse(str))) {
    throw new EventContractValidationError(
      `Campo "${fieldName}" deve conter uma data ISO-8601 válida.`,
    );
  }
  return str;
}

function assertNullableNonEmptyString(
  value: unknown,
  fieldName: string,
): string | null {
  if (value === null) {
    return null;
  }
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new EventContractValidationError(
      `Campo "${fieldName}" deve ser null ou uma string não vazia.`,
    );
  }
  return value;
}

function assertPositiveInteger(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new EventContractValidationError(
      `Campo "${fieldName}" deve ser um inteiro positivo.`,
    );
  }
  return value;
}

/**
 * Valida estritamente a estrutura do envelope e do payload do evento
 * `appointment.scheduled`, retornando uma cópia normalizada e tipada.
 */
export function validateAppointmentScheduledEvent(
  raw: unknown,
): AppointmentScheduledEvent {
  const root = assertPlainObject(raw, 'event');

  if (root.schemaVersion !== APPOINTMENT_EVENT_SCHEMA_VERSION) {
    throw new EventContractValidationError(
      `Versão de schema não suportada: "${String(root.schemaVersion)}". Esperado "${APPOINTMENT_EVENT_SCHEMA_VERSION}".`,
    );
  }

  if (root.eventType !== APPOINTMENT_SCHEDULED_EVENT_TYPE) {
    throw new EventContractValidationError(
      `Tipo de evento inválido: "${String(root.eventType)}". Esperado "${APPOINTMENT_SCHEDULED_EVENT_TYPE}".`,
    );
  }

  const eventId = assertNonEmptyString(root.eventId, 'eventId');
  const occurredAt = assertValidIsoDateString(root.occurredAt, 'occurredAt');
  const correlationId = assertNonEmptyString(
    root.correlationId,
    'correlationId',
  );
  const producerInstanceId = assertNonEmptyString(
    root.producerInstanceId,
    'producerInstanceId',
  );

  const rawPayload = assertPlainObject(root.payload, 'payload');

  const payload: AppointmentScheduledPayload = {
    appointmentId: assertNonEmptyString(
      rawPayload.appointmentId,
      'payload.appointmentId',
    ),
    clinicId: assertNonEmptyString(rawPayload.clinicId, 'payload.clinicId'),
    clinicName: assertNonEmptyString(
      rawPayload.clinicName,
      'payload.clinicName',
    ),
    patientId: assertNonEmptyString(rawPayload.patientId, 'payload.patientId'),
    patientName: assertNonEmptyString(
      rawPayload.patientName,
      'payload.patientName',
    ),
    patientEmail: assertNullableNonEmptyString(
      rawPayload.patientEmail,
      'payload.patientEmail',
    ),
    dentistId: assertNonEmptyString(rawPayload.dentistId, 'payload.dentistId'),
    dentistName: assertNonEmptyString(
      rawPayload.dentistName,
      'payload.dentistName',
    ),
    scheduledAt: assertValidIsoDateString(
      rawPayload.scheduledAt,
      'payload.scheduledAt',
    ),
    durationMinutes: assertPositiveInteger(
      rawPayload.durationMinutes,
      'payload.durationMinutes',
    ),
  };

  return {
    schemaVersion: APPOINTMENT_EVENT_SCHEMA_VERSION,
    eventId,
    eventType: APPOINTMENT_SCHEDULED_EVENT_TYPE,
    occurredAt,
    correlationId,
    producerInstanceId,
    payload,
  };
}

/**
 * Marshaling: valida o contrato do evento e empacota o objeto em Buffer UTF-8 (JSON)
 * pronto para publicação persistente no RabbitMQ.
 */
export function marshalAppointmentScheduledEvent(
  event: AppointmentScheduledEvent,
): Buffer {
  const validated = validateAppointmentScheduledEvent(event);
  return Buffer.from(JSON.stringify(validated), 'utf8');
}

/**
 * Unmarshaling: decodifica o Buffer UTF-8 recebido do RabbitMQ, realiza parse JSON
 * e aplica validação estrita de schema antes de entregar ao handler do worker.
 */
export function unmarshalAppointmentScheduledEvent(
  buf: Buffer,
): AppointmentScheduledEvent {
  if (!Buffer.isBuffer(buf) || buf.length === 0) {
    throw new EventContractValidationError(
      'Payload binário vazio ou inválido recebido da fila.',
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(buf.toString('utf8'));
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new EventContractValidationError(
      `Falha ao decodificar JSON UTF-8 do evento: ${detail}`,
    );
  }

  return validateAppointmentScheduledEvent(parsed);
}
