# Plano 055 — Cancelar consulta (spec + plano)

- **Issue:** #55
- **Branch:** `feat/55-cancelar-spec`
- **Aprovação:** roteiro delegado ao agente por Eduardo Brochado em 07/12/2026 (ver [README](README.md))
- **Modo:** *spec + plano*. É a metade "spec" do experimento vibe × spec (SPEC, seção 10). A outra metade é a issue #54.

## Objetivo

Entregar E7 (`PATCH /appointments/{id}/cancel`) com as regras RN-06 e RN-07, fazendo os 9 cenários de `features/cancelamento.feature` passarem.

## O que a SPEC exige

- `SCHEDULED` ou `CONFIRMED` → `CANCELLED`.
- Motivo obrigatório, de 3 a 200 caracteres (400 se faltar ou estiver fora do tamanho).
- 409 se a consulta já está cancelada ou se o horário dela já passou.
- 404 se a consulta não existe.
- Consulta cancelada libera o horário (já vale: o domínio ignora canceladas na checagem de conflito e na disponibilidade).
- Resposta 200 com a consulta atualizada, incluindo `cancelReason`.

## Passos

1. **Repositório** (`appointments.repository.ts`): método `cancel(id, reason, now)` que faz `UPDATE ... SET status = 'CANCELLED', cancel_reason = ?, updated_at = ? WHERE id = ?` com parâmetros e devolve a consulta atualizada.
2. **Serviço** (`appointments.service.ts`): `cancel(id, reason)`. Dentro de `DatabaseService.transaction`: busca a consulta (404 se não existir), recusa com `ConflictException` se o status for `CANCELLED` ou se `startsAt` for menor ou igual à hora do `CLOCK`, e grava. Mensagens em português.
3. **DTO** (`appointments.dto.ts`): `CancelAppointmentDto` com `reason` (`IsString`, `Length(3, 200)` depois de aparar espaços), mensagens começando pelo nome do campo.
4. **Controller** (`appointments.controller.ts`): `@Patch(':id/cancel')` com `IdPipe`, respostas documentadas no OpenAPI (200, 400, 404, 409).
5. **BDD:** `features/steps/cancelamento.steps.ts` com os passos que faltam (`eu cancelo essa consulta com o motivo`, `sem motivo`, `eu cancelo a consulta {int} com o motivo`, `o motivo do cancelamento é`, `a consulta continua com status`). Acrescentar `../features/cancelamento.feature` em `app/cucumber.js`.
6. **Testes Jest** em `tests/e2e/appointments-cancel.e2e.spec.ts`: sucesso a partir de `SCHEDULED` e de `CONFIRMED`, cada recusa (400, 404, 409 já cancelada, 409 horário passado) conferindo que nada mudou no banco, e horário liberado depois do cancelamento.

## Fora do escopo

Confirmar consulta (issue #54), qualquer mudança em `SPEC.md`, `features/*.feature`, `backend/`, `frontend/` ou `mobile/`.

## Dependências novas

Nenhuma.

## Verificação

- `npm run typecheck -w app`, `npm run test:cov -w app` e `npm run bdd -w app` passam.
- Os 9 cenários de `cancelamento.feature` passam sem alterar o arquivo `.feature`.

## Desvios

Nenhum na implementação: os passos 1 a 6 foram feitos pelo agente como descritos (commit `cb0a1d4`), e os 9 cenários passaram na primeira execução.

Depois da execução, este branch recebeu o branch da issue #54 (confirmar consulta) e as correções das revisões dos PRs #49, #51 e #53. A junção gerou conflito de texto em quatro arquivos, porque os dois lados do experimento mexeram nos mesmos pontos; foi resolvida mantendo as duas funcionalidades, sem mudar o código do cancelamento.

A comparação com o lado *vibe* está em [docs/vibe-vs-spec/](../vibe-vs-spec/README.md) e entra neste mesmo PR.
