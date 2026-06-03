# SmileTech - Sistema de Gestão para Clínicas Odontológicas

Sistema completo para gestão de clínicas odontológicas desenvolvido com **NestJS** e **React**, projetado para centralizar operações, melhorar a experiência dos pacientes e fornecer indicadores estratégicos para gestão do negócio.

---

## Funcionalidades

### Para Dentistas e Equipe

#### Gestão de Pacientes

* Cadastro centralizado de pacientes
* Histórico clínico completo
* Informações de convênios
* Agrupamento familiar
* Upload de documentos e exames

#### Agenda Inteligente

* Calendário visual
* Drag-and-drop para reagendamento
* Detecção de conflitos
* Confirmação automática
* Lembretes via WhatsApp, SMS e E-mail

#### Planos de Tratamento

* Criação de orçamentos e propostas
* Tratamentos em múltiplas etapas
* Anexação de imagens e exames
* Aprovação digital
* Geração automática de cobranças

#### Financeiro

* Emissão de cobranças
* Integração com gateways de pagamento
* Parcelamento
* Controle de inadimplência
* Envio automático de links de pagamento

#### Prescrições Digitais

* Catálogo de medicamentos
* Modelos de receituário
* Assinatura digital
* Exportação em PDF

#### Prontuário Eletrônico

* Modelo SOAP
* Evoluções clínicas
* Anexos de imagens
* Templates reutilizáveis
* Histórico completo de atendimentos

#### Odontograma Digital

* Mapa interativo dos dentes
* Registro de procedimentos
* Histórico visual de tratamentos
* Notação odontológica padrão

#### Termos de Consentimento

* Assinatura eletrônica
* Armazenamento automático
* Controle de versões
* Histórico de aceite

---

### Para Proprietários e Gestores

#### Dashboard Executivo

* Receita em tempo real
* Taxa de conversão de orçamentos
* Indicadores de comparecimento
* Evolução de faturamento
* Ticket médio

#### Relatórios Financeiros

* Fluxo de caixa
* Receitas e despesas
* Relatórios mensais e anuais
* Exportação para Excel e PDF

#### Performance da Equipe

* Produção por dentista
* Conversão de tratamentos
* Receita gerada
* Metas e indicadores

#### Gestão de Despesas

* Cadastro de custos operacionais
* Categorias de despesas
* Relatórios comparativos

#### Marketing e Relacionamento

* Origem dos pacientes
* Conversão de campanhas
* Retenção e recorrência
* Indicadores de engajamento

#### Gestão Multiunidade

* Suporte a múltiplas clínicas
* Controle de acesso por unidade
* Gestão de equipes
* Perfis e permissões

#### Compliance e Auditoria

* Exportação de dados
* Histórico de alterações
* Logs de auditoria
* Conformidade LGPD

---

## Stack Tecnológica

### Backend

* Node.js 22+
* NestJS 11
* TypeScript
* Prisma ORM
* PostgreSQL
* Redis
* RabbitMQ
* JWT Authentication
* Swagger/OpenAPI

## Frontend

* React 19
* TypeScript
* Vite
* Tailwind CSS
* React Query (TanStack Query)
* React Hook Form
* Zod
* ApexCharts
* ShadCN UI

## Infraestrutura

* Docker
* Docker Compose
* Nginx
* GitHub Actions
* AWS / Azure / GCP

## Comunicação em Tempo Real

* WebSockets
* Socket.IO

## Mensageria

* RabbitMQ

---

# Estrutura do Projeto

```text
smiletech/

├── backend/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── patients/
│   │   │   ├── appointments/
│   │   │   ├── treatments/
│   │   │   ├── invoices/
│   │   │   ├── prescriptions/
│   │   │   ├── dashboard/
│   │   │   └── clinics/
│   │   │
│   │   ├── common/
│   │   ├── config/
│   │   ├── jobs/
│   │   └── main.ts
│   │
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   │
│   └── test/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── features/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   └── routes/
│   │
│   ├── public/
│   └── vite.config.ts
│
├── docs/
├── docker/
├── scripts/
└── README.md
```

---

# Arquitetura

## Backend (Arquitetura Modular)

Cada domínio é implementado como um módulo independente:

```text
Patients Module
├── Controller
├── Service
├── Repository
├── DTOs
├── Entities
└── Events
```

Exemplos:

* Auth Module
* Patients Module
* Appointments Module
* Treatments Module
* Financial Module
* Prescription Module
* Dashboard Module
* Notification Module

---

# Segurança

* JWT Authentication
* Refresh Tokens
* RBAC (Role Based Access Control)
* Multi-Tenant por Clínica
* Rate Limiting
* Auditoria Completa
* LGPD Compliance
* Criptografia de dados sensíveis

---

# Principais Endpoints

## Autenticação

```http
POST   /auth/login
POST   /auth/logout
POST   /auth/refresh
GET    /auth/me
```

## Pacientes

```http
GET    /patients
POST   /patients
GET    /patients/:id
PUT    /patients/:id
DELETE /patients/:id
```

## Agenda

```http
GET    /appointments
POST   /appointments
PUT    /appointments/:id
DELETE /appointments/:id
GET    /appointments/calendar
```

## Tratamentos

```http
GET    /treatments
POST   /treatments
GET    /treatment-plans
POST   /treatment-plans
```

## Financeiro

```http
GET    /invoices
POST   /invoices
POST   /invoices/:id/pay
GET    /payments
```

## Dashboard

```http
GET    /dashboard
GET    /dashboard/financial
GET    /dashboard/appointments
GET    /dashboard/performance
```

---

# Roadmap

## MVP (Escopo Ativo)

* **Autenticação e Segurança**: Login, logout, refresh token e recuperação de senha.
* **Gestão de Pacientes**: Cadastro, listagem, ficha clínica e anexação de **Anamnese (PDF)** e documentos.
* **Agenda Inteligente**: Grade de horários por dentista, bloqueios e agendamento/reagendamento/cancelamento.
* **Tratamentos & Odontograma**: Criação de planos de tratamento, aprovação interna, odontograma interativo e histórico visual.
* **Prontuário Clínico (PEP)**: Evolução clínica (padrão SOAP), histórico clínico integrado e templates rápidos.
* **Prescrições e Receitas**: Emissão com assinatura digital (e-CPF/ICP-Brasil), histórico de receitas e envio de link via WhatsApp/SMS.
* **Termos de Consentimento**: Configuração de modelos e upload de termos assinados.
* **Financeiro Básico**: Faturamento/cobranças (boleto/Pix/link), controle de despesas e regras simples de comissão (repasse) de dentistas.
* **Relatórios & Administração**: Indicadores básicos de faturamento e agenda, controle de permissões de acesso (RBAC).

## Fase 2 (Expansões e Escalar)

* **Multiunidades**: Suporte para múltiplas filiais sob o mesmo tenant corporativo.
* **Controle de Estoque**: Gestão de insumos, materiais odontológicos, lotes e validade.
* **Controle Protético**: Rastreamento de ordens de serviço enviadas a laboratórios de prótese externos.
* **Sala de Espera (Fila)**: Painel de check-in e fila de atendimento em tempo real para os dentistas.
* **Repasse Avançado**: Comissões escalonadas e deduções automáticas de custos de laboratório/insumos.
* **Integração WhatsApp**: Disparo automático e inteligente de mensagens ativas de lembretes e confirmações.

## Fase 3 (Maturação e Novos Canais)

* **Business Intelligence**: Dashboards analíticos profundos de performance e projeções de DRE.
* **Automações de Marketing**: Campanhas de reengajamento de pacientes inativos.
* **Aplicativo Mobile**: Aplicativo para os profissionais acessarem agenda e ficha clínica de forma ágil no celular.


---

# Licença

Proprietário - SmileTech

Todos os direitos reservados.
