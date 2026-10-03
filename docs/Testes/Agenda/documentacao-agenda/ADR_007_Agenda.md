# ADR 007 - Agenda e Gestão de Horários (UC_012, UC_013, UC_014, UC_016, UC_017)

## Status
Proposto

## Contexto
O SmileTech precisa permitir que clínicas odontológicas organizem a rotina clínica diária: agendar consultas, reagendar, cancelar com justificativa, visualizar a grade de horários por profissional e bloquear intervalos indisponíveis (reuniões, almoço, ausências). Esses requisitos estão mapeados no [ADR 001](001-casos-de-uso-ajustados.md) como UC_012 a UC_017.

A agenda deve respeitar o isolamento multi-clínica (via `clinicId` do JWT, conforme [ADR 006](006-arquitetura-multi-clinicas-e-controle-acesso-hierarquico.md)), o controle de acesso por papéis (ADMIN, RECEPTIONIST, DENTIST) e regras clínicas reais: conflito de horário, grade semanal configurável e bloqueios pontuais. Para o MVP, simplificamos o agendamento por **dentista** (sem modelo de cadeira/sala) e adiamos lembretes automáticos (UC_018) e confirmação formal de consulta via API (UC_015).

## Decisão

1. **Modelagem de Dados no Prisma:**
   - Criamos o modelo `Appointment` com `clinicId`, `patientId`, `dentistId`, `scheduledAt`, `durationMinutes`, `procedureType`, `notes`, `status`, `cancelReason`, `createdById` e `updatedById`.
   - Status persistidos como string: `SCHEDULED`, `CONFIRMED`, `ATTENDED`, `CANCELLED`. Cancelamento é lógico (soft delete via status), sem remoção física do registro.
   - Criamos o modelo `DentistSchedule` com chave única composta `(clinicId, dentistId, dayOfWeek)`, contendo `startTime`, `endTime` e `slotIntervalMinutes` (default 30). A grade semanal é pré-requisito para agendar.
   - Criamos o modelo `ScheduleBlock` para bloqueios pontuais (`startAt`, `endAt`, `reason`, `createdById`) por dentista e clínica.

2. **Arquitetura Backend em Três Módulos NestJS:**
   - **`AppointmentsModule`**: CRUD de agendamentos, calendário, slots disponíveis e listagem administrativa.
   - **`SchedulesModule`**: configuração da grade semanal do dentista (leitura e upsert dos 7 dias).
   - **`ScheduleBlocksModule`**: criação, listagem e remoção de bloqueios de horário.
   - Cada módulo possui controller, service e guards específicos, compartilhando `PrismaService` e filtrando sempre por `clinicId` extraído do JWT.

3. **Endpoints Principais:**
   - **Agendamentos** (`/appointments`): `GET /` (listagem com filtros), `GET /calendar`, `GET /available-slots`, `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id/cancel`, `GET /dentists`.
   - **Grades** (`/schedules`): `GET /dentists`, `GET /:dentistId`, `PUT /:dentistId`.
   - **Bloqueios** (`/schedule-blocks`): `GET /`, `POST /`, `DELETE /:id`.

4. **Regras de Negócio Centralizadas no Service:**
   - Horário deve estar dentro da `DentistSchedule` do dia da semana e alinhado ao `slotIntervalMinutes`.
   - `durationMinutes` é derivado automaticamente da grade do dia, não informado pelo cliente.
   - Conflitos com agendamentos ativos (`SCHEDULED`, `CONFIRMED`, `ATTENDED`) retornam HTTP `409` com `code: APPOINTMENT_CONFLICT` e lista de conflitos; o cliente pode forçar com `forceConflict: true`.
   - Bloqueios impedem novos agendamentos no intervalo; se já existirem consultas no período, o backend retorna `409` com `code: APPOINTMENTS_IN_PERIOD` até `confirmExistingAppointments: true`.
   - Slots disponíveis são calculados em runtime (grade − bloqueios − agendamentos − horários passados), sem tabela de slots persistida.
   - Reagendamento e cancelamento são bloqueados se status = `CANCELLED` ou `ATTENDED`; cancelamento exige `cancelReason`.
   - Datas inválidas em `/available-slots` retornam `slots: []` com mensagem, em vez de erro ou slots incorretos.
   - Dentista logado (`role === DENTIST'`) só cria/edita/cancela agendamentos próprios; em create/update, `dentistId` é auto-atribuído ao `userId`.

5. **Controle de Acesso (RBAC):**

   | Recurso | ADMIN | RECEPTIONIST | DENTIST |
   |---------|-------|--------------|---------|
   | Visualizar calendário | Sim | Sim | Sim (própria agenda; `viewAll=true` para clínica) |
   | CRUD agendamentos | Sim (todos) | Sim (todos) | Sim (apenas próprios) |
   | Bloqueios de horário | Sim | Não | Sim (própria agenda) |
   | Ver grade horária | Sim (qualquer) | Sim (qualquer) | Sim (própria) |
   | Editar grade horária | Sim (qualquer) | Não | Sim (própria) |

   Guards dedicados: `CalendarViewerGuard`, `AppointmentManagerGuard`, `ScheduleBlockGuard`, `ScheduleAccessGuard`, `ScheduleEditGuard`, `ScheduleStaffGuard`.

6. **Interface de Usuário (Frontend):**
   - Duas páginas complementares:
     - **`/appointments` (`AppointmentList`)**: operação — listagem tabular, filtros, criar, reagendar e cancelar.
     - **`/appointments/calendar` (`AppointmentCalendar`)**: visualização — calendário dia/semana/mês, detalhes read-only e bloqueios.
   - Formulário único `AppointmentForm` reutilizado para criar e reagendar, com seleção de slots via chips (API `/available-slots`).
   - Dentista logado tem `dentistId` travado no formulário (`lockedDentistId`); demais papéis selecionam o profissional livremente.
   - Deep link `/appointments?create=true` abre automaticamente o modal de novo agendamento (padrão já usado em Pacientes).
   - Componentização em subpastas: `calendar/` (views e modais), `list/` (filtros, tabela, modais), `types/` (interfaces TypeScript) e `utils/` (formatação de datas).
   - Configuração de grade em `/settings/schedules` (admin/recepção) e `/settings/my-schedule` (dentista).

---

## Consequências

### Pontos Positivos
- **Separação clara de responsabilidades:** três módulos backend desacoplados (agendamentos, grade, bloqueios) facilitam manutenção e evolução independente.
- **Grade como fonte da verdade:** slots derivados em runtime eliminam inconsistências entre horários cadastrados e disponibilidade real.
- **Conflitos como fluxo de UX:** HTTP 409 estruturado permite ao frontend pedir confirmação explícita antes de forçar agendamento ou bloqueio.
- **RBAC em duas camadas:** guards no backend (autoritativo) e checks no router/sidebar (UX), com restrição adicional no service para dentistas.
- **Calendário read-only para mutações:** concentra create/edit/cancel na lista e reserva o calendário para visualização e bloqueios, reduzindo complexidade de UI.

### Pontos Negativos / Desafios
- **Sem modelo de recurso físico:** agendamento por dentista, não por cadeira/sala — limitação consciente para o MVP.
- **Status sem máquina de estados completa:** `CONFIRMED` e `ATTENDED` existem no modelo, mas não há endpoints de transição; confirmação/atendimento ainda não automatizados.
- **Lembretes ausentes:** UC_018 (WhatsApp/SMS/e-mail) permanece fora do escopo implementado.
- **RBAC parcialmente client-side:** rotas protegidas via `localStorage`; backend reforça, mas UI pode exibir links antes do redirect.
- **Integração limitada com ficha do paciente:** agendamentos não aparecem na ficha clínica; fluxo unidirecional (paciente → form de agendamento).
