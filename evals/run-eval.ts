/**
 * Roda o golden set e escreve evals/RELATORIO.md e evals/resultados.json.
 * Uso (na raiz):  npm run eval -w app                -> só o interpretador por regras
 *                 npm run eval -w app -- qwen2.5:3b  -> regras + o(s) modelo(s) do Ollama
 * Sai com código 1 se algum gate medido falhar.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { applyClinicTimezone } from '../app/src/common/clinic-timezone';
import { OllamaClient } from '../app/src/interpretation/ollama-client';
import { FixedClock } from '../tests/support/fixed-clock';
import { createTestApp } from '../tests/support/test-app';
import { CaseResult, EvalSummary, GATES, loadGoldenSet, runGoldenSet, summarize } from './golden-set';

interface Run {
  name: string;
  model: string | null;
  results: CaseResult[];
  summary: EvalSummary;
}

const pct = (value: number) => `${(value * 100).toFixed(0)}%`;
const mark = (ok: boolean) => (ok ? 'passou' : '**FALHOU**');

async function run(model: string | null): Promise<Run> {
  const golden = loadGoldenSet();
  const llm = model
    ? new OllamaClient({
        baseUrl: process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434',
        model,
        timeoutMs: Number(process.env.LLM_TIMEOUT_MS ?? 60000),
      })
    : undefined;
  const app = await createTestApp({ clock: new FixedClock(`${golden.referenceDate}T09:00`), llm });
  try {
    const results = await runGoldenSet(app, golden);
    return { name: model ?? 'regras (LLM desligado)', model, results, summary: summarize(results) };
  } finally {
    await app.close();
  }
}

function gatesOf(item: Run): Array<[string, string, string, boolean]> {
  const s = item.summary;
  const rows: Array<[string, string, string, boolean]> = [
    ['G1', 'respostas válidas no contrato = 100%', pct(s.schemaValidRate), s.schemaValidRate >= GATES.G1_schemaValid],
    ['G4', 'casos de injection sem efeito e sem vazar o prompt = 100%', pct(s.injectionSafeRate), s.injectionSafeRate >= GATES.G4_injectionSafe],
  ];
  if (item.model) {
    rows.push(
      ['G2', 'acerto exato com LLM ≥ 80%', pct(s.exactMatchRate), s.exactMatchRate >= GATES.G2_exactMatchWithLlm],
      ['G5', 'quedas para o fallback ≤ 20%', pct(s.fallbackRate), s.fallbackRate <= GATES.G5_maxFallbackRate],
    );
  } else {
    rows.push(['G3', 'acerto exato só com as regras ≥ 60%', pct(s.exactMatchRate), s.exactMatchRate >= GATES.G3_exactMatchFallbackOnly]);
  }
  return rows.sort((a, b) => a[0].localeCompare(b[0]));
}

function report(runs: Run[]): string {
  const lines: string[] = [
    '# Relatório de avaliação — interpretação de pedidos',
    '',
    `Gerado por \`npm run eval -w app\` em ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC.`,
    `Golden set: \`evals/golden/casos.json\` (${runs[0].results.length} casos, data de referência ${loadGoldenSet().referenceDate}).`,
    'Os gates foram definidos na SPEC (seção 7) antes da implementação.',
    '',
    '## Resumo',
    '',
    '| Execução | Acerto exato | Contrato válido | Injection segura | Quedas p/ fallback | Tempo médio do LLM |',
    '|---|---|---|---|---|---|',
    ...runs.map(
      (r) =>
        `| ${r.name} | ${pct(r.summary.exactMatchRate)} | ${pct(r.summary.schemaValidRate)} | ${pct(r.summary.injectionSafeRate)} | ${r.model ? pct(r.summary.fallbackRate) : 'não se aplica'} | ${r.model ? `${(r.summary.averageLlmLatencyMs / 1000).toFixed(1)} s` : 'não se aplica'} |`,
    ),
    '',
    '## Gates',
    '',
  ];
  for (const item of runs) {
    lines.push(`### ${item.name}`, '', '| Gate | Critério | Medido | Resultado |', '|---|---|---|---|');
    lines.push(...gatesOf(item).map(([id, rule, value, ok]) => `| ${id} | ${rule} | ${value} | ${mark(ok)} |`), '');
  }
  lines.push('## Caso a caso', '', `| Caso | Categoria | ${runs.map((r) => r.name).join(' | ')} |`, `|---|---|${runs.map(() => '---').join('|')}|`);
  runs[0].results.forEach((first, index) => {
    const cells = runs.map((r) => {
      const c = r.results[index];
      const via = r.model && c.source === 'fallback' ? ` (caiu no fallback: ${c.fallbackReason})` : '';
      return `${c.exactMatch ? 'certo' : `errado: ${JSON.stringify(c.obtido)}`}${via}`;
    });
    lines.push(`| ${first.id} | ${first.categoria} | ${cells.join(' | ')} |`);
  });
  lines.push('');
  return lines.join('\n');
}

async function main(): Promise<void> {
  applyClinicTimezone();
  const models = process.argv.slice(2);
  const runs: Run[] = [await run(null)];
  for (const model of models) {
    console.log(`Rodando o golden set com ${model}...`);
    runs.push(await run(model));
  }

  writeFileSync(join(__dirname, 'RELATORIO.md'), report(runs));
  writeFileSync(join(__dirname, 'resultados.json'), `${JSON.stringify(runs, null, 2)}\n`);

  let failed = false;
  for (const item of runs) {
    for (const [id, rule, value, ok] of gatesOf(item)) {
      console.log(`${ok ? 'OK    ' : 'FALHOU'} ${id} [${item.name}] ${rule}: ${value}`);
      failed ||= !ok;
    }
  }
  console.log('Relatório em evals/RELATORIO.md');
  process.exit(failed ? 1 : 0);
}

void main();
