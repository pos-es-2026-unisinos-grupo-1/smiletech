# Pedidos feitos ao agente

As duas execuções usaram o Claude Code em modo não interativo (uma única chamada, sem conversa), com o mesmo modelo e as mesmas permissões. A única diferença é o pedido e o que o agente podia ler.

## Comando (igual nos dois lados)

```bash
claude -p "<pedido>" \
  --model sonnet \
  --permission-mode acceptEdits \
  --allowedTools "Read" "Edit" "Write" "Glob" "Grep" \
    "Bash(npm run:*)" "Bash(npm test:*)" "Bash(npx jest:*)" \
    "Bash(git status:*)" "Bash(git diff:*)" "Bash(ls:*)" \
  --output-format json
```

O modelo que respondeu foi o `claude-sonnet-5-5`. Os dois lados partiram do mesmo commit (`885e971`), cada um no seu diretório de trabalho.

## Vibe — confirmar consulta (issue #54)

Pedido, na íntegra:

> Adiciona na API que fica em app/ um endpoint pra confirmar uma consulta.

Escondido do agente (apagado do diretório de trabalho antes da execução e devolvido depois): `SPEC.md`, `AGENTS.md`, `CLAUDE.md`, `features/confirmacao.feature`, `features/cancelamento.feature`, `features/interpretacao.feature`, `docs/plans/` e `docs/adr/`. O código existente ficou visível.

## Spec + plano — cancelar consulta (issue #55)

Pedido, na íntegra:

> Implemente a issue #55 (cancelar consulta) seguindo o plano em docs/plans/055-cancelar-consulta.md. Antes de codar, leia AGENTS.md, a SPEC.md (E7, RN-06, RN-07 e a seção 5) e features/cancelamento.feature. Não faça commit.

Nada foi escondido. O plano citado é o [docs/plans/055-cancelar-consulta.md](../plans/055-cancelar-consulta.md), escrito e versionado antes da execução (commit `c3ed476`).
