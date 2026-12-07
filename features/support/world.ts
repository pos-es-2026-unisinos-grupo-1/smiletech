import { After, Before, setDefaultTimeout, setWorldConstructor, World } from '@cucumber/cucumber';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppointmentsRepository } from '../../app/src/appointments/appointments.repository';
import { FixedClock } from '../../tests/support/fixed-clock';
import { StubLlmClient } from '../../tests/support/stub-llm';
import { createTestApp, TEST_API_KEY } from '../../tests/support/test-app';

setDefaultTimeout(20_000);

/** Estado de um cenário: uma API nova, com banco em memória, a cada cenário. */
export class AgendaWorld extends World {
  app: INestApplication;
  clock = new FixedClock();
  /** LLM simulado; começa indisponível (os cenários não dependem de modelo). */
  llm = new StubLlmClient();
  /** null = não enviar o cabeçalho. */
  apiKey: string | null = TEST_API_KEY;
  response: request.Response;
  /** Consulta criada pelo último passo "Dado uma consulta ...". */
  appointmentId: number;

  get appointments(): AppointmentsRepository {
    return this.app.get(AppointmentsRepository);
  }

  async call(method: 'get' | 'post' | 'patch', path: string, body?: object): Promise<void> {
    let call = request(this.app.getHttpServer())[method](path);
    if (this.apiKey !== null) {
      call = call.set('x-api-key', this.apiKey);
    }
    this.response = await (body === undefined ? call : call.send(body));
  }
}

setWorldConstructor(AgendaWorld);

Before(async function (this: AgendaWorld) {
  this.app = await createTestApp({ clock: this.clock, llm: this.llm });
});

After(async function (this: AgendaWorld) {
  await this.app?.close();
});
