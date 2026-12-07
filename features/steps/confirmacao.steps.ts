import { When } from '@cucumber/cucumber';
import { AgendaWorld } from '../support/world';

When('eu confirmo essa consulta', async function (this: AgendaWorld) {
  await this.call('patch', `/appointments/${this.appointmentId}/confirm`);
});

When('eu confirmo a consulta {int}', async function (this: AgendaWorld, id: number) {
  await this.call('patch', `/appointments/${id}/confirm`);
});
