"""Executa os checks locais e registra resultados reais, sem ler arquivos .env."""
from pathlib import Path
import datetime
import json
import os
import subprocess
import time

root = Path(__file__).resolve().parents[2]
reports = root / 'reports'
reports.mkdir(exist_ok=True)
env = os.environ.copy()
env.update(DATABASE_URL='postgresql://localhost/ci_build', CYPRESS_INSTALL_BINARY='0')
npm = 'npm.cmd' if os.name == 'nt' else 'npm'
steps = [
    ('prisma-generate', [npm, 'run', 'prisma:generate']),
    ('tests', [npm, 'run', 'test:ci']),
    ('build', [npm, 'run', 'build:all']),
    ('lint-new', [npm, 'run', 'lint:devops']),
    ('audit', [npm, 'audit', '--audit-level=high', '--json']),
    ('sbom', [npm, 'sbom', '--package-lock-only', '--sbom-format', 'cyclonedx']),
]
results = []
for name, command in steps:
    start = time.monotonic()
    suffix = 'json' if name in ['audit', 'sbom'] else 'txt'
    result = subprocess.run(command, cwd=root, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    (reports / f'local-{name}.{suffix}').write_bytes(result.stdout)
    (reports / f'local-{name}-stderr.txt').write_bytes(result.stderr)
    row = {'check': name, 'exitCode': result.returncode, 'seconds': round(time.monotonic()-start, 2)}
    results.append(row)
    print(json.dumps(row), flush=True)
summary = {'at': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'scope': 'checkout local com alterações não publicadas', 'checks': results}
(reports / 'local-validation.json').write_text(json.dumps(summary, indent=2), encoding='utf-8')
raise SystemExit(1 if any(r['exitCode'] for r in results) else 0)
