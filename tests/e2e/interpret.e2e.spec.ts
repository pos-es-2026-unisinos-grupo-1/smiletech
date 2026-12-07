import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppointmentsRepository } from '../../app/src/appointments/appointments.repository';
import { InterpretationService } from '../../app/src/interpretation/interpretation.service';
import { FixedClock } from '../support/fixed-clock';
import { StubLlmClient } from '../support/stub-llm';
import { createTestApp, TEST_API_KEY } from '../support/test-app';

describe('POST /appointments/interpret', () => {
  let app: INestApplication;
  let llm: StubLlmClient;

  const interpret = (body: object) =>
    request(app.getHttpServer()).post('/appointments/interpret').set('x-api-key', TEST_API_KEY).send(body);
  const extraction = (changes: object) =>
    JSON.stringify({ dentist: null, weekday: null, relativeDay: null, dayOfMonth: null, month: null, period: null, time: null, ...changes });

  beforeEach(async () => {
    llm = new StubLlmClient();
    app = await createTestApp({ clock: new FixedClock('2026-12-10T09:00'), llm });
  });
  afterEach(() => app.close());

  it('usa a extração do LLM e calcula data, dentista e horários em código', async () => {
    llm.respondWith(extraction({ dentist: 'Ana', weekday: 'terca', period: 'tarde' }));

    const response = await interpret({ text: 'terça à tarde com a Dra. Ana' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      source: 'llm',
      model: 'modelo-simulado',
      intent: { dentistId: 1, dentistName: 'Dra. Ana Lima', date: '2026-12-15', period: 'AFTERNOON', time: null },
      suggestedSlots: ['2026-12-15T12:00', '2026-12-15T12:30', '2026-12-15T13:00', '2026-12-15T13:30', '2026-12-15T14:00'],
      warnings: [],
    });
  });

  it.each(['unreachable', 'timeout', 'bad_response'] as const)('cai no fallback quando o LLM falha: %s', async (reason) => {
    llm.failWith(reason);

    const trace = await app.get(InterpretationService).interpretWithTrace({ text: 'dia 15 às 14h com o Dr. Bruno' });

    expect(trace.fallbackReason).toBe(reason);
    expect(trace.interpretation).toMatchObject({
      source: 'fallback',
      model: null,
      intent: { dentistId: 2, date: '2026-12-15', time: '14:00' },
    });
    expect(trace.interpretation.suggestedSlots[0]).toBe('2026-12-15T14:00');
  });

  it('avisa quando a hora pedida está ocupada e sugere as mais próximas', async () => {
    app.get(AppointmentsRepository).insert({ dentistId: 2, patientId: 1, startsAt: '2026-12-15T14:00', durationMinutes: 60, status: 'SCHEDULED', now: '2026-12-01T08:00' });

    const response = await interpret({ text: 'dia 15 às 14h com o Dr. Bruno' });

    expect(response.body.suggestedSlots.slice(0, 2)).toEqual(['2026-12-15T13:00', '2026-12-15T15:00']);
    expect(response.body.warnings).toEqual(['o horário pedido não está livre']);
  });

  it('avisa quando o dentista não atende no dia', async () => {
    const response = await interpret({ text: 'segunda de manhã com o Dr. Bruno' });

    expect(response.body.intent).toMatchObject({ dentistId: 2, date: '2026-12-14' });
    expect(response.body.suggestedSlots).toEqual([]);
    expect(response.body.warnings).toEqual(['nenhum horário livre para o pedido']);
  });

  it('usa a data de referência informada', async () => {
    const response = await interpret({ text: 'amanhã com a Ana', referenceDate: '2026-12-20' });
    expect(response.body.intent.date).toBe('2026-12-21');
  });

  it.each([
    [{}, 'text'],
    [{ text: 'oi' }, 'text: informe de 3 a 500 caracteres.'],
    [{ text: '   a   ' }, 'text: informe de 3 a 500 caracteres.'],
    [{ text: 'a'.repeat(501) }, 'text: informe de 3 a 500 caracteres.'],
    [{ text: 'amanhã', referenceDate: '10/12/2026' }, 'referenceDate'],
    [{ text: 'amanhã', outro: 1 }, 'outro: campo não permitido.'],
  ])('recusa entrada inválida %j', async (body, message) => {
    const response = await interpret(body);
    expect(response.status).toBe(400);
    expect(response.body.message).toContain(message);
    expect(llm.requests).toHaveLength(0);
  });

  it('o serviço valida a própria entrada (chamada sem DTO, pelo servidor MCP)', async () => {
    const service = app.get(InterpretationService);
    await expect(service.interpret({ text: 'oi' })).rejects.toThrow('text: informe de 3 a 500 caracteres.');
    await expect(service.interpret({ text: 'amanhã', referenceDate: 'ontem' })).rejects.toThrow('referenceDate');
  });

  it('exige a chave de API', async () => {
    const response = await request(app.getHttpServer()).post('/appointments/interpret').send({ text: 'amanhã' });
    expect(response.status).toBe(401);
  });
});
