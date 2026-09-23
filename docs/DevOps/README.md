# DevOps e DevSecOps no SmileTech

O trabalho da disciplina está em `entrega/`. Os PDFs de aula desta pasta foram mantidos como recebidos.

Foram adicionadas três melhorias: pipeline com gates de segurança, ambiente de demonstração em containers e verificações de operação/configuração segura. Não há infraestrutura AWS provisionada nem deploy de produção.

## Rodar a demonstração

Pré-requisitos: Docker com Linux containers, Compose v2 e Node.js 22.12 ou superior. A primeira execução baixa imagens e demora mais.

```powershell
# Windows, na raiz do repositório
powershell -ExecutionPolicy Bypass -File scripts/devops/demo.ps1 -Build
```

```bash
# Linux/macOS, na raiz do repositório
bash scripts/devops/demo.sh build
```

Abrir `http://localhost:8080`. Os scripts geram `.env.demo` com credenciais aleatórias, ignorado pelo Git. Não mostrar o conteúdo desse arquivo na apresentação. O Compose usa banco e volume próprios; não usa o banco de desenvolvimento. Não executa seed destrutivo. É possível cadastrar uma clínica pela tela de cadastro e usar somente dados fictícios. O Mailpit captura e-mails dentro da rede Docker, sem envio externo. Para inspecioná-los durante uma demonstração, acessar o serviço pela rede do Compose ou adicionar um port mapping local temporário; não publicar SMTP na internet.

```powershell
# Desliga a demonstração, preservando o banco
powershell -ExecutionPolicy Bypass -File scripts/devops/demo.ps1 -Stop
```

No Linux, `bash scripts/devops/demo.sh stop`. Não remover o volume para fazer rollback. Para repetir com banco vazio, criar outro projeto Compose e outro volume, sem apagar dados existentes.

## Pipeline

Arquivo: `.github/workflows/devsecops.yml`. Dispara em PR para `main`, push na `main`, execução manual e semanalmente. Usa apenas `contents: read`, não recebe credenciais de cloud e não publica imagens em registry.

1. `quality`: instalação pelo lockfile, geração do Prisma Client, testes de backend/web/mobile, testes dos gates e builds dos três workspaces. Lint do código novo bloqueia; lint legado gera relatório informativo.
2. `security`: Gitleaks no histórico completo, Semgrep com regras locais, SBOM CycloneDX e `npm audit` incluindo ferramentas de desenvolvimento.
3. `staging`: build das imagens, Trivy, banco isolado, migrations, deploy temporário, smoke, testes HTTP com PostgreSQL e ZAP Baseline. Somente um push aprovado da `main` salva as imagens em um arquivo com checksum para futura promoção. O ambiente é destruído ao terminar o job.
4. `gate`: falha se qualquer job obrigatório falhar, for cancelado ou for pulado. Este é o check a exigir na proteção da branch.

Os relatórios ficam como artifacts por 14 dias. O SBOM descreve o lockfile do monorepo; os relatórios do Trivy descrevem as imagens. O mobile passa por testes e build web, sem assinatura de APK nem publicação em loja.

## Política dos gates

| Controle | Bloqueia | Apenas alerta |
| --- | --- | --- |
| Gitleaks | Qualquer achado não revisado | Nenhum |
| Semgrep | Regras locais `ERROR`; erro de análise | `WARNING` |
| npm audit | High/critical, inclusive devDependencies; erro de consulta | Low/moderate |
| Trivy | High/critical nas imagens, mesmo sem correção disponível | Demais severidades fora do gate |
| ZAP | Risco alto (`riskcode >= 3`); erro do scanner/relatório ausente | Médio/baixo/informativo |
| Qualidade | Testes, build, lint de config/health, smoke | Lint legado |

O ZAP Baseline faz descoberta e análise passiva, sem login. Não é pentest e não cobre as regras de isolamento entre clínicas. O Semgrep inicial tem cinco regras locais; não equivale a uma auditoria completa. Ampliar as regras e acrescentar DAST autenticado são próximos passos. CORS restringe navegadores, não substitui autenticação.

As três exceções do `.gitleaksignore` correspondem a dois placeholders do template antigo e a um badge do starter público NestJS. São fingerprints exatos, não exclusões de pastas. Novos achados exigem revisão; credencial real exposta precisa ser revogada e substituída, mesmo que seja removida do Git.

## Ativar no GitHub

Os arquivos estão preparados localmente. A execução hospedada e a proteção da branch dependem de publicá-los no repositório.

- Abrir PR com as mudanças e habilitar Actions, se necessário.
- Configurar ruleset da `main`: PR obrigatório, uma aprovação de outra pessoa, conversas resolvidas, branch atualizada e check `gate` obrigatório. Sem push direto nem bypass cotidiano.
- Guardar o primeiro resultado real e baixar os artifacts. Não usar evidência local como captura do GitHub.
- Em repositório privado, conferir o limite de minutos e armazenamento do plano. As ferramentas escolhidas rodam por CLI e não exigem plano pago de code scanning.
- Revisar PRs do Dependabot, inclusive atualizações de imagens/actions. Não fazer auto-merge de atualização sem os gates.

## Operação, release e rollback

`/api/health/live` verifica o processo; `/api/health/ready` verifica acesso ao PostgreSQL e retorna 503 quando ele não responde. Não devolvem credenciais, nomes de pacientes ou detalhes de erro. A aplicação usa Helmet, allowlist de CORS e valida a configuração quando `NODE_ENV=production`. O simulador exige simultaneamente `NODE_ENV=development` e `ENABLE_AUTH_SIMULATOR=true`.

Para uma futura produção: manter as imagens da main aprovadas em registry por digest, executar backup testado antes de migrations, exigir aprovação no environment `production` e promover os mesmos digests. Se o smoke falhar, voltar às imagens anteriores apenas quando o schema for compatível. Migration destrutiva não se resolve revertendo container: usar correção à frente ou restauração ensaiada do backup, com janela acordada. A demonstração não implementa rollback automático nem alta disponibilidade.

Uma opção futura na AWS é ECS/Fargate + ECR + RDS, com HTTPS no load balancer, banco privado, Secrets Manager e GitHub OIDC. Isso é proposta, não infraestrutura implantada. Não há necessidade de pagar por cloud para apresentar o exercício.

## Métricas e rotina do grupo

O artifact `deployment.json` registra SHA, evento, horário e resultado do staging. O intervalo do último commit ao staging é um indicador inicial, não o lead time de todos os commits e não uma métrica de produção. Não contar PRs, reexecuções e jobs temporários como deploys de produção.

Preencher `metricas.csv` com eventos reais. Para produção futura: frequência = releases distintos na semana; lead time = mediana dos tempos entre primeiro commit de cada mudança e deploy bem-sucedido; taxa de falha = releases que causaram incidente / releases no período; MTTD = média entre início e detecção; MTTR = média entre detecção e restauração. Sem eventos, registrar “não medido”, nunca zero. Separar exercício de incidente real e registrar o tamanho da amostra.

Metas iniciais para quatro semanas de uso: dois deploys de homologação por semana, lead time mediano até um dia, MTTD até 15 minutos durante acompanhamento, MTTR até uma hora e taxa de falha até 15% (avaliada também pela contagem, devido à amostra pequena). Não há monitor externo contínuo implantado.

Proposta de rodízio: uma pessoa conduz a entrega, outra revisa, uma acompanha os alertas e outra registra métricas. Revisão semanal de 15 minutos; falhas viram ajustes e testes, sem procurar culpados.

## Validação local

```bash
npm ci
npm run prisma:generate
npm run test:ci
npm run build:all
npm run lint:devops
node scripts/devops/smoke.mjs
```

A geração do Prisma requer `DATABASE_URL` definida, mesmo sem conexão durante o build. Para instalar sem baixar o Cypress, definir `CYPRESS_INSTALL_BINARY=0`. O teste Cypress de navegador continua fora do gate inicial. O relatório de validação em `entrega/` informa o que foi executado e os bloqueios encontrados.

O lockfile foi atualizado para corrigir vulnerabilidades e instalar o monorepo de forma limpa. Vite/Vitest e Cypress do mobile foram atualizados, e React e seus tipos foram alinhados entre web e mobile para evitar tipos duplicados. O override de `deepmerge-ts` 8 corrige a dependência transitiva do Prisma; geração do client e migrations são verificadas com essa versão. Os bindings opcionais do resolver do Jest estão declarados para Windows x64 e Linux x64, evitando a ausência desses pacotes na instalação limpa.

`python scripts/devops/validate-local.py` executa as verificações e salva logs e códigos de saída em `reports/`. Para o exercício controlado de indisponibilidade, com a demo já saudável, executar `node scripts/devops/recovery-drill.mjs`: ele para somente o PostgreSQL da demo e o inicia novamente em um bloco de recuperação. Isso é exercício local, não medida de MTTR de produção.

## Editar a entrega

O texto está em `entrega/estudo-de-caso.md`; os parágrafos com evidências ficam em `entrega/validacao.json`. `python docs/DevOps/gerar_entrega.py` regenera o PDF e os slides, verificando número de páginas e fonte de 12 pontos no estudo de caso. Requer Python com `reportlab` e `PyMuPDF`. Usa Arial da pasta de fontes do Windows; em outro sistema, apontar `SMILETECH_FONT_DIR` para uma pasta com `arial.ttf` e `arialbd.ttf`. As prévias para revisão ficam em `reports/pdf-preview/`.
