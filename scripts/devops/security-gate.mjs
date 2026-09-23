import { readFileSync } from 'node:fs';

// Relatório ausente, inválido ou com erro de scanner sempre bloqueia.
export function evaluate(kind, report) {
  if (kind === 'semgrep') {
    if (!Array.isArray(report.results) || !Array.isArray(report.errors)) throw new Error('SAST inválido');
    if (report.errors.length) throw new Error('SAST incompleto: há erros de análise');
    return report.results.filter((r) => r.extra.severity === 'ERROR').length;
  }
  if (kind === 'zap') {
    if (!Array.isArray(report.site) || !report.site.length) throw new Error('DAST sem alvo analisado');
    if (report.site.some((s) => !Array.isArray(s.alerts))) throw new Error('DAST inválido');
    const alerts = report.site.flatMap((s) => s.alerts);
    if (alerts.some((a) => !['0', '1', '2', '3'].includes(String(a.riskcode)))) throw new Error('Risco DAST inválido');
    return alerts.filter((a) => Number(a.riskcode) >= 3).length;
  }
  throw new Error('Scanner desconhecido');
}

if (process.argv[1]?.endsWith('security-gate.mjs')) {
  try {
    const [kind, file] = process.argv.slice(2);
    const count = evaluate(kind, JSON.parse(readFileSync(file, 'utf8')));
    console.log(`${kind}: ${count} achado(s) bloqueante(s).`);
    process.exitCode = count ? 1 : 0;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
