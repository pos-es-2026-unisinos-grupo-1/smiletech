# AGENTS.md — instruções para agentes de código

Este arquivo é a fonte única de instruções para qualquer agente (Claude Code, Codex, Cursor, Copilot, Antigravity). `CLAUDE.md` só aponta para cá.

## Onde isto vale

Estas instruções valem para o projeto **SmileTech Agenda IA** (disciplina IA na Engenharia de Software), que ocupa estas pastas na raiz: `app/`, `tests/`, `features/`, `mcp_server/`, `evals/`, `.agents/`, `docs/adr/`, `docs/plans/`, `docs/vibe-vs-spec/`.

O restante do repositório (`backend/`, `frontend/`, `mobile/`, `infra/`, `ADR/`) é o sistema SmileTech. **Não altere essas pastas** em tarefas do Agenda IA.

## O projeto

API de agenda do SmileTech (clínicas odontológicas) com interpretação de pedidos em texto livre por LLM. O escopo está em [SPEC.md](SPEC.md); os critérios de aceitação, em [features/](features/); as decisões, em [docs/adr/](docs/adr/).

## Fluxo de trabalho (ADLC)

1. Toda mudança começa numa **issue** do GitHub.
2. Antes de codar, escreva o **plano** em `docs/plans/NNN-titulo.md` (NNN = número da issue) e espere a aprovação humana.
3. Trabalhe num **branch** `tipo/NNN-titulo` e abra um **PR pequeno** (uma issue por PR).
4. Mudança de comportamento começa pelo **cenário** em `features/`, depois teste, depois código.
5. Se a implementação divergir do plano, registre na seção "Desvios" do próprio plano.

## Regras

Cada regra diz como é verificada. Regra sem verificação automática é verificada na revisão do PR.

| # | Regra | Verificação |
|---|---|---|
| R1 | Commits feitos com agente levam o trailer `Co-Authored-By` do agente. | Revisão do PR |
| R2 | Não alterar `SPEC.md` nem `features/` para fazer um teste passar; se a spec estiver errada, pare e pergunte. | Revisão do PR |
| R3 | Nenhum segredo, chave ou dado pessoal real no repositório. Dados são sintéticos. | Varredura de segredos no CI |
| R4 | Mensagens de erro e textos voltados ao usuário em português; identificadores de código em inglês. | Revisão do PR |
| R5 | Commits no formato Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`). | Revisão do PR |
| R6 | Tarefas do Agenda IA não alteram `backend/`, `frontend/` nem `mobile/`. | Revisão do PR |
| R7 | As três primeiras convenções de código (camadas, domínio puro, acesso ao SQLite) não podem ser quebradas. | `tests/unit/architecture.spec.ts` |
| R8 | Ao implementar uma funcionalidade, acrescente o arquivo `.feature` dela em `app/cucumber.js`; todos os cenários listados precisam passar. | Passo "Cenários BDD" do CI |

## O que o agente não deve fazer

- Fazer push direto em `main`, forçar push ou reescrever histórico publicado.
- Instalar dependência nova sem justificar no plano.
- Marcar tarefa como concluída sem rodar os testes.

## Comandos

Rode sempre a partir da raiz do repositório. O projeto é o workspace npm `app`.

| Para | Comando |
|---|---|
| Instalar | `npm ci -w app` |
| Checar tipos | `npm run typecheck -w app` |
| Testes | `npm test -w app` |
| Testes com cobertura (piso de 70%) | `npm run test:cov -w app` |
| Cenários BDD | `npm run bdd -w app` |
| Criar `app/.env` com chave aleatória | `npm run setup -w app` |
| Subir a API (porta 3100) | `npm start -w app` |
| Subir o servidor MCP (stdio) | `npm run mcp -w app` |
| Ver o guardrail bloqueando | `node .claude/hooks/demo.mjs` |
| Avaliar a interpretação no golden set | `npm run eval -w app` (só regras) ou `npm run eval -w app -- qwen2.5:3b` (com o Ollama) |

Antes de dizer que terminou: checagem de tipos, testes com cobertura e cenários BDD precisam passar.

## Mapa do código

| Pasta | O que tem |
|---|---|
| `app/src/config/` | leitura do ambiente, pipes e OpenAPI |
| `app/src/common/` | guard da chave de API e utilitários |
| `app/src/database/` | `DatabaseService`, esquema e carga inicial |
| `app/src/dentists/` | dentistas e grades: repository → service → controller |
| `app/src/appointments/` | consultas e disponibilidade |
| `app/src/appointments/domain/` | regras de agendamento puras (copiadas do `backend/`, ver ADR 0001) |
| `tests/unit/`, `tests/e2e/` | testes Jest; `tests/support/test-app.ts` sobe a API com banco em memória e relógio fixo |
| `features/*.feature` | cenários de aceitação; passos em `features/steps/`, estado do cenário em `features/support/world.ts` |
| `app/src/interpretation/` | pedido em texto livre: cliente de LLM, validador da saída, interpretador por regras, cálculo de data e dentista |
| `mcp_server/` | servidor MCP: ferramentas sobre a camada de serviço, sem cancelar nem confirmar (ADR 0003) |
| `.claude/hooks/guard.mjs` | guardrail: barra segredos, comandos destrutivos e edição da régua |
| `.agents/skills/` | skills do projeto (ex.: `nova-regra-agendamento`) |
| `evals/` | golden set (`golden/casos.json`), executor e relatório da avaliação |
| `app/cucumber.js` | lista dos arquivos `.feature` já implementados |

## Convenções de código

- Camadas: controller → service → domínio e repository. Controller não importa repository nem banco.
- `app/src/appointments/domain/` só importa o próprio domínio: nada de NestJS, banco ou `common/`.
- Só `app/src/database/database.service.ts` importa `node:sqlite`. O resto usa o `DatabaseService`.
- Regra de horário que falha lança uma subclasse de `SchedulingError`; o `AllExceptionsFilter` traduz para HTTP (409 para conflito, 422 para as demais). Não lance `HttpException` de dentro do domínio.
- Serviço valida a própria entrada (ex.: formato de `startsAt`): ele também é chamado sem DTO, pelo servidor MCP.
- Ler para decidir e gravar em seguida (ex.: checar conflito e inserir) vai dentro de `DatabaseService.transaction`.
- Mensagens de validação em português, começando pelo nome do campo (`startsAt: ...`).
- Id na rota sempre com `IdPipe` (`@Param('id', IdPipe)`), que valida o texto original; o `ValidationPipe` global não toca em parâmetros de rota.
- Todo ponto de entrada (API, servidor MCP, script) chama `applyClinicTimezone()` antes de mexer com datas.
- Hora atual só pelo provedor `CLOCK`; não use `new Date()` nem `Date.now()` em regra de negócio.
- Datas trafegam como texto em hora local (`YYYY-MM-DD`, `YYYY-MM-DDTHH:mm`); converta com `common/local-date-time.ts`.
- Regra de agendamento nova é uma classe em `domain/rules/` registrada no `AppointmentScheduler`, com teste em `tests/unit/domain/`.
- SQL sempre com parâmetros (`?`), nunca com valores concatenados.
- Toda rota exige chave de API. Rota pública precisa de `@Public()` e de justificativa no PR.
- Tipos usados só como tipo em construtores com decorators entram com `import type` (o projeto usa `isolatedModules`).
- Testes não abrem porta e usam banco `:memory:` por `createTestApp()`. Única exceção: o teste de reabertura do banco em `tests/unit/database.service.spec.ts`, que grava num diretório temporário e o apaga no fim.
- `DatabaseService.transaction` só aceita função síncrona.
- O LLM só extrai termos; data, dentista e horários são calculados em código (ADR 0002). A saída do modelo passa por `parseExtraction` antes de qualquer uso.
- Nenhum texto gerado pelo modelo vai para a resposta da API nem para o log; o texto do pedido também não vai para o log.
- Teste nenhum chama modelo de verdade: use `StubLlmClient` (`tests/support/stub-llm.ts`) ou o LLM desligado.
- Ferramenta do servidor MCP chama serviço, nunca repositório nem banco, e devolve erro como `isError` com mensagem em português.
- Para criar uma regra de agendamento, siga a skill `.agents/skills/nova-regra-agendamento/SKILL.md`.
- Gate que falha não se resolve mudando o gate: registre o resultado e a decisão num ADR (ver ADR 0004).
- Não edite `evals/golden/casos.json` para um gate passar; caso novo entra junto com a justificativa no PR.
- Toda resposta de erro sai pelo `AllExceptionsFilter` no formato `{ statusCode, error, message }`, em português. Não monte corpo de erro à mão em controller.
