# ADR 008 - Gestão Financeira (UC_033, UC_034, UC_036, UC_038)

## Status
Proposto

## Contexto
Clínicas odontológicas precisam controlar cobranças de pacientes, registrar recebimentos, lançar despesas operacionais e acompanhar indicadores financeiros básicos. No [ADR 001](001-casos-de-uso-ajustados.md), esses requisitos estão mapeados como UC_033 (gerar cobrança), UC_034 (registrar pagamento), UC_036 (registrar despesa) e UC_038 (consultar indicadores financeiros).

Para o MVP, adotamos um módulo financeiro **simplificado**: sem gateway de pagamento real, sem comissões de repasse (UC_037) e sem integração bancária automática. Pix e Boleto são gerados no frontend como **demonstração visual** (BR Code e FEBRABAN fake). O foco é registrar cobranças, marcar pagamentos manualmente, controlar despesas e expor totais para a página Financeiro e o Dashboard.

O módulo respeita o isolamento multi-clínica via `clinicId` do JWT ([ADR 006](006-arquitetura-multi-clinicas-e-controle-acesso-hierarquico.md)) e reutiliza o `MailService` para envio de e-mails de cobrança.

## Decisão

1. **Modelagem de Dados no Prisma:**
   - **`Invoice` (Cobrança):** `description`, `amountCents` (Int), `dueDate`, `method` (`Pix` | `Boleto` | `Cartão` | `Dinheiro`), `status` (`PENDING` | `PAID`), `paidAt`, `patientId`, `clinicId`.
   - **`Expense` (Despesa):** `category`, `description`, `amountCents`, `date`, `clinicId`.
   - Valores monetários **sempre em centavos inteiros** (`amountCents`) para evitar imprecisão de ponto flutuante.

2. **Status `OVERDUE` Derivado, Não Persistido:**
   - Cobranças com `status === 'PENDING'` e `dueDate < now` são expostas como `OVERDUE` na serialização (`displayStatus()`).
   - Evita jobs/cron de atualização; a fonte de verdade permanece `dueDate` + `status`.
   - Filtros por status ocorrem em memória após derivação, não via query SQL direta.

3. **Endpoints (`FinancialController`, JWT obrigatório):**
   - **Cobranças:** `GET /invoices`, `POST /invoices`, `PATCH /invoices/:id`, `PATCH /invoices/:id/pay`, `POST /invoices/:id/resend-email`.
   - **Despesas:** `GET /expenses`, `GET /expenses/categories`, `POST /expenses`.
   - **Indicadores:** `GET /financial/summary` (totais + gráfico 6 meses), `GET /financial/indicators` (proxy BrasilAPI: Selic, CDI, IPCA).

4. **Regras de Negócio:**
   - Toda operação filtra/valida por `clinicId`; paciente deve pertencer à clínica ativa.
   - Validação: `amountCents` inteiro e positivo; métodos de pagamento restritos a lista fixa.
   - **Parcelamento:** `installments > 1` gera N registros `Invoice` mensais; valor dividido com resto na última parcela; descrição sufixada `(i/N)`.
   - **Edição:** altera apenas a cobrança individual; não reparcela nem propaga a parcelas irmãs.
   - **Pagamento:** transição direta `PENDING` → `PAID` com `paidAt = now`; sem pagamento parcial.
   - **E-mail:** enviado na criação se paciente tem e-mail (falha não bloqueia); reenvio exige e-mail e falha explicitamente se SMTP indisponível.
   - **Resumo (`getSummary`):** totais históricos de recebido/pendente/vencido/despesas; gráfico mensal dos últimos 6 meses (receita por `paidAt`, despesa por `date`).

5. **Pix e Boleto Demonstrativos (Client-Side):**
   - Geração 100% no frontend (`pix.ts`, `boleto.ts`); sem integração bancária.
   - **Pix:** BR Code estruturalmente válido (CRC16), chave fictícia; QR visual para demonstração.
   - **Boleto:** padrão FEBRABAN com DV reais, banco fictício; não registrado/cobrável.
   - Modais `PixModal` e `BoletoModal` exibem os dados gerados a partir da cobrança selecionada.

6. **Indicadores Econômicos via API Externa:**
   - Backend atua como proxy para `https://brasilapi.com.br/api/taxas/v1`.
   - Timeout de 5 segundos; retorno vazio em falha; UI degrada graciosamente (faixa oculta).
   - Escopo informativo — não entra em cálculos financeiros da clínica.

7. **Interface de Usuário (Frontend):**
   - Página única `/financial` (`FinancialOverview`): KPIs, indicadores BrasilAPI, gráfico de barras (6 meses), tabela de cobranças e despesas recentes.
   - Modais: `InvoiceFormModal` (criar/editar com autocomplete de pacientes e preview de parcelas), `ExpenseFormModal` (categorias padrão + histórico da clínica).
   - Camada de dados centralizada em `financial/data.ts`: tipos, formatação (`formatCents`, `CurrencyInput`), chamadas API com JWT.
   - Filtros de status e busca na tabela de cobranças: **client-side** (backend suporta query params, mas frontend filtra localmente).
   - Exportação CSV client-side (delimitador `;`, BOM UTF-8) refletindo filtros ativos.

8. **Integração com Dashboard:**
   - `FinancialService` exportado via `FinancialModule` e injetado em `DashboardService`.
   - Dashboard consome `totalReceivedCents`, `pendingCount` e `overdueCount` sem duplicar lógica de invoices.

---

## Consequências

### Pontos Positivos
- **Precisão monetária:** centavos inteiros em banco, API e frontend eliminam erros de arredondamento.
- **Status derivado simplifica operação:** `OVERDUE` calculado em runtime evita inconsistências de cron e mantém `dueDate` como fonte única.
- **Parcelamento pragmático:** múltiplos registros `Invoice` independentes simplificam pagamento parcela a parcela.
- **Proxy de indicadores externos:** backend isola o frontend de dependência direta da BrasilAPI e centraliza timeout/fallback.
- **Reuso entre módulos:** `FinancialService.getSummary` alimenta tanto `/financial` quanto `/dashboard/summary`.

### Pontos Negativos / Desafios
- **Sem gateway real:** Pix/Boleto são demonstrativos; cobrança efetiva depende de processo manual externo.
- **Sem cancelamento/exclusão:** `CANCELLED` previsto no schema, não implementado; despesas sem editar/excluir.
- **Sem pagamento parcial:** transição binária PENDING → PAID; comissões de repasse (UC_037) ausentes.
- **KPIs históricos vs. mensais:** totais do summary agregam histórico completo, enquanto labels na UI podem sugerir "no mês" — requer atenção na comunicação visual.
- **RBAC genérico:** módulo financeiro protegido apenas por JWT; sem guard específico por papel (qualquer usuário autenticado da clínica acessa).
