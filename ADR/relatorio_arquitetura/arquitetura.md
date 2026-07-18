# Relatório Técnico Geral: Arquitetura e Engenharia do Ecossistema SmileTech

Este documento consolida as decisões arquiteturais, especificações técnicas, análise de UX e storyboards do projeto SmileTech, servindo como a fonte única de verdade para a engenharia e design da plataforma.

---

## 1. Arquitetura de Software (Modelo C4)

A arquitetura do SmileTech é estruturada para suportar um modelo SaaS multi-tenant com isolamento lógico de dados.

### Nível 1: Diagrama de Contexto
O sistema centraliza a gestão de clínicas odontológicas, interagindo com quatro perfis de usuários principais e serviços externos de notificação e geolocalização.
*   [Referência Visual](Diagrama_C4_N1-smiletech.png)

### Nível 2: Diagrama de Containers
A solução é dividida em um monólito modular (Backend API em NestJS 11), um Frontend Web (React 19), um App Mobile (Ionic 8) e persistência em PostgreSQL 16. O armazenamento de arquivos é abstraído por um `StorageProvider`.
*   [Referência Visual](Diagrama_C4_N2_smiletech.png)

### Nível 3: Diagrama de Componentes (Backend)
O Monólito Modular organiza o domínio em módulos desacoplados (`Auth`, `Clinicas`, `Pacientes`, `Agendamentos`, `Financeiro`), comunicando-se através de uma camada de dados unificada via Prisma ORM.
*   [Referência Visual](Diagrama_C4_N3_smiletech.png)

---

## 2. Architecture Decision Records (ADRs)

### ADR 001: Foco em Pequenas Clínicas (MVP)
*   **Status:** Aceito.
*   **Contexto:** Validação rápida de mercado através do núcleo indispensável: agenda, prontuário e financeiro básico [4, 5].
*   **Decisão:** Adiar complexidades como multiunidades e controle de estoque para fases futuras [5, 6].
*   **Consequência:** UX direta e agilidade no *Time to Market* [7].

### ADR 002: Configuração Base e Monorepo
*   **Status:** Aceito.
*   **Contexto:** Necessidade de consistência e facilidade no onboarding de desenvolvedores [8].
*   **Decisão:** Uso de **NPM Workspaces** para gerenciar backend e frontend em um único repositório, com scripts unificados de desenvolvimento [9].
*   **Consequência:** Ambiente isento de avisos de linter e manutenibilidade centralizada [10].

### ADR 003: Autenticação e Segurança (Local JWT)
*   **Status:** Aprovado.
*   **Contexto:** Remoção da dependência do Supabase para garantir controle total sobre regras de bloqueio e auditoria [11].
*   **Decisão:** Implementação de JWT (HS256) autônomo e criptografia PBKDF2. Bloqueio automático após 5 tentativas falhas [12].
*   [Referência Visual](login.jpeg)

### ADR 004: Cadastro e Gestão de Usuários
*   **Status:** Aprovado.
*   **Contexto:** Garantir isolamento multi-tenant e segurança na criação de perfis [14].
*   **Decisão:** Fluxo de convite por e-mail com senha definida pelo usuário. Integração com **Mailpit** para testes de SMTP [15].
*   **Consequência:** Prevenção de *lockout* administrativo e segurança na origem [16].

### ADR 005: Gestão de Pacientes e Prontuário
*   **Status:** Proposto.
*   **Contexto:** Necessidade de conformidade clínica (CFO/LGPD) e suporte a anexos de exames [17].
*   **Decisão:** Centralização da ficha em abas, validação de CPF e histórico de anamneses (soft delete) [18].
*   [Tela de pacientes](pacientes.jpeg)
*   [Modal de novo paciente](novo-paciente.jpeg)
*   [Tela de prontuário](prontuario.jpeg)


### ADR 006: Multi-Clínicas e Acesso Hierárquico
*   **Status:** Proposto.
*   **Contexto:** Permitir que um usuário atue em múltiplas clínicas e administradores gerenciem redes [22].
*   **Decisão:** Relacionamento N:N entre Usuário e Clínica; troca de contexto via atualização de JWT (*Switch Clinic*) [23].
*   **Consequência:** Flexibilidade no multitenancy e consistência cadastral de CNPJs [24].

### ADR 007: Agenda e Gestão de Horários
*   **Status:** Proposto.
*   **Contexto:** Organização da grade diária e prevenção de conflitos de horários [25].
*   **Decisão:** Slots calculados em runtime baseados na grade semanal configurável do dentista [26].
*   [Tela de Calendário](calendário.jpeg)
*   [Tela de Agendamentos](agendamentos.jpeg)
*   [Modal de Novo Agendamento](novo-agendamento.jpeg)

### ADR 008: Gestão Financeira Simplificada
*   **Status:** Proposto.
*   **Contexto:** Controle de faturamento e despesas sem necessidade inicial de gateway de pagamento real [30].
*   **Decisão:** Armazenamento em centavos (`amountCents`) e status de vencimento derivado em tempo real [31].
*   **Referências Visuais:** `financeiro.jpeg` [32] e `nova-cobrança.jpeg` [33].
*   [Tela de Financeiro](financeiro.jpeg)
*   [Modal de Nova Cobrança](nova-cobrança.jpeg)

### ADR 009: Dashboard Operacional (BFF)
*   **Status:** Proposto.
*   **Contexto:** Hub de entrada para tomada de decisão rápida e consolidada [34].
*   **Decisão:** Endpoint agregador único (BFF) que consolida métricas de agenda, pacientes e financeiro [35].
*   [Tela de Dashboard](dashboard.png)

---

## 3. Matriz de Heurísticas de Nielsen Aplicadas

O design do SmileTech adere aos 10 princípios de usabilidade para garantir eficiência e prevenção de erros [37]:

1.  **H1: Visibilidade do status:** Spinners em carregamentos (login, busca de CEP) e cores de status na agenda (ex: roxo para Atendido) [37].
2.  **H2: Sistema x mundo real:** Metáforas de agenda física e ficha clínica; vocabulário clínico padrão (anamnese) [37, 38].
3.  **H3: Controle e liberdade:** Cancelamento de consultas com justificativa e modais que podem ser fechados livremente [37].
4.  **H4: Consistência e padrões:** Menu lateral fixo e ícones convencionais da biblioteca Lucide em todo o sistema [37, 38].
5.  **H5: Prevenção de erros:** Slots de horário impedem marcação dupla; máscaras automáticas em CPF e telefone barram dados inválidos [37, 39, 40].
6.  **H6: Reconhecimento em vez de memorização:** Busca de pacientes por autocomplete nas cobranças e placeholders de exemplo nos campos [37, 41].
7.  **H7: Flexibilidade e eficiência:** Atalhos de "Ações Clínicas Rápidas" no dashboard e preenchimento automático de endereços via CEP [37, 42].
8.  **H8: Design minimalista:** Cada perfil visualiza apenas as funções necessárias; campos condicionais aparecem apenas quando pertinentes [37].
9.  **H9: Recuperação de erros:** Mensagens claras em falhas de login (sem expor segurança) e preservação de formulários após erros [37, 43].
10. **H10: Ajuda e documentação:** Rótulos autoexplicativos e placeholders que guiam o preenchimento sem necessidade de manuais extensos [37].

---

## 4. Storyboards Operacionais

### Storyboard A — Agendar Consulta
1.  **Login:** Recepcionista acessa o sistema.
2.  **Agenda:** Localiza o horário livre no calendário semanal.
3.  **Seleção:** Clica no slot livre e o modal de novo agendamento se abre.
4.  **Dados:** Seleciona paciente, dentista e procedimento.
5.  **Resultado:** Consulta confirmada e bloco colorido aparece no calendário [44].

### Storyboard B — Cadastrar Paciente
1.  **Listagem:** Acesso ao módulo de Pacientes → "Novo Paciente".
2.  **Cadastro:** Inserção de dados com máscaras automáticas de CPF e Telefone.
3.  **CEP:** Ao digitar o CEP, o endereço é preenchido automaticamente (com spinner de status).
4.  **Finalização:** Registro salvo e retorno imediato para a lista atualizada [45].

### Storyboard C — Registrar Cobrança
1.  **Financeiro:** Acesso ao módulo → "Nova Cobrança".
2.  **Identificação:** Busca do paciente via autocomplete.
3.  **Configuração:** Definição de valor, método e número de parcelas.
4.  **Emissão:** Fatura criada como "Em Aberto" com opção de visualização de Pix/Boleto [46].

---

**Nota sobre Exportação:** Para garantir a integridade dos dados e evitar quebras visuais em tabelas longas, o sistema utiliza exportação em **CSV (delimitador ";", BOM UTF-8)** para relatórios financeiros, permitindo análise externa em softwares de planilhas [31, 32].