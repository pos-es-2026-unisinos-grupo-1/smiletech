import { Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { AgendaWorld } from '../support/world';

When(
  'eu cancelo essa consulta com o motivo {string}',
  async function (this: AgendaWorld, reason: string) {
    await this.call('patch', `/appointments/${this.appointmentId}/cancel`, { reason });
  },
);

When('eu cancelo essa consulta sem motivo', async function (this: AgendaWorld) {
  await this.call('patch', `/appointments/${this.appointmentId}/cancel`, {});
});

When(
  'eu cancelo a consulta {int} com o motivo {string}',
  async function (this: AgendaWorld, id: number, reason: string) {
    await this.call('patch', `/appointments/${id}/cancel`, { reason });
  },
);

Then('o motivo do cancelamento é {string}', function (this: AgendaWorld, reason: string) {
  assert.equal(this.response.body.cancelReason, reason);
});

Then('a consulta continua com status {string}', function (this: AgendaWorld, status: string) {
  assert.equal(this.appointments.findById(this.appointmentId)?.status, status);
});
