#!/usr/bin/env node
// Eval de trigger da skill nova-regra-agendamento (RM5).
// Para cada pedido de casos.json, pergunta a um modelo se ele carregaria a skill
// conhecendo só o nome e a descrição dela, e calcula precisão, recall e F1.
// Uso: node .agents/skills/nova-regra-agendamento/evals/rodar.mjs v1   (ou v2)
// Precisa do Claude Code: variável CLAUDE_CODE_EXECPATH ou "claude" no PATH.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = (name) => fileURLToPath(new URL(name, import.meta.url));
const version = process.argv[2] ?? 'v2';
const { skill, casos } = JSON.parse(readFileSync(here('casos.json'), 'utf8'));
const description = JSON.parse(readFileSync(here('descricoes.json'), 'utf8'))[version];
if (!description) {
  console.error(`Descrição "${version}" não existe em descricoes.json.`);
  process.exit(1);
}

const CLAUDE = process.env.CLAUDE_CODE_EXECPATH || 'claude';
const MODEL = process.env.EVAL_MODEL || 'haiku';
const PARALLEL = 4;

const question = (pedido) =>
  [
    'Você é um agente de código num repositório e tem uma skill disponível:',
    `nome: ${skill}`,
    `descrição: ${description}`,
    '',
    'Pedido do usuário:',
    `"""${pedido}"""`,
    '',
    'Você carregaria essa skill para atender esse pedido? Responda somente SIM ou NAO.',
  ].join('\n');

function ask(pedido) {
  return new Promise((resolve) => {
    // Roda fora do repositório para o modelo não ler o AGENTS.md nem o código.
    const child = spawn(CLAUDE, ['-p', question(pedido), '--model', MODEL, '--output-format', 'json'], {
      cwd: tmpdir(),
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    child.stdout.on('data', (chunk) => (out += chunk));
    const timer = setTimeout(() => child.kill(), 120_000);
    child.on('close', () => {
      clearTimeout(timer);
      try {
        const data = JSON.parse(out);
        resolve({ answer: String(data.result ?? ''), costUsd: data.total_cost_usd ?? 0 });
      } catch {
        resolve({ answer: '', costUsd: 0 });
      }
    });
    child.on('error', () => resolve({ answer: '', costUsd: 0 }));
  });
}

const normalize = (text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toUpperCase();

async function main() {
  const results = [];
  const queue = [...casos];
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      for (let item = queue.shift(); item; item = queue.shift()) {
        const { answer, costUsd } = await ask(item.pedido);
        const text = normalize(answer);
        const disparou = text.startsWith('SIM') ? true : text.startsWith('NAO') ? false : null;
        results.push({ ...item, resposta: answer.trim().slice(0, 40), disparou, costUsd });
      }
    }),
  );
  results.sort((a, b) => a.id.localeCompare(b.id));

  const valid = results.filter((r) => r.disparou !== null);
  const tp = valid.filter((r) => r.esperado && r.disparou).length;
  const fp = valid.filter((r) => !r.esperado && r.disparou).length;
  const fn = valid.filter((r) => r.esperado && !r.disparou).length;
  const tn = valid.filter((r) => !r.esperado && !r.disparou).length;
  const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
  const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
  const round = (n) => Math.round(n * 1000) / 1000;

  const summary = {
    skill,
    versao: version,
    modelo: MODEL,
    descricao: description,
    casos: results.length,
    semResposta: results.length - valid.length,
    matriz: { tp, fp, fn, tn },
    precisao: round(precision),
    recall: round(recall),
    f1: round(f1),
    custoUsd: round(results.reduce((sum, r) => sum + r.costUsd, 0)),
    resultados: results.map(({ id, esperado, disparou, resposta }) => ({ id, esperado, disparou, resposta })),
  };
  writeFileSync(here(`resultado-${version}.json`), JSON.stringify(summary, null, 2) + '\n');

  for (const r of results) {
    const ok = r.disparou === r.esperado ? 'ok ' : 'ERR';
    console.log(`${ok} ${r.id} esperado=${r.esperado ? 'SIM' : 'NAO'} respondeu=${r.resposta || '(sem resposta)'}`);
  }
  console.log(`\n${version}: precisão ${summary.precisao} | recall ${summary.recall} | F1 ${summary.f1} | sem resposta ${summary.semResposta}`);
}

main();
