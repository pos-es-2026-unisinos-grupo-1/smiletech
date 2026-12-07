import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { INestApplicationContext } from '@nestjs/common';
import { z } from 'zod';
import { AppointmentsService } from '../app/src/appointments/appointments.service';
import { AvailabilityService } from '../app/src/appointments/availability.service';
import { DAY_PERIODS } from '../app/src/appointments/domain/day-period';
import { parseLocalDate } from '../app/src/common/local-date-time';
import { DentistsService } from '../app/src/dentists/dentists.service';
import { InterpretationService } from '../app/src/interpretation/interpretation.service';

/**
 * Servidor MCP do SmileTech Agenda IA (ADR 0003).
 * As ferramentas chamam a camada de serviço, a mesma da API: valem as mesmas regras.
 * De propósito não há ferramenta para cancelar nem confirmar consulta.
 */

type ToolResult = { content: Array<{ type: 'text'; text: string }>; isError?: boolean };

const ok = (data: unknown): ToolResult => ({
  content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
});

/** Erro de regra vira resultado com isError e a mensagem em português; o agente lê e decide. */
async function guarded(action: () => unknown): Promise<ToolResult> {
  try {
    return ok(await action());
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro interno.';
    return { content: [{ type: 'text', text: message }], isError: true };
  }
}

export function createMcpServer(app: INestApplicationContext): McpServer {
  const dentists = app.get(DentistsService);
  const availability = app.get(AvailabilityService);
  const appointments = app.get(AppointmentsService);
  const interpretation = app.get(InterpretationService);

  const server = new McpServer({ name: 'smiletech-agenda', version: '0.1.0' });

  server.registerTool(
    'listar_dentistas',
    { description: 'Lista os dentistas da clínica com especialidade e grade de atendimento.' },
    () => guarded(() => dentists.list()),
  );

  server.registerTool(
    'horarios_livres',
    {
      description: 'Horários livres de um dentista num dia (hora local da clínica).',
      inputSchema: {
        dentistId: z.number().int().positive().describe('Id do dentista'),
        date: z.string().describe('Dia no formato YYYY-MM-DD'),
        period: z.enum(DAY_PERIODS).optional().describe('MORNING, AFTERNOON ou EVENING'),
      },
    },
    ({ dentistId, date, period }) =>
      guarded(() => {
        const day = parseLocalDate(date);
        if (!day) {
          throw new Error('date: use uma data válida no formato YYYY-MM-DD.');
        }
        return { dentistId, date, slots: availability.availableSlots(dentistId, day, period) };
      }),
  );

  server.registerTool(
    'agendar_consulta',
    {
      description:
        'Agenda uma consulta. Aplica as regras da clínica: horário futuro, dentro da grade e sem conflito.',
      inputSchema: {
        dentistId: z.number().int().positive(),
        patientId: z.number().int().positive(),
        startsAt: z.string().describe('Data e hora no formato YYYY-MM-DDTHH:mm'),
        notes: z.string().max(500).optional(),
      },
    },
    (input) => guarded(() => appointments.create(input)),
  );

  server.registerTool(
    'interpretar_pedido',
    {
      description:
        'Interpreta um pedido de agendamento em texto livre e sugere horários. Somente leitura.',
      inputSchema: {
        text: z.string().describe('Pedido, de 3 a 500 caracteres'),
        referenceDate: z.string().optional().describe('YYYY-MM-DD; padrão: hoje'),
      },
    },
    (input) => guarded(() => interpretation.interpret(input)),
  );

  return server;
}
