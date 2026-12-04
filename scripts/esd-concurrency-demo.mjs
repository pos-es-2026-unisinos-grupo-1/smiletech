#!/usr/bin/env node
/**
 * Script de Demonstração da Tarefa 1 de ESD (Engenharia de Software Distribuído)
 *
 * Executa contra o ambiente distribuído completo via Load Balancer Nginx
 * (http://localhost:8088) e comprova experimentalmente:
 * 1. Transparência de replicação e balanceamento Round-Robin (`X-Instance-Id`: backend-1/backend-2).
 * 2. Exclusão Mútua Distribuída via Redis (`SET NX PX` + Lua) em região crítica:
 *    10 requisições simultâneas no mesmo horário produzem exatamente 1x HTTP 201 e 9x HTTP 409.
 * 3. Paralelismo sem falso conflito: 2 requisições simultâneas em horários distintos do
 *    mesmo dentista no mesmo dia são ambas efetivadas (2x HTTP 201).
 * 4. Comunicação Indireta Assíncrona (RabbitMQ + Worker independente + Mailpit):
 *    confirma consumo das 3 mensagens, entrega dos 3 e-mails de confirmação e 0 mensagens na DLQ.
 */

import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';

const BASE_URL = process.env.BASE_URL || 'http://localhost:8088';
const MAILPIT_URL = process.env.MAILPIT_URL || 'http://localhost:8026';
const RABBITMQ_API_URL =
  process.env.RABBITMQ_API_URL || 'http://localhost:15674';
const RABBITMQ_USER = process.env.RABBITMQ_USER || 'smiletech';
const RABBITMQ_PASS = process.env.RABBITMQ_PASS || 'smiletech_esd';
const DEMO_EMAIL = process.env.DEMO_EMAIL || 'admin@smiletech.com';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'Senha123';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatDateYmd(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function computeLatencyStats(latenciesMs) {
  const sorted = [...latenciesMs].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, value) => acc + value, 0);
  const p95Index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil(sorted.length * 0.95) - 1),
  );
  return {
    min: sorted[0].toFixed(2),
    avg: (sum / sorted.length).toFixed(2),
    p95: sorted[p95Index].toFixed(2),
    max: sorted[sorted.length - 1].toFixed(2),
  };
}

async function apiRequest(path, options = {}) {
  const startedAt = performance.now();
  const response = await fetch(`${BASE_URL}${path}`, options);
  const elapsedMs = performance.now() - startedAt;
  const instanceId = response.headers.get('x-instance-id') || 'desconhecido';

  let body = null;
  const text = await response.text();
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }

  return {
    status: response.status,
    ok: response.ok,
    instanceId,
    elapsedMs,
    body,
  };
}

async function getMailpitMessages() {
  const response = await fetch(`${MAILPIT_URL}/api/v1/messages?limit=50`);
  if (!response.ok) {
    throw new Error(`Falha ao consultar Mailpit: HTTP ${response.status}`);
  }
  return response.json();
}

async function getRabbitMqQueues() {
  const authHeader =
    'Basic ' + Buffer.from(`${RABBITMQ_USER}:${RABBITMQ_PASS}`).toString('base64');
  const response = await fetch(`${RABBITMQ_API_URL}/api/queues`, {
    headers: { Authorization: authHeader },
  });
  if (!response.ok) {
    throw new Error(`Falha ao consultar RabbitMQ API: HTTP ${response.status}`);
  }
  return response.json();
}

async function ensureSevenDaySchedule(headers, dentistId) {
  const scheduleRes = await apiRequest(`/api/schedules/${dentistId}`, {
    headers,
  });
  const currentDays = Array.isArray(scheduleRes.body?.days)
    ? scheduleRes.body.days.filter((d) => d.enabled)
    : [];

  if (currentDays.length < 7) {
    const days = Array.from({ length: 7 }, (_, dayOfWeek) => ({
      dayOfWeek,
      enabled: true,
      startTime: '08:00',
      endTime: '18:00',
      slotIntervalMinutes: 30,
    }));

    const updateRes = await apiRequest(`/api/schedules/${dentistId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ days }),
    });
    assert.equal(
      updateRes.ok,
      true,
      `Falha ao garantir grade semanal do dentista: ${JSON.stringify(updateRes.body)}`,
    );
  }
}

async function findCleanFutureSlots(headers, dentistId) {
  for (let offset = 2; offset <= 45; offset++) {
    const candidate = new Date();
    candidate.setDate(candidate.getDate() + offset);
    const dateStr = formatDateYmd(candidate);

    const slotsRes = await apiRequest(
      `/api/appointments/available-slots?dentistId=${encodeURIComponent(dentistId)}&date=${encodeURIComponent(dateStr)}`,
      { headers },
    );

    if (slotsRes.ok && Array.isArray(slotsRes.body?.slots)) {
      const slots = slotsRes.body.slots;
      if (slots.length >= 3) {
        return {
          date: dateStr,
          slotA: slots[0],
          slotB: slots[1],
          slotC: slots[2],
        };
      }
    }
  }

  throw new Error(
    'Não foi possível encontrar uma data futura com pelo menos 3 horários livres.',
  );
}

async function main() {
  console.log('======================================================================');
  console.log(' SmileTech ESD — Demonstração de Arquitetura Distribuída (Tarefa 1)');
  console.log('======================================================================');
  console.log(`Load Balancer Nginx : ${BASE_URL}`);
  console.log(`RabbitMQ Management : ${RABBITMQ_API_URL}`);
  console.log(`Mailpit Web UI      : ${MAILPIT_URL}`);
  console.log('');

  // --------------------------------------------------------------------------
  // 0. Health Check + Prova de Balanceamento Round-Robin entre Réplicas
  // --------------------------------------------------------------------------
  console.log('>>> [Setup] Verificando /api/health/ready atrás do Load Balancer Nginx...');
  const healthInstances = [];
  for (let i = 0; i < 4; i++) {
    const health = await apiRequest('/api/health/ready');
    assert.equal(
      health.status,
      200,
      `Health check falhou: ${JSON.stringify(health.body)}`,
    );
    healthInstances.push(health.instanceId);
    console.log(
      `  Probe #${i + 1}: HTTP ${health.status} | X-Instance-Id=${health.instanceId} | ${health.elapsedMs.toFixed(1)} ms | deps=${JSON.stringify(health.body.dependencies)}`,
    );
  }
  console.log(`  Instâncias observadas no Round-Robin: ${[...new Set(healthInstances)].join(', ')}`);
  console.log('');

  // --------------------------------------------------------------------------
  // 1. Autenticação + Descoberta de Dentista, Grade, Paciente e Slots Limpos
  // --------------------------------------------------------------------------
  console.log('>>> [Setup] Autenticando e preparando dados do experimento...');
  const loginRes = await apiRequest('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: DEMO_EMAIL, password: DEMO_PASSWORD }),
  });
  assert.equal(
    loginRes.ok,
    true,
    `Falha no login (${DEMO_EMAIL}): HTTP ${loginRes.status} ${JSON.stringify(loginRes.body)}`,
  );

  const authHeaders = {
    Authorization: `Bearer ${loginRes.body.token}`,
    'Content-Type': 'application/json',
  };

  const dentistsRes = await apiRequest('/api/appointments/dentists', {
    headers: authHeaders,
  });
  assert.equal(dentistsRes.ok, true, 'Falha ao listar dentistas.');
  const dentist =
    dentistsRes.body.find((d) => d.role === 'DENTIST') || dentistsRes.body[0];
  assert.ok(dentist?.id, 'Nenhum dentista encontrado no ambiente.');

  await ensureSevenDaySchedule(authHeaders, dentist.id);

  const patientsRes = await apiRequest('/api/patients', {
    headers: authHeaders,
  });
  assert.equal(patientsRes.ok, true, 'Falha ao listar pacientes.');
  const patient = patientsRes.body.find(
    (p) => p.active !== false && typeof p.email === 'string' && p.email.includes('@'),
  );
  assert.ok(patient?.id, 'Nenhum paciente ativo com e-mail válido encontrado.');

  const { date, slotA, slotB, slotC } = await findCleanFutureSlots(
    authHeaders,
    dentist.id,
  );
  const mailpitBefore = await getMailpitMessages();
  const initialMailTotal = mailpitBefore.total ?? 0;

  console.log(`  Dentista selecionado : ${dentist.name} (${dentist.id})`);
  console.log(`  Paciente selecionado : ${patient.name} <${patient.email}>`);
  console.log(`  Data futura limpa    : ${date} (slots: ${slotA}, ${slotB}, ${slotC})`);
  console.log(`  E-mails iniciais     : ${initialMailTotal} no Mailpit`);
  console.log('');

  // --------------------------------------------------------------------------
  // 2. TESTE 1: Região Crítica — 10 requisições simultâneas no mesmo horário
  // --------------------------------------------------------------------------
  const scheduledAtA = new Date(`${date}T${slotA}:00`).toISOString();
  console.log(
    `>>> [Teste 1] Disparando 10 requisições POST /api/appointments SIMULTÂNEAS para ${date} ${slotA} (${scheduledAtA})...`,
  );

  const concurrentResults = await Promise.all(
    Array.from({ length: 10 }, (_, index) =>
      apiRequest('/api/appointments', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          patientId: patient.id,
          dentistId: dentist.id,
          scheduledAt: scheduledAtA,
          procedureType: `Avaliação Concorrente ESD #${index + 1}`,
        }),
      }).then((res) => ({ index: index + 1, ...res })),
    ),
  );

  const instanceCounts = {};
  for (const r of concurrentResults) {
    instanceCounts[r.instanceId] = (instanceCounts[r.instanceId] || 0) + 1;
    const summary =
      r.status === 201
        ? `CREATED id=${r.body?.appointment?.id}`
        : `CONFLICT code=${r.body?.code || r.body?.message?.code || 'N/A'} (${r.body?.message || 'rejeitado'})`;
    console.log(
      `  Req #${String(r.index).padStart(2, '0')} | HTTP ${r.status} | X-Instance-Id=${r.instanceId.padEnd(9)} | ${r.elapsedMs.toFixed(2).padStart(7)} ms | ${summary}`,
    );
  }

  const createdCount = concurrentResults.filter((r) => r.status === 201).length;
  const conflictCount = concurrentResults.filter((r) => r.status === 409).length;
  const stats = computeLatencyStats(concurrentResults.map((r) => r.elapsedMs));

  console.log('');
  console.log(`  Resultado HTTP          : ${createdCount}x HTTP 201 | ${conflictCount}x HTTP 409`);
  console.log(`  Distribuição Nginx      : ${JSON.stringify(instanceCounts)}`);
  console.log(
    `  Latência HTTP (ms)      : min=${stats.min} | média=${stats.avg} | p95=${stats.p95} | max=${stats.max}`,
  );

  assert.equal(
    createdCount,
    1,
    `Esperado exatamente 1 agendamento criado (201), obtido ${createdCount}`,
  );
  assert.equal(
    conflictCount,
    9,
    `Esperado exatamente 9 conflitos (409), obtido ${conflictCount}`,
  );

  // Confirma persistência única no PostgreSQL via GET /api/appointments
  const dayAppointmentsRes = await apiRequest(
    `/api/appointments?startDate=${encodeURIComponent(date)}&endDate=${encodeURIComponent(date)}&dentistId=${encodeURIComponent(dentist.id)}`,
    { headers: authHeaders },
  );
  assert.equal(dayAppointmentsRes.ok, true, 'Falha ao consultar agendamentos do dia.');
  const persistedForSlotA = dayAppointmentsRes.body.filter(
    (app) => new Date(app.scheduledAt).toISOString() === scheduledAtA && app.status !== 'CANCELLED',
  );
  assert.equal(
    persistedForSlotA.length,
    1,
    `Esperado apenas 1 agendamento persistido para ${scheduledAtA}, encontrado ${persistedForSlotA.length}`,
  );
  console.log(
    `  Integridade PostgreSQL  : confirmado exatamente ${persistedForSlotA.length} agendamento ativo para ${date} ${slotA}.`,
  );
  console.log('');

  // --------------------------------------------------------------------------
  // 3. TESTE 2: Paralelismo sem falso conflito (2 horários distintos no mesmo dia)
  // --------------------------------------------------------------------------
  const scheduledAtB = new Date(`${date}T${slotB}:00`).toISOString();
  const scheduledAtC = new Date(`${date}T${slotC}:00`).toISOString();
  console.log(
    `>>> [Teste 2] Disparando 2 requisições simultâneas em horários distintos (${slotB} e ${slotC}) no mesmo dia...`,
  );

  const parallelDistinctResults = await Promise.all([
    apiRequest('/api/appointments', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        patientId: patient.id,
        dentistId: dentist.id,
        scheduledAt: scheduledAtB,
        procedureType: 'Limpeza ESD Slot B',
      }),
    }),
    apiRequest('/api/appointments', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        patientId: patient.id,
        dentistId: dentist.id,
        scheduledAt: scheduledAtC,
        procedureType: 'Restauração ESD Slot C',
      }),
    }),
  ]);

  for (const [idx, res] of parallelDistinctResults.entries()) {
    console.log(
      `  Req #${idx + 1} | HTTP ${res.status} | X-Instance-Id=${res.instanceId.padEnd(9)} | ${res.elapsedMs.toFixed(2).padStart(7)} ms | appointmentId=${res.body?.appointment?.id}`,
    );
    assert.equal(
      res.status,
      201,
      `Requisição em horário distinto deveria retornar 201, retornou ${res.status}`,
    );
  }
  console.log('  Resultado Teste 2       : 2/2 agendamentos distintos confirmados sem falso conflito.');
  console.log('');

  // --------------------------------------------------------------------------
  // 4. TESTE 3: Comunicação Indireta Assíncrona (RabbitMQ + Worker + Mailpit)
  // --------------------------------------------------------------------------
  console.log(
    '>>> [Teste 3] Validando consumo assíncrono no RabbitMQ e entrega de e-mails no Mailpit...',
  );

  const expectedMailTotal = initialMailTotal + 3;
  let mailpitAfter = null;
  let queuesAfter = null;

  for (let attempt = 0; attempt < 25; attempt++) {
    [mailpitAfter, queuesAfter] = await Promise.all([
      getMailpitMessages(),
      getRabbitMqQueues(),
    ]);

    const mainQueue = queuesAfter.find(
      (q) => q.name === 'smiletech.appointment.notifications',
    );
    const totalNow = mailpitAfter.total ?? 0;

    if (totalNow >= expectedMailTotal && mainQueue && mainQueue.messages === 0) {
      break;
    }
    await sleep(400);
  }

  const finalMailTotal = mailpitAfter.total ?? 0;
  const newEmailsCount = finalMailTotal - initialMailTotal;
  const mainQueue = queuesAfter.find(
    (q) => q.name === 'smiletech.appointment.notifications',
  );
  const dlqQueue = queuesAfter.find(
    (q) => q.name === 'smiletech.appointment.notifications.dlq',
  );

  assert.ok(mainQueue, 'Fila smiletech.appointment.notifications não encontrada no RabbitMQ.');
  assert.ok(dlqQueue, 'Fila DLQ smiletech.appointment.notifications.dlq não encontrada no RabbitMQ.');

  console.log(
    `  Mailpit E-mails         : antes=${initialMailTotal} | depois=${finalMailTotal} | novos=${newEmailsCount} (esperado=3)`,
  );
  const recentMessages = (mailpitAfter.messages || []).slice(0, 3);
  for (const msg of recentMessages) {
    const toList = (msg.To || []).map((t) => t.Address).join(', ');
    console.log(`    - [${msg.ID}] Para: ${toList} | Assunto: ${msg.Subject}`);
  }

  console.log(
    `  RabbitMQ Fila Principal : ${mainQueue.name} | consumers=${mainQueue.consumers} | messages=${mainQueue.messages} | ready=${mainQueue.messages_ready} | unacked=${mainQueue.messages_unacknowledged}`,
  );
  console.log(
    `  RabbitMQ DLQ            : ${dlqQueue.name} | messages=${dlqQueue.messages}`,
  );

  assert.equal(
    newEmailsCount,
    3,
    `Esperados exatamente 3 novos e-mails no Mailpit, recebidos ${newEmailsCount}`,
  );
  assert.ok(
    mainQueue.consumers >= 1,
    'Esperado pelo menos 1 consumidor ativo (notification-worker) na fila principal.',
  );
  assert.equal(
    mainQueue.messages,
    0,
    `Fila principal ainda possui ${mainQueue.messages} mensagem(ns) pendente(s).`,
  );
  assert.equal(
    dlqQueue.messages,
    0,
    `DLQ possui ${dlqQueue.messages} mensagem(ns) — esperado 0.`,
  );

  console.log('');
  console.log('======================================================================');
  console.log(' SUCESSO TOTAL: Todos os requisitos distribuídos da Tarefa 1 validados!');
  console.log('======================================================================');
}

main().catch((error) => {
  console.error('\n[ERRO NA DEMONSTRAÇÃO ESD]:', error);
  process.exit(1);
});
