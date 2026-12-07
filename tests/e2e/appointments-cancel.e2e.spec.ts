import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import {
  AppointmentsRepository,
  AppointmentStatus,
} from '../../app/src/appointments/appointments.repository';
import { FixedClock } from '../support/fixed-clock';
import { createTestApp, TEST_API_KEY } from '../support/test-app';

describe('PATCH /appointments/:id/cancel', () => {
  let app: INestApplication;
  const clock = new FixedClock('2026-12-10T09:00');

  const http = () => request(app.getHttpServer());
  const cancel = (id: number | string, body: object = { reason: 'Paciente viajou' }) =>
    http().patch(`/appointments/${id}/cancel`).set('x-api-key', TEST_API_KEY).send(body);
  const repository = () => app.get(AppointmentsRepository);

  const insert = (status: AppointmentStatus = 'SCHEDULED', startsAt = '2026-12-15T14:00') =>
    repository().insert({
      dentistId: 2,
      patientId: 1,
      startsAt,
      durationMinutes: 60,
      status,
      cancelReason: status === 'CANCELLED' ? 'Motivo original' : null,
      now: '2026-12-01T08:00',
    });

  beforeEach(async () => {
    clock.set('2026-12-10T09:00');
    app = await createTestApp({ clock });
  });

  afterEach(() => app.close());

  it.each(['SCHEDULED', 'CONFIRMED'] as const)('cancela consulta %s', async (status) => {
    const appointment = insert(status);

    const response = await cancel(appointment.id);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      ...appointment,
      status: 'CANCELLED',
      cancelReason: 'Paciente viajou',
      updatedAt: '2026-12-10T09:00',
    });
    expect(repository().findById(appointment.id)).toEqual(response.body);
  });

  it.each([
    ['sem motivo', {}],
    ['motivo que não é texto', { reason: 123 }],
    ['motivo curto', { reason: 'ok' }],
    ['motivo só com espaços', { reason: '     ' }],
    ['motivo longo', { reason: 'x'.repeat(201) }],
  ])('responde 400 sem alterar nada: %s', async (_caso, body) => {
    const appointment = insert();

    const response = await cancel(appointment.id, body);

    expect(response.status).toBe(400);
    expect(response.body.message).toContain('reason:');
    expect(repository().findById(appointment.id)).toEqual(appointment);
  });

  it.each([3, 200])('aceita motivo com %i caracteres, sem os espaços das pontas', async (size) => {
    const reason = 'x'.repeat(size);

    const response = await cancel(insert().id, { reason: `  ${reason}  ` });

    expect(response.status).toBe(200);
    expect(response.body.cancelReason).toBe(reason);
  });

  it.each([
    ['já cancelada', 'CANCELLED', '2026-12-15T14:00', 'já está cancelada'],
    ['com horário passado', 'SCHEDULED', '2026-12-08T14:00', 'já passou'],
    ['que começa agora', 'CONFIRMED', '2026-12-10T09:00', 'já passou'],
  ] as const)('responde 409 para consulta %s', async (_caso, status, startsAt, trecho) => {
    const appointment = insert(status, startsAt);

    const response = await cancel(appointment.id);

    expect(response.status).toBe(409);
    expect(response.body.message).toContain(trecho);
    expect(repository().findById(appointment.id)).toEqual(appointment);
  });

  it('responde 404 para consulta inexistente', async () => {
    const appointment = insert();

    const response = await cancel(999);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Consulta não encontrada.');
    expect(repository().findById(appointment.id)).toEqual(appointment);
  });

  it('responde 400 para id que não é número', async () => {
    expect((await cancel('abc')).status).toBe(400);
  });

  it('libera o horário para um novo agendamento', async () => {
    await cancel(insert().id);

    const slots = await http()
      .get('/dentists/2/available-slots?date=2026-12-15')
      .set('x-api-key', TEST_API_KEY);
    const rebooked = await http()
      .post('/appointments')
      .set('x-api-key', TEST_API_KEY)
      .send({ dentistId: 2, patientId: 2, startsAt: '2026-12-15T14:00' });

    expect(slots.body.slots).toContain('2026-12-15T14:00');
    expect(rebooked.status).toBe(201);
  });
});
