---
name: nova-regra-agendamento
description: Use ao criar ou alterar uma REGRA DE NEGÓCIO de agendamento do Agenda IA, isto é, uma condição que decide se um horário pode ou não ser marcado (antecedência mínima, limite de consultas por dia, intervalo de almoço, feriado, duração máxima). Cobre o caminho completo cenário → classe em app/src/appointments/domain/rules/ → registro no AppointmentScheduler → erro SchedulingError → teste em tests/unit/domain/. NÃO use para criar endpoint, validar formato de campo em DTO, mexer em banco, corrigir teste quebrado, alterar a SPEC ou trabalhar na interpretação por LLM.
---

# Nova regra de agendamento

Regra de agendamento é uma condição do domínio que aceita ou recusa um horário (ex.: "só em horário futuro", "dentro da grade", "sem conflito"). Cada regra é uma classe pequena e pura, aplicada em ordem pelo `AppointmentScheduler`.

## Antes de começar

1. A regra precisa estar na `SPEC.md` (seção 6, `RN-xx`). Se não estiver, **pare e pergunte**: não se altera a SPEC para caber no código (R2).
2. Precisa existir issue e plano em `docs/plans/NNN-titulo.md`.

## Passo a passo

1. **Cenário primeiro.** Confira se `features/agendamento.feature` já tem o cenário da regra (um de recusa e, se fizer sentido, um de aceite no limite). Se faltar cenário, isso é mudança de especificação: peça a uma pessoa.
2. **Erro.** Em `app/src/appointments/domain/scheduling-errors.ts`, crie uma subclasse de `SchedulingError` com a mensagem em português. Nunca lance `HttpException` do domínio.
   - Recusa por conflito de horário → herde de `AppointmentConflictError` (vira 409).
   - Qualquer outra recusa → `SchedulingError` (vira 422). Quem traduz é o `AllExceptionsFilter`.
3. **Regra.** Crie `app/src/appointments/domain/rules/<nome>.rule.ts`:

   ```ts
   import { MinhaRegraError } from '../scheduling-errors';
   import { SchedulingContext, SchedulingRule } from './scheduling-rule';

   export class MinhaRegraRule implements SchedulingRule {
     check({ request, period, workingDay }: SchedulingContext): void {
       if (/* condição de recusa */ false) {
         throw new MinhaRegraError();
       }
     }
   }
   ```

   - Só importe de dentro de `app/src/appointments/domain/` (nada de NestJS, banco ou `common/`).
   - Hora atual é `request.now`. Não use `new Date()` nem `Date.now()`.
   - Se a regra precisa de um dado que não está no `SchedulingContext`, acrescente o campo em `scheduling-rule.ts` e preencha no serviço; a regra não busca dado sozinha.
4. **Registro.** Acrescente a regra em `AppointmentScheduler.forNewTime()` (`appointment-scheduler.ts`). A ordem importa: a primeira regra que falha define o erro. Regras baratas e gerais vêm antes; `NoConflictRule` fica por último.
5. **Teste unitário.** Em `tests/unit/domain/`, cubra: recusa, aceite e o valor exatamente no limite. Use datas fixas (`new Date(2026, 11, 15, 14, 0)`), sem relógio do sistema.
6. **Erro HTTP.** Acrescente o caso novo em `tests/unit/all-exceptions.filter.spec.ts` (status e mensagem).
7. **Disponibilidade.** `AvailabilityService` usa o mesmo scheduler: confira se os horários livres (E3) passam a respeitar a regra e ajuste `tests/e2e/dentists.e2e.spec.ts` se preciso.

## Verificação (rode da raiz, todos precisam passar)

```bash
npm run typecheck -w app
npm run test:cov -w app
npm run bdd -w app
```

`tests/unit/architecture.spec.ts` acusa se a regra importou algo de fora do domínio.

## Não faça

- Não coloque a regra no controller, no serviço ou no DTO.
- Não altere `SPEC.md` nem `features/*.feature` para o teste passar.
- Não faça a regra consultar o banco.
