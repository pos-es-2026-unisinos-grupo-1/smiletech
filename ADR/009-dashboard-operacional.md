# ADR 009 - Dashboard Operacional (UC_038, UC_039)

## Status
Proposto

## Contexto
Após o login, o profissional da clínica precisa de uma visão consolidada do dia: quantas consultas estão agendadas, quantos pacientes estão ativos, qual a taxa de presença recente e quanto foi recebido financeiramente. No [ADR 001](001-casos-de-uso-ajustados.md), esses indicadores estão parcialmente mapeados como UC_038 (indicadores financeiros) e UC_039 (indicadores de agenda).

O Dashboard não é um módulo de relatórios avançados ou exportação (UC_040 permanece no módulo Financeiro e futuras expansões). É um **painel operacional de entrada** — hub de navegação para Agenda, Pacientes e Configurações — que agrega dados de múltiplos domínios em uma única requisição, respeitando o contexto multi-clínica do JWT ([ADR 006](006-arquitetura-multi-clinicas-e-controle-acesso-hierarquico.md)) e o escopo reduzido para dentistas.

## Decisão

1. **Endpoint Agregador Único (BFF Leve):**
   - Criamos o módulo `DashboardModule` com `GET /dashboard/summary`.
   - Guard: `JwtAuthGuard`; contexto extraído via `@GetUser('clinicId')`, `@GetUser('role')`, `@GetUser('userId')`.
   - Uma única chamada consolida agenda, pacientes e financeiro, evitando múltiplas requisições no carregamento inicial.

2. **Agregações Implementadas (`DashboardService`):**
   - **Consultas de hoje:** agendamentos do dia (`status != CANCELLED`), com contadores de concluídas (`ATTENDED`) e pendentes; lista ordenada `upcomingToday` com horário, paciente, procedimento e status.
   - **Pacientes ativos:** count de `Patient` com `active: true` na clínica.
   - **Novos pacientes na semana:** count de pacientes com `createdAt >= weekStart` (últimos 7 dias).
   - **Taxa de presença semanal:** consultas passadas nos últimos 7 dias; fórmula `ATTENDED / totalPassadas × 100`; default 100% se vazio.
   - **Faturamento recebido:** delegado a `FinancialService.getSummary(clinicId)` — retorna `totalReceivedCents`, `pendingCount`, `overdueCount`.

3. **Escopo por Papel (RBAC Parcial no Agregador):**
   - **`DENTIST`:** métricas de agenda e presença filtradas por `dentistId = userId` (vê apenas a própria agenda).
   - **`ADMIN` / `RECEPTIONIST`:** visão da clínica inteira em consultas e presença.
   - **Financeiro e pacientes:** sempre escopo da clínica (`clinicId`), sem filtro por dentista — dentista vê faturamento global da clínica.

4. **Reuso do Domínio Financeiro:**
   - `DashboardModule` importa `FinancialModule` e injeta `FinancialService`.
   - Evita duplicação da lógica de invoices, status derivado (`OVERDUE`) e totais ([ADR 008](008-gestao-financeira.md)).
   - `FinancialModule` exporta `FinancialService` e importa `MailModule` para manter dependências explícitas.

5. **Interface de Usuário (Frontend):**
   - Página `/dashboard` (`Dashboard.tsx`) como destino pós-login (`/` redireciona para `/dashboard`).
   - **4 cards de métricas** via `InfoBox` com prop `loading`: spinner enquanto a API responde.
   - **Tabela "Próximas Consultas do Dia"** com loading centralizado e estado vazio ("Nenhuma consulta agendada para hoje").
   - **Ações rápidas:** atalhos para `/appointments?create=true`, `/patients?create=true`, `/patients` e `/settings` (configurações visível apenas para `ADMIN`).
   - **Perfil do profissional:** dados do usuário lidos de `localStorage` (`smiletech_user`) — nome, e-mail, cargo, clínica.
   - Cliente HTTP em `financial/data.ts`: `fetchDashboardSummary()` e tipo `DashboardSummary`; formatação monetária via `formatCents()`.

6. **Estado de Carregamento:**
   - Flag `loading` global controlada por `useState`; inicia `true` e finaliza no `finally` do fetch.
   - Cards e tabela exibem spinner (`Loader2`) enquanto `loading === true`.
   - Em erro (`.catch`): `summary = null` — cards mostram zeros/traços; tabela exibe estado vazio; sem toast de erro.

7. **Hub de Navegação com Deep Links:**
   - "Novo Agendamento" navega para `/appointments?create=true`; `AppointmentList` detecta o query param e abre o modal automaticamente (padrão idêntico ao de Pacientes).
   - "Cadastrar Paciente" navega para `/patients?create=true` com o mesmo mecanismo.

---

## Consequências

### Pontos Positivos
- **Performance de carregamento:** uma requisição agregada reduz latência e complexidade no frontend em comparação com múltiplos fetches paralelos.
- **Reuso de domínio:** injeção de `FinancialService` evita duplicação de lógica de invoices e mantém consistência entre Dashboard e Financeiro.
- **RBAC contextual:** dentistas veem agenda própria sem expor dados de colegas; administradores e recepcionistas têm visão clínica completa.
- **UX de entrada clara:** cards, tabela do dia e atalhos operacionais orientam o fluxo de trabalho diário.
- **Loading explícito:** spinners nos cards e na tabela evitam flash de zeros antes dos dados reais.

### Pontos Negativos / Desafios
- **Perfil híbrido:** métricas vêm da API, identidade do usuário vem de `localStorage` — pode divergir após edição de perfil sem reload.
- **Sem atualização em tempo real:** estado local simples (`useState` + `useEffect`); sem polling, React Query ou refetch automático.
- **Sem tratamento visual de erro:** falha na API resulta em dados zerados, sem mensagem ao usuário.
- **Escopo financeiro amplo para dentistas:** faturamento exibido é da clínica inteira, não filtrado por profissional.
- **Cobertura parcial de UC_039:** taxa de presença semanal implementada; absenteísmo detalhado e ocupação de horários permanecem como evolução futura.
