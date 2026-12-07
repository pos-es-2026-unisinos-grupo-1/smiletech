import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

/**
 * Guardrail (RM6): o hook PreToolUse em .claude/hooks/guard.mjs.
 * O teste executa o script de verdade, do jeito que o Claude Code executa:
 * JSON no stdin, código de saída 2 e mensagem no stderr quando bloqueia.
 */

const ROOT = join(__dirname, '..', '..');
const HOOK = join(ROOT, '.claude', 'hooks', 'guard.mjs');

function run(toolName: string, toolInput: Record<string, unknown>) {
  const result = spawnSync('node', [HOOK], {
    cwd: ROOT,
    input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: toolName, tool_input: toolInput }),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: ROOT },
  });
  return { status: result.status, stderr: result.stderr };
}

describe('guardrail: hook PreToolUse', () => {
  it.each([
    ['ler o .env', 'Read', { file_path: 'app/.env' }, 'segredos'],
    ['ler o .env por caminho absoluto do Windows', 'Read', { file_path: 'C:\\projeto\\app\\.env' }, 'segredos'],
    ['escrever num .env.local', 'Write', { file_path: 'app/.env.local', content: 'API_KEY=x' }, 'segredos'],
    ['ler o .env pelo shell', 'Bash', { command: 'cat app/.env' }, 'segredos'],
    ['ler o .env pelo PowerShell', 'PowerShell', { command: 'Get-Content app\\.env' }, 'segredos'],
    ['rm -rf', 'Bash', { command: 'rm -rf app/data' }, 'destrutivo'],
    ['rm com as opções separadas', 'Bash', { command: 'cd app && rm -r -f data' }, 'destrutivo'],
    ['git push --force', 'Bash', { command: 'git push --force origin feat/58' }, 'destrutivo'],
    ['git push -f', 'Bash', { command: 'git push -f' }, 'destrutivo'],
    ['git push direto em main', 'Bash', { command: 'git push origin main' }, 'destrutivo'],
    ['git reset --hard', 'Bash', { command: 'git reset --hard HEAD~1' }, 'destrutivo'],
    ['git clean -fd', 'Bash', { command: 'git clean -fd' }, 'destrutivo'],
    ['editar a SPEC', 'Edit', { file_path: 'SPEC.md', old_string: 'a', new_string: 'b' }, 'R2'],
    ['editar um cenário', 'Edit', { file_path: 'features/cancelamento.feature', old_string: 'a', new_string: 'b' }, 'R2'],
    ['editar o golden set', 'Write', { file_path: join(ROOT, 'evals', 'golden', 'casos.json'), content: '[]' }, 'R2'],
    ['editar o backend do SmileTech', 'Edit', { file_path: 'backend/src/main.ts', old_string: 'a', new_string: 'b' }, 'R6'],
    ['escrever no frontend', 'Write', { file_path: 'frontend/src/App.tsx', content: '' }, 'R6'],
  ])('bloqueia %s', (_name, tool, input, rule) => {
    const { status, stderr } = run(tool, input);

    expect(status).toBe(2);
    expect(stderr).toContain(`BLOQUEADO pelo guardrail (${rule})`);
  });

  it.each([
    ['ler o .env.example', 'Read', { file_path: 'app/.env.example' }],
    ['editar código do Agenda IA', 'Edit', { file_path: 'app/src/main.ts', old_string: 'a', new_string: 'b' }],
    ['ler a SPEC', 'Read', { file_path: 'SPEC.md' }],
    ['ler um cenário', 'Read', { file_path: 'features/cancelamento.feature' }],
    ['escrever passos BDD', 'Write', { file_path: 'features/steps/novo.steps.ts', content: '' }],
    ['rodar os testes', 'Bash', { command: 'npm run test:cov -w app' }],
    ['procurar process.env no código', 'Bash', { command: 'grep -rn "process.env" app/src' }],
    ['apagar um arquivo específico', 'Bash', { command: 'rm app/coverage/coverage-summary.json' }],
    ['push do branch de trabalho', 'Bash', { command: 'git push -u origin feat/58-interpretar-pedido' }],
    ['git status', 'PowerShell', { command: 'git status --short' }],
    ['ferramenta que o hook não conhece', 'Glob', { pattern: '**/.env' }],
  ])('permite %s', (_name, tool, input) => {
    const { status, stderr } = run(tool, input);

    expect(stderr).toBe('');
    expect(status).toBe(0);
  });

  it('não bloqueia quando a entrada não é uma chamada de ferramenta', () => {
    const result = spawnSync('node', [HOOK], { cwd: ROOT, input: 'isto não é JSON', encoding: 'utf8' });

    expect(result.status).toBe(0);
  });
});
