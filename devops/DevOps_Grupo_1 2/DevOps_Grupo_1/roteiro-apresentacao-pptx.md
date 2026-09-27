# Roteiro da apresentação · Grupo 1

Arquivo: `Apresentacao_SmileTech_DevSecOps_Grupo_1.pptx` (14 slides). Tempo alvo: 13 minutos, dentro da janela de 10 a 15. Cada slide tem nas notas o nome de quem fala e um lembrete curto.


| Parte                          | Quem    | Slides  | Tempo    |
| ------------------------------ | ------- | ------- | -------- |
| Projeto e diagnóstico          | Eduardo | 1 a 4   | 3 min    |
| Esteira do commit ao staging   | Luiz    | 5 a 7   | 3 min 30 |
| Controles de segurança e gates | Marcelo | 8 a 10  | 3 min 30 |
| Demo, métricas e fechamento    | Cássio  | 11 a 14 | 3 min    |


## Antes da aula

- Rodar `bash scripts/devops/demo.sh build` (ou `demo.ps1 -Build` no Windows) com antecedência. As imagens precisam estar baixadas; não contar com a rede da sala.
- Conferir `http://localhost:8080` e rodar `npm run demo:smoke` uma vez.
- Deixar abertos: o pptx, o arquivo `.github/workflows/devsecops.yml` e um terminal na raiz do repositório.
- Não mostrar o `.env.demo`. Usar só dados fictícios na tela.
- Se o workflow já tiver rodado no GitHub, tirar print da aba Actions e colocar no slide 7. Se não, falar que as evidências são de execução local.

## Eduardo · slides 1 a 4 (3 min)

**Slide 1, capa (15 s).** "Somos o Grupo 1. Aplicamos os três módulos no SmileTech, o projeto que já estamos fazendo na pós."

**Slide 2, o projeto (45 s).** "É um sistema de gestão de clínicas odontológicas: pacientes, agenda, check-in, fila e financeiro, e um app para o paciente. Backend em NestJS com Prisma e PostgreSQL, web em React e mobile em Ionic. O ponto que muda tudo: várias clínicas usam a mesma aplicação. Uma falha de acesso pode mostrar dados de paciente de outra clínica. Por isso segurança não ficou para o fim."

**Slide 3, diagnóstico (1 min).** "Fomos honestos no diagnóstico. Tínhamos Git, instruções de setup e alguns testes. O sistema já validava JWT e senha. Mas não havia pipeline, nem imagem da aplicação. A entrega era por comando local. Os testes existiam, só que nada obrigava a rodar. E encontramos CORS aberto e uma rota de simulação de login liberada em qualquer ambiente. Nenhum SAST, SCA, secrets scanning ou DAST."

Se sobrar fôlego: a instalação limpa revelou dois testes do BFF que quebravam por causa da data do computador.

**Slide 4, cultura (1 min).** "Antes da ferramenta, combinamos como a mudança entra. Branch curta, pull request para a main, revisão de outra pessoa e merge só com o check gate verde. Quem revisa olha permissão, migration e configuração, não só se a tela funciona. Fazemos rodízio: um conduz a entrega, um revisa, um acompanha alertas e um registra métricas. E uma revisão semanal de quinze minutos, sem procurar culpado."

Ponto importante para dizer: o YAML sozinho não impede push direto. Isso depende da proteção da branch no GitHub, que ainda vamos ativar.

Transição: "O Luiz mostra como isso virou esteira."

## Luiz · slides 5 a 7 (3 min 30)

**Slide 5, a esteira (1 min 30).** Este é o recurso visual do fluxo. Explicar da esquerda para a direita.

"Usamos GitHub Actions porque o código já está no GitHub e não precisamos manter servidor de CI. A esteira dispara em PR para a main, push na main, manualmente e toda segunda, para pegar vulnerabilidade nova mesmo sem commit. Qualidade e segurança rodam em paralelo. Qualidade instala pelo lockfile, gera o Prisma, roda testes e builds dos três workspaces. Segurança roda Gitleaks, Semgrep, npm audit e gera o SBOM. Só se os dois passarem, construímos as imagens uma vez e o Trivy verifica. Depois sobe um staging temporário: banco próprio, migrations, smoke, testes HTTP com banco real e o ZAP. O gate no fim só passa se os três jobs passarem."

**Slide 6, ambientes e promoção (1 min).** "São quatro ambientes, e cada um tem um critério para avançar. O staging é temporário, dentro do runner, e é destruído no fim. A main aprovada guarda as imagens do commit com checksum. Produção é proposta: ECR, ECS e RDS, com aprovação manual. A regra é promover a mesma imagem aprovada, pelo digest, e não reconstruir na hora de publicar."

Se perguntarem de rollback: volta para a imagem anterior se o schema for compatível. Migration destrutiva exige correção à frente ou backup ensaiado.

**Slide 7, evidência do workflow (1 min).** Mostrar o arquivo real, se der tempo, abrindo `devsecops.yml`.

"Aqui está o trecho que garante o comportamento. O staging depende de quality e security. O gate roda sempre, mesmo que algo falhe, e só sai verde se os três resultados forem success. A esteira tem só permissão de leitura do repositório e nenhuma credencial de cloud. As senhas do staging são geradas a cada execução e mascaradas no log."

Transição: "O Marcelo explica o que cada controle bloqueia."

## Marcelo · slides 8 a 10 (3 min 30)

**Slide 8, gates (1 min 30).** Uma frase por controle.

"Gitleaks procura segredo no histórico inteiro; qualquer achado não revisado bloqueia. Semgrep analisa padrões de código; regra ERROR bloqueia e WARNING só alerta. npm audit olha as dependências, incluindo as de desenvolvimento; high e critical bloqueiam. O SBOM em CycloneDX é o inventário, para saber o que temos quando sai um aviso novo. Trivy olha as imagens, e bloqueia high e critical mesmo sem correção disponível. O ZAP olha a aplicação rodando e bloqueia risco alto. E um detalhe que importa: ferramenta que quebra ou relatório que não aparece não conta como aprovado."

Reconhecer: o ZAP Baseline é passivo e sem login. Não é pentest.

**Slide 9, evidência de hoje (1 min).** "Rodamos de novo em 26/09, com as mesmas versões do workflow, no commit b8af419. Gitleaks: 79 commits, nenhum segredo. Semgrep: 186 arquivos, zero achados. npm audit: nenhum high ou critical; ficaram 3 moderate do Capacitor. E 134 testes passando: 127 no backend, 3 na web, 1 no mobile e 3 dos próprios gates."

Limite para falar: o Semgrep usa cinco regras locais. Vale para essas regras, não para toda vulnerabilidade possível.

**Slide 10, o que a esteira barrou (1 min).** "O gate não é enfeite. Na primeira execução, em 23/09, ele bloqueou de verdade. O npm audit achou 17 high e 1 critical; depois das atualizações, zero. O Trivy barrou as imagens; trocamos a base e tiramos npm e Yarn da imagem de execução. O ZAP não achou nada alto, mas deixou alertas médios, como CSP inline e SRI, que viraram backlog. O Gitleaks achou três falsos positivos; registramos a exceção pela impressão digital exata, sem excluir pasta."

Transição: "O Cássio mostra a aplicação e como vamos medir."

## Cássio · slides 11 a 14 (3 min)

**Slide 11, configuração e recuperação (1 min 15).** Se a demo estiver de pé, fazer ao vivo:

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8080/api/health/ready
npm run demo:smoke
```

"A aplicação agora recusa subir em produção com configuração fraca: JWT curto, CORS aberto ou simulador ligado. O smoke confere web, health checks, 401 sem token, simulador bloqueado, CORS e headers. Fizemos também um exercício: paramos o banco da demo. O readiness respondeu 503 e o liveness continuou 200. Subimos o banco e voltou a 200."

Dizer: foi exercício controlado, não incidente real e não é MTTR de produção. Se a demo falhar, usar o próprio slide como evidência e seguir.

Opcional, só se sobrar tempo e a demo estiver estável. Precisa da demo no ar: depois de `demo.sh stop` (que faz `down` e remove os containers), o `start postgres` falha com "has no container to start".

```bash
docker compose --env-file .env.demo -f compose.demo.yml stop postgres
# abrir /api/health/ready (503) e /api/health/live (200)
docker compose --env-file .env.demo -f compose.demo.yml start postgres
npm run demo:smoke
```

**Slide 12, métricas (1 min).** "Não temos histórico confiável de deploy ou incidente. Então o ponto de partida é 'não medido', e não zero. Vamos acompanhar quatro semanas. Frequência: releases distintos por semana, meta de dois em homologação. Lead time: mediana do primeiro commit ao deploy, meta de até um dia. MTTD até quinze minutos, MTTR até uma hora e taxa de falha até 15%. Com poucos deploys uma falha muda muito o percentual, então olhamos também o número absoluto. Os registros vão para o `metricas.csv`."

Deixar claro: metas não são resultados.

**Slide 13, pronto e falta (35 s).** "Está no repositório: o workflow com os gates, a demo em containers, os health checks e a configuração segura. Falta rodar no GitHub e exigir o gate na main, DAST autenticado e teste de isolamento entre clínicas, monitor externo e um deploy permanente de homologação. O ganho é prático: descobrir problema antes do merge e saber por que uma versão avança ou não."

**Slide 14, encerramento (10 s).** "Obrigado. Ficamos à disposição para perguntas."

## Perguntas prováveis

- **Por que não Kubernetes?** O tamanho do projeto não justifica operar um cluster. Compose resolve a demo; a proposta de produção é ECS/Fargate, que é gerenciado.
- **Por que não subiram na AWS?** O objetivo era demonstrar o fluxo sem custo. O runner e o Compose permitem isso. A AWS está descrita como proposta.
- **O workflow já rodou no GitHub?** Responder com o que for verdade no dia. Até 26/09, as evidências eram de execução local, com as mesmas versões das ferramentas.
- **Está tudo seguro?** Não. A cobertura de linhas do backend é 32,15%, o lint legado tem 65 erros como dívida visível e faltam testes de autorização entre clínicas.
- **Por que o lint legado não bloqueia?** Bloquear agora travaria toda mudança por dívida antiga. O código novo de operação e configuração já é bloqueante; o legado aparece no relatório.
- **E se vazar uma credencial real?** Revogar e trocar a chave. Apagar do código não resolve, porque ela continua no histórico.
- **Já mediram melhora no lead time?** Não. Temos o ponto de partida, o registro montado e as metas.

## Fontes dos números

- `evidencias.json` e `validacao.json` desta pasta: execução local de 23/09/2026 (npm audit antes e depois, Trivy, ZAP, SBOM, smoke, exercício de recuperação, Actionlint).
- Execução local de 26/09/2026 no commit b8af419: Gitleaks 8.30.1, Semgrep 1.177.0, npm audit, `npm run test:ci` e cobertura do Jest.
- Para regenerar os slides: `python devops/apresentacao/gerar_apresentacao.py` (requer `python-pptx`; o PDF usa LibreOffice).

