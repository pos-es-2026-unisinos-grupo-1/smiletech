import { Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { AgendaWorld } from '../support/world';

When(
  'eu agendo o paciente {int} com o dentista {int} em {string}',
  async function (this: AgendaWorld, patientId: number, dentistId: number, startsAt: string) {
    await this.call('post', '/appointments', { patientId, dentistId, startsAt });
  },
);

When(
  'eu envio um agendamento sem o campo {string}',
  async function (this: AgendaWorld, field: string) {
    const body: Record<string, unknown> = {
      patientId: 1,
      dentistId: 2,
      startsAt: '2026-12-15T14:00',
    };
    delete body[field];
    await this.call('post', '/appointments', body);
  },
);

When('eu listo as consultas de {string}', async function (this: AgendaWorld, date: string) {
  await this.call('get', `/appointments?date=${date}`);
});

Then('a consulta tem status {string}', function (this: AgendaWorld, status: string) {
  assert.equal(this.response.body.status, status);
});

Then('a consulta tem duração de {int} minutos', function (this: AgendaWorld, minutes: number) {
  assert.equal(this.response.body.durationMinutes, minutes);
});

Then('a lista de consultas tem {int} itens', function (this: AgendaWorld, total: number) {
  assert.equal(this.response.body.length, total);
});
