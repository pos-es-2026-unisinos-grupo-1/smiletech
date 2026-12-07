import { Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { AppointmentStatus } from '../../app/src/appointments/appointments.repository';
import { parseLocalDateTime } from '../../app/src/common/local-date-time';
import { DatabaseService } from '../../app/src/database/database.service';
import { DentistsService } from '../../app/src/dentists/dentists.service';
import { AgendaWorld } from '../support/world';

const STATUS_BY_WORD: Record<string, AppointmentStatus> = {
  agendada: 'SCHEDULED',
  confirmada: 'CONFIRMED',
  cancelada: 'CANCELLED',
};

Given('a carga inicial de dentistas e pacientes', function (this: AgendaWorld) {
  const database = this.app.get(DatabaseService);
  const count = (table: string) =>
    database.get<{ total: number }>(`SELECT COUNT(*) AS total FROM ${table}`)?.total;
  assert.equal(count('dentists'), 4);
  assert.equal(count('patients'), 5);
});

Given('que agora é {string}', function (this: AgendaWorld, now: string) {
  this.clock.set(now);
});

Given(
  'uma consulta {word} para o paciente {int} com o dentista {int} em {string}',
  function (this: AgendaWorld, word: string, patientId: number, dentistId: number, startsAt: string) {
    const status = STATUS_BY_WORD[word];
    assert.ok(status, `Situação desconhecida no cenário: ${word}`);

    // Grava direto no banco: o cenário descreve um estado que já existia, não um agendamento novo.
    const weekday = (parseLocalDateTime(startsAt) as Date).getDay();
    const hours = this.app
      .get(DentistsService)
      .workingHoursOf(dentistId)
      .find((item) => item.dayOfWeek === weekday);

    this.appointmentId = this.appointments.insert({
      dentistId,
      patientId,
      startsAt,
      durationMinutes: hours?.slotIntervalMinutes ?? 30,
      status,
      cancelReason: status === 'CANCELLED' ? 'Cancelada antes do cenário' : null,
      now: '2026-12-01T08:00',
    }).id;
  },
);

Given('que nenhuma chave de API é enviada', function (this: AgendaWorld) {
  this.apiKey = null;
});

Given('que a chave de API enviada é {string}', function (this: AgendaWorld, key: string) {
  this.apiKey = key;
});

When('eu verifico a saúde da API', async function (this: AgendaWorld) {
  await this.call('get', '/health');
});

Then('a resposta tem status {int}', function (this: AgendaWorld, status: number) {
  assert.equal(
    this.response.status,
    status,
    `Corpo da resposta: ${JSON.stringify(this.response.body)}`,
  );
});

Then('a mensagem de erro contém {string}', function (this: AgendaWorld, text: string) {
  assert.ok(
    String(this.response.body.message).includes(text),
    `Mensagem recebida: ${this.response.body.message}`,
  );
});
