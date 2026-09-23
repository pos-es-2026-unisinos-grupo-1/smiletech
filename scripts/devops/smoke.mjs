import assert from 'node:assert/strict';
const base = process.env.SMOKE_URL || 'http://localhost:8080';
const get = (path, options = {}) => fetch(`${base}${path}`, { signal: AbortSignal.timeout(5000), ...options });
assert.equal((await get('/')).status, 200, 'frontend');
for (const path of ['/api/health/live', '/api/health/ready']) {
  const response = await get(path);
  assert.equal(response.status, 200, path);
  assert.equal((await response.json()).status, 'ok');
}
assert.equal((await get('/api/auth/me')).status, 401, 'rota privada sem token');
assert.equal((await get('/api/auth/simulate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status, 404, 'simulador desabilitado');
const response = await get('/api/health/live', { headers: { Origin: 'https://untrusted.invalid' } });
assert.equal(response.headers.get('access-control-allow-origin'), null, 'origem externa bloqueada');
assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
console.log('Smoke: web, liveness, readiness, autenticação, simulador, CORS e headers OK.');
