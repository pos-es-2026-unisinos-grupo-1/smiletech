# Plano 050 — Dentistas e horários livres

- **Issue:** #50
- **Branch:** `feat/50-dentistas-horarios-livres`
- **Aprovação:** roteiro delegado ao agente por Eduardo Brochado em 07/12/2026 (ver [README](README.md))

## Objetivo

Entregar E2 (`GET /dentists`) e E3 (`GET /dentists/{id}/available-slots`) usando o domínio de agendamento do SmileTech, e fazer os cenários de `features/` rodarem de verdade.

## Passos

1. **Domínio:** copiar `period`, `working-day`, `appointment-status`, `scheduling-errors`, `appointment-scheduler` e as regras de horário futuro, grade e conflito de `backend/src/modules/appointments/domain` para `app/src/appointments/domain/`. Adaptações: sai o bloqueio de agenda e o "forçar encaixe" (fora do escopo), e o id passa a ser numérico. Os testes do domínio vêm junto, para `tests/unit/domain/`.
2. **Datas:** `app/src/common/local-date-time.ts` converte `YYYY-MM-DDTHH:mm` e `YYYY-MM-DD` de e para `Date` em hora local, recusando datas inexistentes.
3. **Relógio:** provedor `CLOCK` injetável; os testes usam um relógio fixo.
4. **Dentistas:** `DentistsRepository` → `DentistsService` → `DentistsController` (`GET /dentists`).
5. **Disponibilidade:** `AppointmentsRepository` (leitura das consultas do dia e inserção) → `AvailabilityService` → `AvailabilityController` (`GET /dentists/{id}/available-slots`). O serviço gera os intervalos da grade e filtra com `AppointmentScheduler.isAvailable`.
6. **BDD:** cucumber-js com passos em `features/steps/` que sobem a API em memória e chamam por HTTP. Entram `disponibilidade.feature` e `seguranca.feature`; os outros arquivos entram com suas issues. Passo novo no pipeline.
7. **Testes Jest:** domínio, datas e as duas rotas de ponta a ponta.

## Dependências novas

| Pacote | Por quê |
|---|---|
| `@cucumber/cucumber` (dev) | executar os cenários Gherkin |

## Verificação

- `npm run test:cov -w app` e `npm run bdd -w app` passam.
- 11 cenários executados (8 de disponibilidade, 3 de segurança).
- O domínio não importa NestJS nem banco.

## Desvios

- A rota de horários livres ficou num controller próprio (`AvailabilityController`) dentro do módulo de consultas, e não no `DentistsController`. Motivo: evitar dependência circular entre os módulos de dentistas e de consultas.
- Entrou um teste de arquitetura (`tests/unit/architecture.spec.ts`) que não estava no plano. Ele transforma três convenções do AGENTS.md em verificação automática.
- **Depois da revisão por agente (PR #51):** o teste de arquitetura passou a resolver os caminhos e a enxergar todas as formas de import; o id da rota é validado sobre o texto original (`IdPipe` próprio); a mensagem de campo não permitido foi traduzida; o fuso da clínica é fixado por `applyClinicTimezone()`; e o último horário do dia só é oferecido se a consulta inteira couber no expediente. Este último ponto **diverge do domínio original do backend**, que tem o mesmo defeito.
- Do teste original do agendador saíram os casos de bloqueio de agenda, de encaixe forçado e de status que não existem neste projeto; entrou um caso novo (erro inesperado não é engolido por `isAvailable`).
