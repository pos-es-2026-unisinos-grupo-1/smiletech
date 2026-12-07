# Plano 052 — Agendar e listar consultas

- **Issue:** #52
- **Branch:** `feat/52-agendar-e-listar`
- **Aprovação:** roteiro delegado ao agente por Eduardo Brochado em 07/12/2026 (ver [README](README.md))

## Objetivo

Entregar E4 (`POST /appointments`) e E5 (`GET /appointments`) com as regras RN-01 a RN-04, e ligar `features/agendamento.feature`.

## Passos

1. **Pacientes:** `PatientsRepository.findById` (só leitura; cadastro está fora do escopo).
2. **Repositório de consultas:** acrescentar `list(filtros)`, com `WHERE` montado a partir de trechos fixos e parâmetros.
3. **Serviço:** `AppointmentsService.create` valida dentista e paciente, e então, **dentro de uma transação**, lê as consultas do dia, aplica `AppointmentScheduler.plan` e grava. A transação impede que duas requisições passem pela checagem de conflito ao mesmo tempo. `AppointmentsService.list` repassa os filtros.
4. **Erros de domínio:** filtro global que traduz `SchedulingError` para HTTP: conflito → 409; passado, fora da grade e grade não configurada → 422.
5. **Controller e DTOs:** validação com mensagens em português; `startsAt` no formato `YYYY-MM-DDTHH:mm`; `notes` opcional (até 500 caracteres).
6. **BDD:** passos em `features/steps/agendamento.steps.ts`; arquivo acrescentado em `app/cucumber.js`.
7. **Testes Jest:** rota de ponta a ponta (sucesso, cada erro, filtros) e o filtro de erros.

## Dependências novas

Nenhuma.

## Verificação

- `npm run test:cov -w app` e `npm run bdd -w app` passam (20 cenários no total).
- `POST /appointments` nunca grava quando uma regra falha.

## Desvios

Os 9 cenários de `agendamento.feature` passaram na primeira execução, mas a revisão por agente (PR #53) mostrou que "nenhum desvio" estava errado:

- O passo 7 prometia teste do filtro de erros e ele não tinha sido escrito. Entrou depois da revisão (`tests/unit/all-exceptions.filter.spec.ts`), cobrindo cada erro de agendamento.
- O filtro de erros de agendamento não ficou como classe própria: foi incorporado ao `AllExceptionsFilter`, para o resultado não depender da ordem entre filtros globais.
- O filtro `dentistId` da listagem aceitava vazio, zero e negativo; passou a exigir inteiro positivo.
- `AppointmentsService.create` passou a validar o formato de `startsAt`, porque o serviço também será chamado sem DTO.
