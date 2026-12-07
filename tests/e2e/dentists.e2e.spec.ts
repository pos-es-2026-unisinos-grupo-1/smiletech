import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppointmentsRepository } from '../../app/src/appointments/appointments.repository';
import { FixedClock } from '../support/fixed-clock';
import { createTestApp, TEST_API_KEY } from '../support/test-app';

describe('dentistas e horários livres', () => {
  let app: INestApplication;
  const clock = new FixedClock('2026-12-10T09:00');

  const get = (path: string) =>
    request(app.getHttpServer()).get(path).set('x-api-key', TEST_API_KEY);

  beforeEach(async () => {
    clock.set('2026-12-10T09:00');
    app = await createTestApp({ clock });
  });

  afterEach(() => app.close());

  describe('GET /dentists', () => {
    it('lista os quatro dentistas com a grade', async () => {
      const response = await get('/dentists');

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(4);
      expect(response.body[1]).toEqual({
        id: 2,
        name: 'Dr. Bruno Souza',
        specialty: 'Endodontia',
        workingHours: [
          { dayOfWeek: 2, startTime: '13:00', endTime: '19:00', slotIntervalMinutes: 60 },
          { dayOfWeek: 4, startTime: '13:00', endTime: '19:00', slotIntervalMinutes: 60 },
        ],
      });
    });

    it('exige chave de API', async () => {
      const response = await request(app.getHttpServer()).get('/dentists');

      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'Chave de API ausente ou inválida.',
      });
    });
  });

  describe('GET /dentists/:id/available-slots', () => {
    it('devolve todos os horários de um dia livre', async () => {
      const response = await get('/dentists/2/available-slots?date=2026-12-15');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        dentistId: 2,
        date: '2026-12-15',
        slots: [
          '2026-12-15T13:00',
          '2026-12-15T14:00',
          '2026-12-15T15:00',
          '2026-12-15T16:00',
          '2026-12-15T17:00',
          '2026-12-15T18:00',
        ],
      });
    });

    it('não devolve nada em dia sem atendimento', async () => {
      const response = await get('/dentists/2/available-slots?date=2026-12-16');
      expect(response.body.slots).toEqual([]);
    });

    it('tira horário ocupado e mantém horário de consulta cancelada', async () => {
      const repository = app.get(AppointmentsRepository);
      const base = { dentistId: 2, patientId: 1, durationMinutes: 60, now: '2026-12-10T09:00' };
      repository.insert({ ...base, startsAt: '2026-12-15T14:00', status: 'SCHEDULED' });
      repository.insert({ ...base, startsAt: '2026-12-15T16:00', status: 'CANCELLED' });

      const { slots } = (await get('/dentists/2/available-slots?date=2026-12-15')).body;

      expect(slots).not.toContain('2026-12-15T14:00');
      expect(slots).toContain('2026-12-15T16:00');
    });

    it('filtra por período', async () => {
      const response = await get('/dentists/2/available-slots?date=2026-12-15&period=EVENING');
      expect(response.body.slots).toEqual(['2026-12-15T18:00']);
    });

    it('não oferece horário que já passou nem o que começa agora', async () => {
      const { slots } = (await get('/dentists/1/available-slots?date=2026-12-10')).body;
      expect(slots[0]).toBe('2026-12-10T09:30');
    });

    it('responde 404 para dentista inexistente', async () => {
      const response = await get('/dentists/99/available-slots?date=2026-12-15');
      expect(response.status).toBe(404);
      expect(response.body.message).toBe('Dentista não encontrado.');
    });

    it.each([
      ['data em outro formato', '/dentists/1/available-slots?date=15/12/2026', 'YYYY-MM-DD'],
      ['data inexistente', '/dentists/1/available-slots?date=2026-02-30', 'YYYY-MM-DD'],
      ['data ausente', '/dentists/1/available-slots', 'YYYY-MM-DD'],
      ['período inválido', '/dentists/1/available-slots?date=2026-12-15&period=MADRUGADA', 'MORNING'],
      ['parâmetro desconhecido', '/dentists/1/available-slots?date=2026-12-15&x=1', 'x: campo não permitido.'],
      ['id não numérico', '/dentists/abc/available-slots?date=2026-12-15', 'número inteiro positivo'],
      ['id decimal', '/dentists/2.0/available-slots?date=2026-12-15', 'número inteiro positivo'],
      ['id hexadecimal', '/dentists/0x2/available-slots?date=2026-12-15', 'número inteiro positivo'],
      ['id em notação científica', '/dentists/2e0/available-slots?date=2026-12-15', 'número inteiro positivo'],
      ['id com espaço', '/dentists/%202/available-slots?date=2026-12-15', 'número inteiro positivo'],
      ['id zero', '/dentists/0/available-slots?date=2026-12-15', 'número inteiro positivo'],
    ])('responde 400 para %s', async (_caso, path, trecho) => {
      const response = await get(path);
      expect(response.status).toBe(400);
      expect(typeof response.body.message).toBe('string');
      expect(response.body.message).toContain(trecho);
    });
  });
});
