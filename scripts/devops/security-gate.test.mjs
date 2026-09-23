import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate } from './security-gate.mjs';

test('SAST bloqueia ERROR e mantém WARNING como alerta', () => {
  assert.equal(evaluate('semgrep', { results: [{ extra: { severity: 'ERROR' } }, { extra: { severity: 'WARNING' } }], errors: [] }), 1);
  assert.equal(evaluate('semgrep', { results: [{ extra: { severity: 'WARNING' } }], errors: [] }), 0);
});
test('scan incompleto não passa como seguro', () => {
  assert.throws(() => evaluate('semgrep', { results: [], errors: [{}] }));
  assert.throws(() => evaluate('zap', { site: [] }));
  assert.throws(() => evaluate('zap', { site: [{}] }));
  assert.throws(() => evaluate('zap', { site: [{ alerts: [{}] }] }));
  assert.throws(() => evaluate('semgrep', {}));
});
test('ZAP bloqueia alto e permite médio/baixo', () => {
  assert.equal(evaluate('zap', { site: [{ alerts: [{ riskcode: '3' }, { riskcode: '2' }] }] }), 1);
  assert.equal(evaluate('zap', { site: [{ alerts: [{ riskcode: '2' }] }] }), 0);
});
