// Exercício local explícito, restrito ao PostgreSQL da demonstração.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const compose = (...args) => execFileSync('docker', ['compose', '--env-file', '.env.demo', '-f', 'compose.demo.yml', ...args], { stdio: 'inherit' });
const request = (path) => fetch(`http://localhost:8080/api/health/${path}`, { signal: AbortSignal.timeout(5000) });
const result = { exercise: true, environment: 'local-demo', startedAt: new Date().toISOString() };
assert.equal((await request('ready')).status, 200, 'demonstração deve estar saudável antes do exercício');
try {
  compose('stop', 'postgres');
  const start = performance.now();
  result.readyWhileDown = (await request('ready')).status;
  result.responseMilliseconds = Math.round(performance.now() - start);
  result.liveWhileDown = (await request('live')).status;
  assert.equal(result.readyWhileDown, 503);
  assert.equal(result.liveWhileDown, 200);
} finally {
  compose('start', 'postgres');
}
for (let attempt = 0; attempt < 30; attempt++) {
  result.readyAfterRestore = (await request('ready')).status;
  if (result.readyAfterRestore === 200) break;
  await new Promise((resolve) => setTimeout(resolve, 1000));
}
assert.equal(result.readyAfterRestore, 200);
result.finishedAt = new Date().toISOString();
mkdirSync('reports', { recursive: true });
writeFileSync('reports/recovery-drill.json', JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
