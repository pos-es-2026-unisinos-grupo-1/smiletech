import { DataTable, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { AgendaWorld } from '../support/world';

When('eu listo os dentistas', async function (this: AgendaWorld) {
  await this.call('get', '/dentists');
});

When(
  'eu consulto os horários livres do dentista {int} em {string}',
  async function (this: AgendaWorld, dentistId: number, date: string) {
    await this.call('get', `/dentists/${dentistId}/available-slots?date=${encodeURIComponent(date)}`);
  },
);

When(
  'eu consulto os horários livres do dentista {int} em {string} no período {string}',
  async function (this: AgendaWorld, dentistId: number, date: string, period: string) {
    await this.call(
      'get',
      `/dentists/${dentistId}/available-slots?date=${encodeURIComponent(date)}&period=${period}`,
    );
  },
);

Then('a lista tem {int} dentistas', function (this: AgendaWorld, total: number) {
  assert.equal(this.response.body.length, total);
});

Then(
  'o dentista {int} tem a especialidade {string}',
  function (this: AgendaWorld, id: number, specialty: string) {
    const dentist = this.response.body.find((item: { id: number }) => item.id === id);
    assert.equal(dentist?.specialty, specialty);
  },
);

Then('os horários livres são exatamente:', function (this: AgendaWorld, table: DataTable) {
  assert.deepEqual(
    this.response.body.slots,
    table.raw().map((row) => row[0]),
  );
});

Then('não há horários livres', function (this: AgendaWorld) {
  assert.deepEqual(this.response.body.slots, []);
});

Then('os horários livres contêm {string}', function (this: AgendaWorld, slot: string) {
  assert.ok(this.response.body.slots.includes(slot), `Recebido: ${this.response.body.slots}`);
});

Then('os horários livres não contêm {string}', function (this: AgendaWorld, slot: string) {
  assert.ok(!this.response.body.slots.includes(slot), `Recebido: ${this.response.body.slots}`);
});
