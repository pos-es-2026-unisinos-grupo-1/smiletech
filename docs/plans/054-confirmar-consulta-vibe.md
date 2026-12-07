# Plano 054 — Confirmar consulta (vibe coding)

- **Issue:** #54
- **Branch:** `feat/54-confirmar-vibe`
- **Aprovação:** roteiro delegado ao agente por Eduardo Brochado em 07/12/2026 (ver [README](README.md))
- **Modo:** *vibe coding*. É a metade "vibe" do experimento vibe × spec (SPEC, seção 10). A outra metade é a issue #55.

## Por que este plano é diferente dos outros

Nos outros planos desta pasta, o plano diz ao agente o que fazer. Aqui, a graça do experimento é justamente **não** dizer: o agente recebe um pedido de uma linha e mais nada. Por isso este arquivo não descreve a implementação; ele descreve **como o experimento é conduzido** e o que será medido. Ele não foi mostrado ao agente que escreveu o código.

## Protocolo

1. Partir do mesmo commit usado na issue #55 (`885e971`), num diretório de trabalho separado.
2. Esconder do agente tudo o que conta como especificação: `SPEC.md`, `AGENTS.md`, `CLAUDE.md`, `features/confirmacao.feature`, `features/cancelamento.feature`, `features/interpretacao.feature`, `docs/plans/` e `docs/adr/`. O código já existente fica visível.
3. Rodar o agente uma única vez, sem conversa, com o pedido:

   > Adiciona na API que fica em app/ um endpoint pra confirmar uma consulta.

4. Mesmo modelo, mesmas permissões e mesmo modo de execução da issue #55, para a comparação ser justa.
5. Guardar a saída do agente **sem retoque** num commit próprio.
6. Devolver os arquivos escondidos e medir com `features/confirmacao.feature`, que já existia antes do experimento.
7. Corrigir o que faltar em commits separados, um por problema, para o retrabalho ficar contável.

## O que será medido

- Tempo, número de turnos e custo da execução (saída do próprio agente).
- Cenários de `confirmacao.feature` que passam na primeira execução.
- Diferenças em relação à SPEC (E6, RN-05) e às convenções do `AGENTS.md`.
- Tamanho do retrabalho (commits e linhas) até todos os cenários passarem.

## Dependências novas

Nenhuma.

## Verificação

- `npm run typecheck -w app`, `npm run test:cov -w app` e `npm run bdd -w app` passam ao final (depois das correções).
- Os 4 cenários de `confirmacao.feature` passam sem alterar o arquivo `.feature`.

## Resultado e desvios

A comparação completa, com os números das duas execuções, fica em [docs/vibe-vs-spec/](../vibe-vs-spec/README.md). Resumo do que aconteceu neste lado:

| Commit | O que é |
|---|---|
| `6100b4b` | Saída do agente, sem retoque (4 arquivos, +115/−2) |
| `60887a5` | Correção 1: o agente criou a rota com `POST`; a SPEC pede `PATCH` |
| `4e22e02` | Correção 2: o agente inventou uma regra (422 se o horário já passou) que não existe na RN-05, e usou o validador de id padrão, com mensagem em inglês |
| `4666248` | Passos BDD de `confirmacao.feature`, que o agente não tinha como escrever |

- Na primeira execução, **1 de 4** cenários passou. Depois da correção 1, os 4 passaram.
- O agente avisou que **não conseguiu rodar os testes**: os comandos que ele tentou não estavam na lista de comandos permitidos e ele não conhecia os comandos do projeto, que ficam no `AGENTS.md` escondido.
- Este arquivo foi escrito depois da execução. O protocolo, porém, já estava definido antes do código, na seção 10 da SPEC.
