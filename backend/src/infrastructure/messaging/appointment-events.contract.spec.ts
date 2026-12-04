import {
  APPOINTMENT_EVENT_SCHEMA_VERSION,
  APPOINTMENT_SCHEDULED_EVENT_TYPE,
  AppointmentScheduledEvent,
  EventContractValidationError,
  marshalAppointmentScheduledEvent,
  unmarshalAppointmentScheduledEvent,
} from './appointment-events.contract';

function createValidEvent(
  overrides: Partial<AppointmentScheduledEvent> = {},
): AppointmentScheduledEvent {
  return {
    schemaVersion: APPOINTMENT_EVENT_SCHEMA_VERSION,
    eventId: '11111111-1111-4111-8111-111111111111',
    eventType: APPOINTMENT_SCHEDULED_EVENT_TYPE,
    occurredAt: '2026-11-24T22:00:00.000Z',
    correlationId: '22222222-2222-4222-8222-222222222222',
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
    },
    ...overrides,
  };
}

describe('Contrato de Eventos de Agendamento (Marshaling / Unmarshaling)', () => {
  it('realiza round-trip completo de marshal e unmarshal com e-mail válido', () => {
    const original = createValidEvent();

    const buffer = marshalAppointmentScheduledEvent(original);
    expect(Buffer.isBuffer(buffer)).toBe(true);

    const decoded = unmarshalAppointmentScheduledEvent(buffer);
    expect(decoded).toEqual(original);
  });

  it('aceita patientEmail = null quando o paciente não possui e-mail', () => {
    const event = createValidEvent();
    event.payload.patientEmail = null;

    const buffer = marshalAppointmentScheduledEvent(event);
    const decoded = unmarshalAppointmentScheduledEvent(buffer);

    expect(decoded.payload.patientEmail).toBeNull();
  });

  it('rejeita buffer vazio ou JSON corrompido com EventContractValidationError', () => {
    expect(() => unmarshalAppointmentScheduledEvent(Buffer.alloc(0))).toThrow(
      EventContractValidationError,
    );
    expect(() =>
      unmarshalAppointmentScheduledEvent(Buffer.from('{invalid-json', 'utf8')),
    ).toThrow(EventContractValidationError);
  });

  it('rejeita schemaVersion não suportada', () => {
    const raw = { ...createValidEvent(), schemaVersion: '2.0' };
    expect(() =>
      unmarshalAppointmentScheduledEvent(
        Buffer.from(JSON.stringify(raw), 'utf8'),
      ),
    ).toThrow(EventContractValidationError);
  });

  it('rejeita eventType inválido', () => {
    const raw = { ...createValidEvent(), eventType: 'appointment.cancelled' };
    expect(() =>
      unmarshalAppointmentScheduledEvent(
        Buffer.from(JSON.stringify(raw), 'utf8'),
      ),
    ).toThrow(EventContractValidationError);
  });

  it('rejeita payload com campos obrigatórios ausentes ou inválidos', () => {
    const missingPatient = createValidEvent();
    missingPatient.payload.patientName = '';
    expect(() => marshalAppointmentScheduledEvent(missingPatient)).toThrow(
      EventContractValidationError,
    );

    const badDuration = createValidEvent();
    badDuration.payload.durationMinutes = 0;
    expect(() => marshalAppointmentScheduledEvent(badDuration)).toThrow(
      EventContractValidationError,
    );

    const badDate = createValidEvent();
    badDate.payload.scheduledAt = 'nao-e-uma-data';
    expect(() => marshalAppointmentScheduledEvent(badDate)).toThrow(
      EventContractValidationError,
    );
  });
});
