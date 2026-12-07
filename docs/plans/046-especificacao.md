# Plano 046 — Especificação do SmileTech Agenda IA

- **Issue:** #46
- **Branch:** `docs/46-especificacao-agenda-ia`
- **Aprovação:** roteiro delegado ao agente por Eduardo Brochado em 07/12/2026 (ver [README](README.md))

## Objetivo

Deixar no repositório, antes de qualquer código, tudo o que define o projeto: o que a API faz, como se verifica que ela faz e por que foi desenhada assim.

## Passos

1. `SPEC.md` na raiz: escopo, modelo de dados, endpoints, regras, contrato da funcionalidade com LLM e gates de avaliação.
2. `features/*.feature`: cenários em Gherkin (pt-BR), um arquivo por funcionalidade.
3. `docs/adr/`: decisões de stack, papel do LLM e servidor MCP.
4. `AGENTS.md` e `CLAUDE.md` na raiz; trecho no `README.md` apresentando o projeto.

## Verificação

- Nenhum arquivo em `app/`, `tests/` ou `mcp_server/` neste PR.
- Pelo menos 8 cenários e 2 ADRs.
- Cada regra de negócio da SPEC aparece em pelo menos um cenário.

## Desvios

Nenhum.
