# Apresentação — Grupo 1

Tempo sugerido: 10 a 12 minutos. Divisão de fala sugerida, não registro de autoria individual.

## Eduardo — projeto e diagnóstico (2 min)

“Usamos o SmileTech, que já estamos fazendo na pós. Tínhamos aplicação, banco, Git e alguns testes, mas ainda dependíamos de comandos locais para entregar. Não havia uma esteira que confirmasse qualidade e segurança a cada mudança.”

Mostrar a stack e citar o risco de dados de pacientes e acesso entre clínicas. Explicar as três melhorias e o uso de staging temporário.

## Luiz — pipeline (3 min)

Mostrar o diagrama e `.github/workflows/devsecops.yml`. Explicar PR, jobs em paralelo, dependência do staging e check final. Destacar que falha em teste ou scanner bloqueia. Mostrar os relatórios locais; só apresentar a tela do GitHub como execução real se o workflow já tiver sido publicado e executado.

## Marcelo — segurança (3 min)

Explicar uma frase por controle: Gitleaks procura segredos; Semgrep analisa padrões de código; npm audit e Trivy verificam componentes; SBOM inventaria; ZAP observa a aplicação em execução. Mostrar o caso real do simulador bloqueado e o critério high/critical. Reconhecer que ZAP Baseline é passivo e não autenticado.

## Cássio — demonstração, métricas e próximos passos (3 min)

Antes da aula: rodar o script de demo com `-Build`, conferir o smoke e abrir localhost:8080. Não depender de baixar imagens ao vivo. Usar apenas dados fictícios.

Na fala: abrir `/api/health/ready` e executar `npm run demo:smoke`. Mostrar o relatório de validação. Explicar frequência, lead time, MTTD, MTTR e taxa de falha. Dizer que as metas ainda não são resultados medidos.

Opcional, se sobrar tempo: parar somente o serviço postgres de `compose.demo.yml`, mostrar readiness com 503 e liveness com 200, iniciar novamente e repetir o smoke. Usar os comandos abaixo, sem tocar no Compose de desenvolvimento.

```bash
docker compose --env-file .env.demo -f compose.demo.yml stop postgres
# Abrir /api/health/ready e /api/health/live
docker compose --env-file .env.demo -f compose.demo.yml start postgres
npm run demo:smoke
```

Se a demonstração falhar, usar as evidências locais já incluídas no PDF e explicar a limitação. Não apresentar staging temporário como produção AWS.

## Perguntas prováveis

- Por que não Kubernetes? O tamanho atual do projeto não exige a operação de um cluster.
- Por que não AWS? O objetivo da atividade é demonstrar o fluxo; o runner e o Compose já permitem isso. A evolução para AWS está descrita como proposta.
- Já está tudo seguro? Não. Há cobertura inicial, backlog de lint e necessidade de testar regras de negócio e fluxos autenticados.
- Já mediram melhora no lead time? Não há histórico suficiente; temos ponto de partida, registro inicial e metas.
- O que precisa ser feito no GitHub? Publicar o PR, executar Actions e exigir aprovação e o check gate na main.
