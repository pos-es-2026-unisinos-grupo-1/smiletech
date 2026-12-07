# Plano 059 — MCP, guardrail, skill, avaliação, threat model e relatório final

- **Issue:** #59
- **Branch:** `feat/59-mcp-guardrail-skill-relatorio`
- **Aprovação:** roteiro delegado ao agente por Eduardo Brochado em 07/12/2026 (ver [README](README.md)). No mesmo dia, com a entrega perto, Eduardo pediu para agilizar e autorizou simplificar.

## Por que uma issue só

O roteiro previa seis issues (etapas 8 a 13). Por causa do prazo, elas foram agrupadas nesta. É um desvio consciente da regra "uma issue por PR"; o PR fica maior do que os outros e está dividido em commits por assunto para facilitar a revisão.

## Passos

1. **Servidor MCP próprio** (`mcp_server/`): quatro ferramentas sobre a camada de serviço (listar dentistas, horários livres, agendar, interpretar). Sem ferramenta de cancelar (ADR 0003). Teste com cliente e servidor ligados em memória. `.mcp.json` com o servidor próprio e o Context7 (externo), com versão fixada.
2. **Guardrail** (`.claude/hooks/guard.mjs` + `.claude/settings.json`): hook `PreToolUse` que bloqueia acesso ao arquivo de segredos, comandos destrutivos, edição da régua (SPEC, cenários, golden set) e das pastas do sistema SmileTech. Teste em `tests/guardrails/`.
3. **Skill** (`.agents/skills/nova-regra-agendamento/`): passo a passo para criar regra de agendamento, com eval de trigger (6 casos positivos, 6 negativos, duas iterações da descrição).
4. **Avaliação**: rodar o golden set com as regras e com os modelos locais (`qwen2.5:3b` e `qwen2.5:1.5b`) e versionar `evals/RELATORIO.md`.
5. **Threat model** em `docs/threat-model.md`.
6. **Relatório e entrega**: `ADLC-REPORT.md`, README com os comandos, apresentação em `docs/apresentacao/`.

## Dependências novas

- `@modelcontextprotocol/sdk`: SDK oficial do protocolo MCP, necessário para o servidor e para o teste (ADR 0003).
- `zod`: já vinha junto com o SDK; declarado porque o servidor o usa para descrever as entradas das ferramentas.

## Verificação

- `npm run typecheck -w app`, `npm run test:cov -w app` e `npm run bdd -w app` passam.
- `node .claude/hooks/demo.mjs` mostra os bloqueios.
- `npm run eval -w app` gera o relatório e sai com erro se um gate medido falhar.

## Desvios

(preenchido ao final)
