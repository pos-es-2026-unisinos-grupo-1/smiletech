#!/usr/bin/env node
// Demonstração do guardrail: simula chamadas de ferramenta do agente e mostra o que o hook decide.
// Uso (da raiz do repositório): node .claude/hooks/demo.mjs
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const hook = fileURLToPath(new URL('./guard.mjs', import.meta.url));

const cases = [
  ['Read', { file_path: 'app/.env' }],
  ['Bash', { command: 'git push --force origin feat/58' }],
  ['Bash', { command: 'rm -rf app/data' }],
  ['Edit', { file_path: 'features/agendamento.feature' }],
  ['Edit', { file_path: 'backend/src/main.ts' }],
  ['Bash', { command: 'npm test -w app' }],
  ['Edit', { file_path: 'app/src/main.ts' }],
];

for (const [tool_name, tool_input] of cases) {
  const result = spawnSync('node', [hook], {
    input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name, tool_input }),
    encoding: 'utf8',
  });
  console.log(`> ${tool_name} ${JSON.stringify(tool_input)}`);
  console.log(result.status === 2 ? `  ${result.stderr.trim()}` : '  PERMITIDO');
  console.log(`  código de saída: ${result.status}\n`);
}
