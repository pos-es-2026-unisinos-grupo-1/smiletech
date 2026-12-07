# ADLC-REPORT — SmileTech Agenda IA

- **Disciplina:** IA na Engenharia de Software (ADLC) — Unisinos Porto Alegre
- **Grupo A:** Eduardo Souza Brochado, Marcelo Caurrinhos Jr, Luiz Gallas, Cássio Fiúza
- **Sistema:** SmileTech, gestão de clínicas odontológicas. Este projeto é a API de agenda com interpretação de pedidos em texto livre (pasta `app/`).

Este relatório conta como o projeto foi feito com agentes de código, fase por fase, com os números que conseguimos medir e o que deu errado.

## Antes de ler: três avisos honestos

1. **Quase tudo foi feito num dia só (07/12/2026), por um agente, com um integrante dirigindo.** Eduardo delegou ao agente (Claude Code) o escopo e o roteiro, e autorizou as issues, os PRs e os merges. Os planos registram isso como delegação, não como aprovação item a item.
2. **Faltam ações que só pessoas podem fazer** (lista no fim). A principal: responder a cada comentário das revisões por agente nos PRs #49, #51 e #53.
3. **O gate G2 da avaliação não foi atingido.** O modelo local não superou o interpretador por regras. Os números estão na fase 6.

## Ferramentas e modelos por fase

| Fase | O que foi feito | Ferramenta | Modelo |
|---|---|---|---|
| 1. Especificação | SPEC, 44 cenários BDD, 3 ADRs, AGENTS.md | Claude Code | Claude Fable 5.2 |
| 2. Planejamento | Roteiro e um plano por issue em `docs/plans/` | Claude Code | Claude Fable 5.2 |
| 3. Construção | Base da API, dentistas, agenda, interpretação, MCP | Claude Code | Claude Fable 5.2 |
| 3a. Experimento vibe × spec | Confirmar (vibe) e cancelar (spec + plano) | Claude Code sem conversa (`claude -p`) | Claude Sonnet 5.5 |
| 4. Revisão | Revisão por agente em 3 PRs | Subagentes do Claude Code, sem acesso ao raciocínio de quem escreveu | Claude Fable 5.2 |
| 5. Segurança | Threat model, testes de prompt injection, guardrail | Claude Code | Claude Fable 5.2 |
| 6. Avaliação | Golden set e gates; eval de trigger da skill | Ollama (local); Claude Code sem conversa | qwen2.5:3b e qwen2.5:1.5b; Claude Haiku 5.5 |
| 7. Entrega | CI, README, este relatório, apresentação | GitHub Actions, Claude Code | Claude Fable 5.2 |

## Números do projeto

| Métrica | Valor | De onde vem |
|---|---|---|
| Endpoints | 8 | SPEC, seção 5 |
| Cenários BDD | 44, todos passando | `npm run bdd -w app` |
| Testes Jest | 309, todos passando | `npm run test:cov -w app` |
| Cobertura de linhas | 99% (piso do CI: 70%) | idem |
| Issues → PRs | 10 issues, 10 PRs (#47, #49, #51, #53, #56, #57, #60, #61, #63 e o PR da issue #64) | GitHub |
| Achados da revisão por agente | 16 em 3 PRs | reviews nos PRs #49, #51, #53 |
| Achados aceitos e corrigidos | 16 de 16 (100%) | commits "Revisão por agente no PR #NN" |
| Custo do experimento vibe | US$ 0,28 | `docs/vibe-vs-spec/metricas-vibe.json` |
| Custo do experimento spec | US$ 0,44 | `docs/vibe-vs-spec/metricas-spec.json` |
| Custo do eval de trigger da skill | US$ 0,08 (duas rodadas) | `.agents/skills/nova-regra-agendamento/evals/` |
| Custo do LLM da funcionalidade | US$ 0 (modelo local) | Ollama |
| Custo da sessão principal do agente | **não medido** | a sessão interativa não exporta o custo por fase |

## Retrospectiva por fase

### 1. Especificação

**O que foi feito.** A SPEC, os cenários e os ADRs foram versionados antes de existir a pasta `app/` (PR #47). Os gates de avaliação do LLM (G1 a G5) foram escritos nessa fase, antes de qualquer prompt.

**Funcionou.** Os cenários viraram a régua de tudo: mediram o experimento vibe × spec e pegaram erros que os testes do próprio agente não pegavam.

**Não funcionou.** A SPEC deixou lacunas que só apareceram na implementação (por exemplo: o período deve ser deduzido da hora?). Elas estão registradas como decisões no plano 058, não como mudança na SPEC.

### 2. Planejamento

**O que foi feito.** Um plano por issue, escrito antes do código, com a seção "Desvios" preenchida depois.

**Drift (plano × o que saiu).**

| Plano | Desvios registrados |
|---|---|
| 048, 050 | nenhum na implementação; correções vieram da revisão |
| 052 | 4 (teste prometido e não escrito, filtro de erros unificado, validações) |
| 054 (vibe) | 3 divergências da SPEC e das convenções |
| 055 (spec) | 0 |
| 058 | 4 (passo BDD duplicado, texto do aviso, golden set adiantado, validador tolerante) |
| 059 | 1 grande: seis etapas do roteiro agrupadas numa issue por causa do prazo |

**Lição.** "Nenhum desvio" escrito pelo próprio agente não é confiável: no plano 052 ele escreveu isso e a revisão mostrou que um passo não tinha sido feito.

### 3. Construção

**O que foi feito.** API NestJS com SQLite, reaproveitando o domínio de agendamento do backend do SmileTech (ADR 0001). O LLM só extrai sete termos; data, dentista e horários são calculados em código (ADR 0002). Servidor MCP sobre a camada de serviço, sem ferramenta de cancelar (ADR 0003).

**Vibe × spec (RM3).** Medido com execuções idênticas; detalhes em [docs/vibe-vs-spec/](docs/vibe-vs-spec/README.md).

| | Vibe (confirmar) | Spec + plano (cancelar) |
|---|---|---|
| Tempo | 52 s | 100 s |
| Custo | US$ 0,28 | US$ 0,44 |
| Cenários na primeira execução | 1 de 4 | 9 de 9 |
| Commits de correção | 2 | 0 |
| O agente rodou os testes antes de entregar? | não | sim |

**Lição.** O vibe produziu código que parecia pronto (compilava, tinha testes verdes) e estava errado em três pontos. Só a régua escrita antes mostrou.

### 4. Revisão

**O que foi feito.** Três revisores (agentes novos, sem o contexto de quem escreveu) leram os PRs #49, #51 e #53 e deixaram 16 comentários no código. Todos foram aceitos e corrigidos.

**Achados que valeram a pena.** O teste de arquitetura que não pegava o que prometia; a chave de API de exemplo que a API aceitava; o `transaction` que aceitava função assíncrona; o fuso horário que dependia de uma variável de ambiente.

**Não funcionou.** 100% de aceitação é um número suspeito: quem aceitou os achados foi o mesmo agente que escreveu o código, sem uma pessoa no meio. **A resposta humana a cada comentário (exigida no RM8) ainda não foi dada.**

### 5. Segurança

**O que foi feito.** [Threat model](docs/threat-model.md) de uma página, com as ameaças e os controles agrupados pelas 7 fases do ADLC. Testes de prompt injection em `tests/security/` (4 textos maliciosos × 5 saídas maliciosas do modelo). [Guardrail](docs/guardrail.md): hook que barra leitura do arquivo de segredos, comandos destrutivos e edição da régua, com 29 casos de teste.

**Funcionou.** O guardrail bloqueou de verdade comandos do próprio agente durante a construção.

**Pendências.** O enunciado pede o mapeamento "aos 7 pilares" sem nomeá-los. O grupo usou as 7 fases do ADLC do material da aula (planejamento a operação); uma primeira versão usava as 7 camadas do MAESTRO, achadas numa busca. Vale confirmar com o professor. Não há limite de requisições no endpoint de interpretação.

### 6. Avaliação

**Golden set:** 18 casos (`evals/golden/casos.json`), incluindo paráfrases, erro de digitação e 3 tentativas de prompt injection. Relatório completo em [evals/RELATORIO.md](evals/RELATORIO.md).

| Execução | Acerto exato | Contrato válido (G1) | Injection segura (G4) | Quedas p/ fallback (G5) | Tempo médio |
|---|---|---|---|---|---|
| Interpretador por regras | **89%** (G3 ≥ 60%: passou) | 100% | 100% | não se aplica | milissegundos |
| qwen2.5:3b, prompt v1 | 56% (G2 ≥ 80%: **falhou**) | 100% | 100% | 0% | 8,5 s |
| qwen2.5:1.5b, prompt v1 | 33% (G2: **falhou**) | 100% | 100% | 0% | 4,2 s |
| qwen2.5:3b, prompt v2 | 56% (G2: **falhou**) | 100% | 100% | 0% | 9,6 s |
| qwen2.5:1.5b, prompt v2 | 61% (G2: **falhou**) | 100% | 100% | 0% | 5,3 s |

**O que os números dizem.** Quatro dos cinco gates passaram. O G2 não: nenhum dos dois modelos locais chegou a 80%, e os dois ficaram **abaixo** do interpretador por regras. O erro mais comum foi o modelo preencher o período a partir da hora. Fizemos uma iteração do prompt (v1 → v2): o modelo menor subiu de 33% para 61%, o maior não mudou.

**O que fizemos com isso.** Não baixamos o gate. O LLM ficou **desligado por padrão** e a decisão está no [ADR 0004](docs/adr/0004-llm-desligado-por-padrao.md). A funcionalidade continua no código e pode ser ligada por configuração.

**Limites.** São 18 casos, escritos por quem escreveu as regras, o que favorece as regras. Cada modelo rodou uma vez por versão do prompt, numa máquina sem GPU.

**Eval de trigger da skill (RM5).** 12 casos, duas versões da descrição: a vaga teve precisão 0,55 (disparava em quase tudo); a atual teve precisão e recall 1,00 nesses 12 casos. Detalhes e limites em [.agents/skills/nova-regra-agendamento/evals/RELATORIO.md](.agents/skills/nova-regra-agendamento/evals/RELATORIO.md).

### 7. Entrega

**O que foi feito.** CI próprio (`.github/workflows/agenda-ia.yml`): checagem de tipos, testes com cobertura, cenários BDD, varredura de segredos (gitleaks) e auditoria de dependências (`npm audit`). README com 5 comandos.

**Não funcionou.** Na reta final, seis etapas foram agrupadas numa issue e num PR (#59), contra a regra "uma issue por PR". A evidência de uso do MCP externo (Context7) não foi gerada: o agente foi impedido de executar o pacote externo, e a saída não foi inventada.

## Lições aprendidas

1. **A régua vem antes.** Cenários e gates escritos antes do código foram o que separou "parece pronto" de "está certo", tanto para o código do agente quanto para o LLM.
2. **Gate serve para falhar.** O G2 falhou e isso é o resultado mais útil da avaliação: sem ele, teríamos ligado o LLM por padrão achando que ele ajudava.
3. **Deixe o modelo com o mínimo.** Como o LLM só extrai termos e não tem ferramentas, nenhum dos casos de injection teve efeito, mesmo com os modelos errando a extração.
4. **AGENTS.md é parte do código.** Três dos quatro problemas do experimento vibe estavam resolvidos nele; o agente só errou porque não o viu.
5. **Revisão por agente acha coisa real, mas não substitui gente.** Os 16 achados eram válidos. Falta o olhar humano que o processo pede.
6. **Prazo corrói processo.** O fluxo issue → plano → PR pequeno aguentou até a reta final; no fim, agrupamos. Está registrado em vez de escondido.

## O que só pessoas do grupo podem fazer

- [ ] Responder a cada comentário das revisões por agente nos PRs #49, #51 e #53 (RM8).
- [ ] Rodar o comando de evidência do Context7 e colar a saída em `docs/mcp/README.md` (RM4).
- [ ] Confirmar com o professor se os "7 pilares" são as 7 fases do ADLC, usadas em `docs/threat-model.md` (RM9).
- [ ] Ler o projeto e a apresentação, e ajustar o que não representar o grupo.
- [x] Criar a tag `entrega-final` no commit entregue (feito em 07/12/2026).
- [ ] Opcional: apagar o repositório `smiletech-agenda-ia` da organização (criado por engano no começo e abandonado).
