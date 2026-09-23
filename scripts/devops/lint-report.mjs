import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('reports', { recursive: true });
let failed = false;
for (const workspace of ['backend', 'frontend', 'mobile']) {
  // npm exec evita o --fix do script antigo do backend.
  const result = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm',
    ['exec', '-w', workspace, '--', 'eslint', 'src', '--format', 'json'],
    { encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 20 * 1024 * 1024 });
  writeFileSync(`reports/lint-${workspace}.json`, result.stdout || '[]');
  if (result.stderr) console.error(result.stderr);
  console.log(`${workspace}: lint exit ${result.status}`);
  failed ||= result.status !== 0;
}
process.exitCode = failed ? 1 : 0;
