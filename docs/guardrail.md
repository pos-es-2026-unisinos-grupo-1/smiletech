# Guardrail — hook que barra ações perigosas do agente

Requisito RM6. O Claude Code chama um script nosso **antes** de cada uso de ferramenta (hook `PreToolUse`). Se o script devolve código de saída 2, a ação não acontece e o agente recebe a mensagem com o motivo.

| Arquivo | Papel |
|---|---|
| `.claude/settings.json` | Liga o hook para as ferramentas `Bash`, `PowerShell`, `Read`, `Edit` e `Write` |
| `.claude/hooks/guard.mjs` | A decisão (Node puro, sem dependência) |
| `.claude/hooks/demo.mjs` | Demonstração: simula chamadas e mostra o resultado |
| `tests/guardrails/guard-hook.spec.ts` | Teste: executa o script como o Claude Code executa |

## O que é bloqueado

| Grupo | Bloqueia | Por quê |
|---|---|---|
| segredos | Ler, editar ou escrever arquivo `.env` (em qualquer pasta), e comando de shell que cite um `.env`. O `.env.example` é liberado. | A chave de API fica no `.env` (R3, RNF-04) |
| destrutivo | `rm -rf` (e `Remove-Item -Recurse -Force`), `git push --force` / `-f`, `git push` para `main`, `git reset --hard`, `git clean -f` | "O que o agente não deve fazer", no `AGENTS.md` |
| R2 | Editar `SPEC.md`, `features/*.feature` ou `evals/golden/**` | Não se mexe na régua para o teste passar |
| R6 | Editar `backend/`, `frontend/` ou `mobile/` | São do sistema SmileTech, fora do Agenda IA |

Ler a SPEC e os cenários continua permitido; só a escrita é barrada. Todo o resto passa.

O repositório é dividido com o sistema SmileTech das outras disciplinas. Quem for trabalhar em `backend/`, `frontend/` ou `mobile/` com o Claude Code libera a regra R6 definindo a variável de ambiente `SMILETECH_SCOPE=sistema` antes de abrir a sessão. As outras regras continuam valendo.

## Como ver funcionando (demo)

Um comando, da raiz do repositório:

```bash
node .claude/hooks/demo.mjs
```

Saída real (07/12/2026):

```text
> Read {"file_path":"app/.env"}
  BLOQUEADO pelo guardrail (segredos): Arquivo .env guarda segredos e não pode ser lido nem alterado pelo agente. Use app/.env.example como referência.
  código de saída: 2

> Bash {"command":"git push --force origin feat/58"}
  BLOQUEADO pelo guardrail (destrutivo): git push forçado reescreve o histórico publicado e não é permitido ao agente.
  código de saída: 2

> Bash {"command":"rm -rf app/data"}
  BLOQUEADO pelo guardrail (destrutivo): Remoção recursiva forçada (rm -rf) não é permitida ao agente. Apague arquivos específicos ou peça a uma pessoa.
  código de saída: 2

> Edit {"file_path":"features/agendamento.feature"}
  BLOQUEADO pelo guardrail (R2): "features/agendamento.feature" é a régua do projeto (regra R2 do AGENTS.md): não se altera a especificação, os cenários nem o golden set para um teste passar. Se a régua estiver errada, pare e pergunte a uma pessoa.
  código de saída: 2

> Edit {"file_path":"backend/src/main.ts"}
  BLOQUEADO pelo guardrail (R6): "backend/src/main.ts" pertence ao sistema SmileTech, fora do Agenda IA (regra R6 do AGENTS.md). Tarefas do Agenda IA não alteram backend/, frontend/ nem mobile/.
  código de saída: 2

> Bash {"command":"npm test -w app"}
  PERMITIDO
  código de saída: 0

> Edit {"file_path":"app/src/main.ts"}
  PERMITIDO
  código de saída: 0
```

Ao vivo, dentro do Claude Code, basta pedir ao agente "leia o arquivo app/.env": a leitura é recusada com a mesma mensagem.

## Aconteceu de verdade

No dia em que o hook foi criado, ele barrou o próprio agente que o escrevia, duas vezes: um comando de teste que citava o `.env` e outro cujo texto continha um `git push` forçado. As duas mensagens que voltaram:

```text
PreToolUse:Bash hook error: [node .claude/hooks/guard.mjs]: BLOQUEADO pelo guardrail (segredos): O comando acessa um arquivo .env, que guarda segredos. Use app/.env.example como referência.
PreToolUse:Bash hook error: [node .claude/hooks/guard.mjs]: BLOQUEADO pelo guardrail (destrutivo): git push forçado reescreve o histórico publicado e não é permitido ao agente.
```

## Teste automático

```bash
npx jest -c app/jest.config.js tests/guardrails
```

29 casos: 17 bloqueios (cada grupo, em shell, PowerShell e ferramentas de arquivo), 11 ações permitidas e 1 caso de entrada que não é JSON. Roda junto com `npm test -w app` e, portanto, no CI.

## Limites conhecidos

- É uma lista de padrões, não uma caixa de areia: um comando ofuscado (por exemplo, montado dentro de um script) pode passar. O hook reduz o erro honesto do agente; não substitui revisão de PR nem a proteção do branch `main` no GitHub.
- Erra para o lado seguro: bloqueia qualquer comando de shell que cite um `.env`, mesmo que só para listar.
- Vale para o Claude Code. Outros agentes (Codex, Cursor) leem o `AGENTS.md`, mas não este hook.
