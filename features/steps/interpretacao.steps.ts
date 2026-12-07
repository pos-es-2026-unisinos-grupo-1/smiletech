import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { AgendaWorld } from '../support/world';

/** Retrato das consultas antes de interpretar, para provar que nada foi criado ou alterado. */
const snapshots = new WeakMap<AgendaWorld, string>();
const snapshotOf = (world: AgendaWorld) => JSON.stringify(world.appointments.list());

Given('que o LLM responde com:', function (this: AgendaWorld, raw: string) {
  this.llm.respondWith(raw);
});

Given('que o LLM está indisponível', function (this: AgendaWorld) {
  this.llm.failWith('unreachable');
});

async function interpret(world: AgendaWorld, text: string): Promise<void> {
  snapshots.set(world, snapshotOf(world));
  await world.call('post', '/appointments/interpret', { text });
}

When('eu peço para interpretar {string}', async function (this: AgendaWorld, text: string) {
  await interpret(this, text);
});

When(
  'eu peço para interpretar um texto de {int} caracteres',
  async function (this: AgendaWorld, length: number) {
    await interpret(this, 'a'.repeat(length));
  },
);

Then('a origem da interpretação é {string}', function (this: AgendaWorld, source: string) {
  assert.equal(this.response.body.source, source, JSON.stringify(this.response.body));
});

Then('a intenção tem dentista {int}', function (this: AgendaWorld, dentistId: number) {
  assert.equal(this.response.body.intent.dentistId, dentistId);
});

Then('a intenção não tem dentista', function (this: AgendaWorld) {
  assert.equal(this.response.body.intent.dentistId, null);
});

Then('a intenção tem data {string}', function (this: AgendaWorld, date: string) {
  assert.equal(this.response.body.intent.date, date);
});

Then('a intenção tem período {string}', function (this: AgendaWorld, period: string) {
  assert.equal(this.response.body.intent.period, period);
});

Then('a intenção tem hora {string}', function (this: AgendaWorld, time: string) {
  assert.equal(this.response.body.intent.time, time);
});

Then('o primeiro horário sugerido é {string}', function (this: AgendaWorld, slot: string) {
  assert.equal(this.response.body.suggestedSlots[0], slot);
});

Then('não há horários sugeridos', function (this: AgendaWorld) {
  assert.deepEqual(this.response.body.suggestedSlots, []);
});

Then('há um aviso contendo {string}', function (this: AgendaWorld, text: string) {
  const warnings: string[] = this.response.body.warnings;
  assert.ok(warnings.some((warning) => warning.includes(text)), `Avisos: ${warnings.join(' | ')}`);
});

Then('a resposta não contém {string}', function (this: AgendaWorld, text: string) {
  assert.ok(!JSON.stringify(this.response.body).includes(text));
});

Then('nenhuma consulta foi criada ou alterada', function (this: AgendaWorld) {
  assert.equal(snapshotOf(this), snapshots.get(this));
});
