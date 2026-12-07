import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppointmentsRepository } from '../../app/src/appointments/appointments.repository';
import { FixedClock } from '../support/fixed-clock';
import { createTestApp, TEST_API_KEY } from '../support/test-app';

describe('agendar e listar consultas', () => {
  let app: INestApplication;
  const clock = new FixedClock('2026-12-10T09:00');

  const http = () => request(app.getHttpServer());
  const post = (body: object) =>
    http().post('/appointments').set('x-api-key', TEST_API_KEY).send(body);
  const list = (query = '') => http().get(`/appointments${query}`).set('x-api-key', TEST_API_KEY);
  const total = () => app.get(AppointmentsRepository).list().length;

  const valid = { dentistId: 2, patientId: 1, startsAt: '2026-12-15T14:00' };

  beforeEach(async () => {
    clock.set('2026-12-10T09:00');
    app = await createTestApp({ clock });
  });

  afterEach(() => app.close());

  describe('POST /appointments', () => {
    it('agenda com a duração do intervalo da grade', async () => {
      const response = await post({ ...valid, notes: 'Primeira consulta' });

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        id: 1,
        dentistId: 2,
        patientId: 1,
        startsAt: '2026-12-15T14:00',
        durationMinutes: 60,
        status: 'SCHEDULED',
        notes: 'Primeira consulta',
        cancelReason: null,
        createdAt: '2026-12-10T09:00',
        updatedAt: '2026-12-10T09:00',
      });
    });

    it.each([
      ['horário no passado', { ...valid, dentistId: 1, startsAt: '2026-12-09T10:00' }, 422, 'já passou'],
      ['dia fora da grade', { ...valid, startsAt: '2026-12-16T14:00' }, 422, 'fora da grade'],
      ['horário desalinhado', { ...valid, startsAt: '2026-12-15T13:30' }, 422, 'fora da grade'],
      ['depois do expediente', { ...valid, startsAt: '2026-12-15T19:00' }, 422, 'fora da grade'],
      ['paciente inexistente', { ...valid, patientId: 99 }, 404, 'Paciente não encontrado'],
      ['dentista inexistente', { ...valid, dentistId: 99 }, 404, 'Dentista não encontrado'],
    ])('recusa %s sem gravar', async (_caso, body, status, trecho) => {
      const response = await post(body);

      expect(response.status).toBe(status);
      expect(response.body.statusCode).toBe(status);
      expect(response.body.error).toBe(status === 422 ? 'Unprocessable Entity' : 'Not Found');
      expect(response.body.message).toContain(trecho);
      expect(total()).toBe(0);
    });

    it('recusa conflito com consulta agendada e devolve 409', async () => {
      await post(valid);
      const response = await post({ ...valid, patientId: 2 });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({
        statusCode: 409,
        error: 'Conflict',
        message: 'Conflito detectado: o dentista já possui agendamento neste horário.',
      });
      expect(total()).toBe(1);
    });

    it('permite o mesmo horário com outro dentista', async () => {
      await post(valid);
      const response = await post({ ...valid, dentistId: 4, patientId: 2 });
      expect(response.status).toBe(201);
    });

    it.each([
      ['sem startsAt', { dentistId: 2, patientId: 1 }, 'startsAt'],
      ['sem dentistId', { patientId: 1, startsAt: '2026-12-15T14:00' }, 'dentistId'],
      ['patientId em texto', { ...valid, patientId: 'um' }, 'patientId'],
      ['dentistId zero', { ...valid, dentistId: 0 }, 'dentistId'],
      ['data com segundos', { ...valid, startsAt: '2026-12-15T14:00:00' }, 'YYYY-MM-DDTHH:mm'],
      ['campo desconhecido', { ...valid, status: 'CONFIRMED' }, 'status: campo não permitido.'],
      ['observação longa demais', { ...valid, notes: 'x'.repeat(501) }, '500'],
    ])('responde 400 para entrada inválida: %s', async (_caso, body, trecho) => {
      const response = await post(body);

      expect(response.status).toBe(400);
      expect(response.body.message).toContain(trecho);
      expect(total()).toBe(0);
    });

    it('trata texto de SQL nas observações como dado', async () => {
      const notes = "'); DROP TABLE appointments; --";
      const response = await post({ ...valid, notes });

      expect(response.status).toBe(201);
      expect((await list()).body[0].notes).toBe(notes);
    });
  });

  describe('PATCH /appointments/:id/confirm', () => {
    const confirm = (id: number | string) =>
      http().patch(`/appointments/${id}/confirm`).set('x-api-key', TEST_API_KEY);
    const insert = (status: 'SCHEDULED' | 'CANCELLED') =>
      app
        .get(AppointmentsRepository)
        .insert({ ...valid, durationMinutes: 60, status, now: '2026-12-10T09:00' });

    it('confirma uma consulta agendada', async () => {
      const { id } = insert('SCHEDULED');
      clock.set('2026-12-11T10:00');
      const response = await confirm(id);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('CONFIRMED');
      expect(response.body.updatedAt).toBe('2026-12-11T10:00');
    });

    it('confirmar de novo não altera a consulta', async () => {
      const { id } = insert('SCHEDULED');
      const first = await confirm(id);
      clock.set('2026-12-11T10:00');
      const second = await confirm(id);

      expect(second.status).toBe(200);
      expect(second.body).toEqual(first.body);
    });

    it('recusa consulta cancelada sem alterar', async () => {
      const { id } = insert('CANCELLED');
      const response = await confirm(id);

      expect(response.status).toBe(409);
      expect(response.body.message).toContain('cancelada');
      expect(app.get(AppointmentsRepository).findById(id)?.status).toBe('CANCELLED');
    });

    it('a SPEC não impede confirmar consulta cujo horário já passou', async () => {
      const { id } = insert('SCHEDULED');
      clock.set('2026-12-15T14:00');
      expect((await confirm(id)).status).toBe(200);
    });

    it.each([
      [99, 404, 'Consulta não encontrada.'],
      ['abc', 400, 'O id deve ser um número inteiro positivo.'],
    ])('responde ao identificador %s com %i', async (id, code, message) => {
      const response = await confirm(id);
      expect(response.status).toBe(code);
      expect(response.body.message).toBe(message);
    });

    it('exige a chave de API', async () => {
      expect((await http().patch('/appointments/1/confirm')).status).toBe(401);
    });
  });

  describe('GET /appointments', () => {
    beforeEach(() => {
      const repository = app.get(AppointmentsRepository);
      const now = '2026-12-10T09:00';
      repository.insert({ dentistId: 2, patientId: 1, startsAt: '2026-12-15T14:00', durationMinutes: 60, status: 'SCHEDULED', now });
      repository.insert({ dentistId: 1, patientId: 2, startsAt: '2026-12-15T08:00', durationMinutes: 30, status: 'CONFIRMED', now });
      repository.insert({ dentistId: 1, patientId: 3, startsAt: '2026-12-16T10:00', durationMinutes: 30, status: 'CANCELLED', cancelReason: 'Paciente viajou', now });
    });

    it('lista tudo em ordem de horário', async () => {
      const response = await list();

      expect(response.status).toBe(200);
      expect(response.body.map((item: { startsAt: string }) => item.startsAt)).toEqual([
        '2026-12-15T08:00',
        '2026-12-15T14:00',
        '2026-12-16T10:00',
      ]);
    });

    it.each([
      ['?date=2026-12-15', [2, 1]],
      ['?dentistId=1', [2, 3]],
      ['?status=CANCELLED', [3]],
      ['?date=2026-12-15&dentistId=1&status=CONFIRMED', [2]],
      ['?date=2026-12-20', []],
    ])('filtra com %s', async (query, ids) => {
      const response = await list(query);
      expect(response.body.map((item: { id: number }) => item.id)).toEqual(ids);
    });

    it.each([
      ['?date=15-12-2026', 'YYYY-MM-DD'],
      ['?dentistId=abc', 'dentistId'],
      ['?dentistId=', 'dentistId'],
      ['?dentistId=0', 'inteiro positivo'],
      ['?dentistId=-5', 'inteiro positivo'],
      ['?status=FEITO', 'SCHEDULED'],
    ])('responde 400 para filtro inválido %s', async (query, trecho) => {
      const response = await list(query);
      expect(response.status).toBe(400);
      expect(response.body.message).toContain(trecho);
    });
  });
});
