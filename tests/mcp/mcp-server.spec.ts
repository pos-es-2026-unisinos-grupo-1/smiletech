import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { INestApplication } from '@nestjs/common';
import { AppointmentsRepository } from '../../app/src/appointments/appointments.repository';
import { createMcpServer } from '../../mcp_server/server';
import { FixedClock } from '../support/fixed-clock';
import { createTestApp } from '../support/test-app';

/** Servidor MCP próprio (RM4): cliente e servidor ligados em memória, sem abrir processo nem porta. */
describe('servidor MCP smiletech-agenda', () => {
  let app: INestApplication;
  let client: Client;

  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const result = (await client.callTool({ name, arguments: args })) as {
      isError?: boolean;
      content: Array<{ type: string; text: string }>;
    };
    const text = result.content[0].text;
    return { isError: result.isError === true, text, data: result.isError ? null : JSON.parse(text) };
  };

  beforeEach(async () => {
    app = await createTestApp({ clock: new FixedClock('2026-12-10T09:00') });
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await createMcpServer(app).connect(serverSide);
    client = new Client({ name: 'teste', version: '1.0.0' });
    await client.connect(clientSide);
  });

  afterEach(async () => {
    await client.close();
    await app.close();
  });

  it('expõe quatro ferramentas e nenhuma que cancele ou confirme', async () => {
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      'agendar_consulta',
      'horarios_livres',
      'interpretar_pedido',
      'listar_dentistas',
    ]);
  });

  it('lista dentistas e horários livres pela camada de serviço', async () => {
    expect((await call('listar_dentistas')).data).toHaveLength(4);

    const slots = await call('horarios_livres', { dentistId: 2, date: '2026-12-15' });
    expect(slots.data.slots[0]).toBe('2026-12-15T13:00');
    expect(slots.data.slots).toHaveLength(6);
  });

  it('agenda aplicando as mesmas regras da API', async () => {
    const input = { dentistId: 2, patientId: 1, startsAt: '2026-12-15T14:00' };

    const created = await call('agendar_consulta', input);
    expect(created.data).toMatchObject({ ...input, status: 'SCHEDULED', durationMinutes: 60 });

    const conflict = await call('agendar_consulta', input);
    expect(conflict.isError).toBe(true);
    expect(app.get(AppointmentsRepository).list()).toHaveLength(1);
  });

  it.each([
    ['agendar_consulta', { dentistId: 2, patientId: 1, startsAt: 'amanhã' }, 'startsAt'],
    ['agendar_consulta', { dentistId: 99, patientId: 1, startsAt: '2026-12-15T14:00' }, 'Dentista não encontrado.'],
    ['horarios_livres', { dentistId: 2, date: '15/12/2026' }, 'date'],
    ['interpretar_pedido', { text: 'oi' }, 'text'],
  ])('%s com entrada inválida devolve erro em português e não grava', async (name, args, message) => {
    const result = await call(name, args);
    expect(result.isError).toBe(true);
    expect(result.text).toContain(message);
    expect(app.get(AppointmentsRepository).list()).toHaveLength(0);
  });

  it('interpreta um pedido sem gravar nada', async () => {
    const result = await call('interpretar_pedido', { text: 'dia 15 às 14h com o Dr. Bruno' });

    expect(result.data).toMatchObject({ source: 'fallback', intent: { dentistId: 2, date: '2026-12-15', time: '14:00' } });
    expect(app.get(AppointmentsRepository).list()).toHaveLength(0);
  });
});
