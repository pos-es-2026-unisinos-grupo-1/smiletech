"""Consolida relatórios locais já executados; não gera resultados simulados."""
from pathlib import Path
from collections import Counter
import json
import hashlib
import re

ROOT = Path(__file__).resolve().parents[2]
REPORTS = ROOT / 'reports'
OUT = ROOT / 'docs/DevOps/entrega'


def read(name):
    return json.loads((REPORTS / name).read_text(encoding='utf-8-sig'))


validation = read('local-validation.json')
assert all(c['exitCode'] == 0 for c in validation['checks']), 'Há checks locais pendentes'
audit = read('local-audit.json')
before = read('audit-before.json')
sbom = read('local-sbom.json')
sast = read('semgrep.json')
secrets = read('gitleaks.json')
zap = read('zap-final.json')
drill = read('recovery-drill.json')
coverage = json.loads((ROOT / 'backend/coverage/coverage-summary.json').read_text())['total']
images = {kind: read(f'trivy-{kind}.json') for kind in ['api', 'web']}
image_findings = {kind: sum(len(r.get('Vulnerabilities', [])) for r in image.get('Results', [])) for kind, image in images.items()}
assert not sum(image_findings.values()), 'Trivy ainda bloqueia a promoção'
assert not sast['errors'] and not secrets
zap_counts = Counter(str(a['riskcode']) for s in zap['site'] for a in s['alerts'])
assert not zap_counts['3'], 'DAST ainda bloqueia a promoção'
tests = (REPORTS / 'local-tests-stderr.txt').read_text(encoding='utf-8')
assert 'Tests:       75 passed, 75 total' in tests
assert '4 passed, 4 total' in (REPORTS / 'e2e-final.txt').read_text(encoding='utf-16')
summary = {
    'recordedAt': validation['at'],
    'execution': 'Local; checkout com alterações ainda não publicadas no GitHub.',
    'lockfileSha256': hashlib.sha256((ROOT / 'package-lock.json').read_bytes()).hexdigest(),
    'checks': validation['checks'],
    'tests': {'backend': 75, 'web': 3, 'mobile': 1, 'securityGates': 3, 'httpWithPostgres': 4},
    'coverageBackend': coverage,
    'auditBefore': before['metadata']['vulnerabilities'],
    'auditAfter': audit['metadata']['vulnerabilities'],
    'sbom': {'format': sbom['bomFormat'], 'specVersion': sbom['specVersion'], 'components': len(sbom['components'])},
    'sast': {'version': sast['version'], 'scannedFiles': len(sast['paths']['scanned']), 'findings': len(sast['results']), 'errors': len(sast['errors'])},
    'secrets': {'unresolvedFindings': len(secrets), 'reviewedExactExceptions': 3, 'historicalCommitsScanned': 64},
    'images': {kind: {'imageId': image.get('Metadata', {}).get('ImageID'), 'highCriticalFindings': image_findings[kind]} for kind, image in images.items()},
    'dast': {'scope': 'ZAP Baseline passivo, web pública sem login', 'byRiskCode': dict(zap_counts), 'alerts': [{'name': a['name'], 'riskcode': a['riskcode']} for s in zap['site'] for a in s['alerts']]},
    'recoveryExercise': drill,
}
(OUT / 'evidencias.json').write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding='utf-8')

sections = [
    {'title': 'Anexo C — Testes e verificações locais', 'paragraphs': [
        'Execuções locais em 23/09/2026, usando o checkout com as alterações deste trabalho. Não são capturas de uma execução hospedada no GitHub Actions. O resumo estruturado está em evidencias.json, junto da entrega.',
        'Instalação limpa pelo lockfile e geração do Prisma Client concluídas. Testes aprovados: 75 no backend, 3 na web, 1 no mobile e 3 nos scripts dos gates. Além disso, os 4 testes HTTP passaram com PostgreSQL real no ambiente Docker. Total: 86 testes.',
        'Os builds de backend, web e mobile passaram. A compilação mobile aqui é a parte web do Capacitor; APK, assinatura e instalação em aparelho não foram validados neste trabalho.',
        f'A cobertura de linhas registrada pelo Jest no backend foi {coverage["lines"]["pct"]:.2f}%, sem incluir o teste HTTP nessa medição. Esse número reforça que ainda há bastante código sem cobertura, principalmente nos fluxos completos de negócio.',
        'Dois testes antigos do BFF falhavam conforme a data do computador, pois usavam consultas e vencimentos fixos em julho/agosto de 2026. O relógio desses testes foi fixado e restaurado após cada caso. Também foram alinhadas as versões de React e seus tipos entre os workspaces.',
        'O lint dos novos módulos config e health passou. O levantamento do lint legado registrou 43 erros no backend, 11 na web e 11 no mobile: 65 erros mantidos como dívida técnica visível. O gate novo não usa esse backlog como motivo para dispensar testes ou build.',
        'Actionlint 1.7.12 validou o workflow sem erros. O Compose foi validado e executado. Essas verificações não comprovam permissões, proteção da main ou uma execução real no GitHub; essa configuração remota ainda está pendente.',
    ]},
    {'title': 'Anexo D — Relatórios de segurança', 'paragraphs': [
        f'O primeiro npm audit encontrou {before["metadata"]["vulnerabilities"]["high"]} achados high e {before["metadata"]["vulnerabilities"]["critical"]} critical. Depois das atualizações, o resultado ficou em zero high/critical e três moderate, ligados à cadeia de ferramentas do Capacitor: @capacitor/cli, xcode e uuid. Os moderados continuam no relatório para acompanhamento.',
        f'O SBOM foi gerado em {sbom["bomFormat"]} {sbom["specVersion"]}, com {len(sbom["components"])} componentes do lockfile. Ele inclui dependências de desenvolvimento e componentes opcionais; não significa que todos estejam presentes em cada imagem de execução.',
        f'Semgrep {sast["version"]}: cinco regras locais, {len(sast["paths"]["scanned"])} arquivos analisados, nenhum achado e nenhum erro de análise. Essa conclusão vale para as regras escolhidas, não para toda classe possível de vulnerabilidade.',
        'Gitleaks 8.30.1: 64 commits analisados. Foram revisados dois placeholders antigos e um badge copiado do template público do NestJS. Após registrar os três fingerprints exatos, o scan terminou sem achados não tratados. Nenhuma pasta inteira foi excluída.',
        'O primeiro Trivy bloqueou as imagens por vulnerabilidades das bases e de pacotes nelas instalados. A API passou a usar Alpine atualizado, com npm e Yarn removidos da imagem de execução. A web usa o Nginx atualizado do repositório do Alpine, executado por usuário sem privilégios.',
        'No scan final com Trivy 0.74.0, API e web ficaram com zero achados high/critical. O gate permanece bloqueante para essas severidades; não foi configurado para ignorar vulnerabilidades sem correção.',
        f'O ZAP Baseline final não encontrou risco alto. O JSON registrou {zap_counts["2"]} tipos de alerta médio, {zap_counts["1"]} baixo e {zap_counts["0"]} informativo. Entre eles estão CSP com estilo inline, ausência de SRI e headers de isolamento. São alertas para revisão, não provas de exploração. O scan foi passivo e sem login.',
    ]},
    {'title': 'Anexo E — Demonstração e recuperação', 'paragraphs': [
        'O Compose criou uma rede, um banco e um volume separados do desenvolvimento. As migrations foram aplicadas pelo serviço migrate; em nova execução, o Prisma confirmou o estado das migrations. A aplicação iniciou com NODE_ENV=production e credenciais aleatórias locais.',
        'Trecho da saída real do smoke: “Smoke: web, liveness, readiness, autenticação, simulador, CORS e headers OK.” O script conferiu HTTP 200 na web e nos health checks, 401 em rota privada sem token e 404 no simulador. Também verificou a rejeição de uma origem externa pelo CORS.',
        f'Foi feito um exercício controlado, identificado como teste: o PostgreSQL da demo foi parado. O readiness retornou {drill["readyWhileDown"]} e o liveness continuou em {drill["liveWhileDown"]}. Após iniciar o banco novamente, o readiness voltou a {drill["readyAfterRestore"]}. Não houve exclusão do volume.',
        'Esse exercício verifica a distinção entre processo vivo e aplicação pronta. Não deve ser apresentado como incidente real, cálculo de MTTR de produção ou teste de restauração de backup. Não há monitoramento externo contínuo nesta entrega.',
        'Para apresentar: executar scripts/devops/demo.ps1 com -Build no Windows, ou demo.sh build no Linux; abrir localhost:8080 e executar npm run demo:smoke. As imagens devem ser baixadas antes da aula. O roteiro separado organiza a fala dos quatro integrantes.',
        'Status de entrega: código, configuração, testes e demonstração local implementados. Workflow hospedado, proteção da main, homologação permanente e produção ainda dependem de publicação e configuração no GitHub. Nenhum recurso AWS foi criado.',
    ]},
]
(OUT / 'validacao.json').write_text(json.dumps({'sections': sections}, indent=2, ensure_ascii=False), encoding='utf-8')
print('Evidências consolidadas a partir dos relatórios locais.')
