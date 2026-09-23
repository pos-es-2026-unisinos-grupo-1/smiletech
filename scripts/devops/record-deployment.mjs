import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
mkdirSync('reports', { recursive: true });
const commitAt = execFileSync('git', ['show', '-s', '--format=%cI', 'HEAD'], { encoding: 'utf8' }).trim();
const finishedAt = new Date().toISOString();
const deployOutcome = process.env.DEPLOY_OUTCOME || 'unknown';
const workingTreeDirty = Boolean(execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim());
const record = {
  environment: process.env.GITHUB_ACTIONS === 'true' ? 'staging-ephemeral' : 'local-demo',
  sha: process.env.GITHUB_SHA || execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  event: process.env.GITHUB_EVENT_NAME || 'local',
  runId: process.env.GITHUB_RUN_ID || null,
  status: process.env.DEPLOY_STATUS || 'unknown',
  deployOutcome,
  workingTreeDirty,
  commitAt, finishedAt,
  commitToStagingSeconds: deployOutcome === 'success' && !workingTreeDirty
    ? Math.max(0, Math.round((Date.parse(finishedAt) - Date.parse(commitAt)) / 1000))
    : null,
  note: 'Demonstração temporária. Não equivale a deploy de produção nem ao lead time de todos os commits.',
};
writeFileSync('reports/deployment.json', JSON.stringify(record, null, 2));
console.log(JSON.stringify(record, null, 2));
