# SmileTech - Sistema de Gestão para Clínicas Odontológicas

Sistema completo para gestão de clínicas odontológicas desenvolvido com **NestJS** e **React**, projetado para centralizar operações, melhorar a experiência dos pacientes e fornecer indicadores estratégicos para gestão do negócio.

---

## Desenvolvimento Local

Esta seção descreve os passos necessários para configurar e rodar o ambiente de desenvolvimento local do SmileTech utilizando **NPM Workspaces**.

### Pré-requisitos
* **Docker** & **Docker Compose** instalados na máquina física.
* **VS Code** com a extensão **Dev Containers** (altamente recomendado).
* *Caso não utilize Dev Container*: Node.js `v22+` ou `v23+` e npm `10+` instalados no host.

---

### Passo 1: Inicialização e Dependências

Na raiz do projeto (seja dentro do Dev Container ou no host), instale todas as dependências de uma vez:
```bash
npm install
```
Isso instalará os pacotes do backend e frontend de forma unificada e criará as referências cruzadas corretas do Workspace.

---

### Passo 2: Execução do Projeto

#### Método A: Usando VS Code Dev Container (Recomendado)
1. Abra a pasta raiz do projeto no VS Code.
2. Quando solicitado, clique em **Reopen in Container** (ou via menu `Ctrl+Shift+P` -> `Dev Containers: Reopen in Container`).
3. O Dev Container iniciará automaticamente os serviços do Docker Compose (PostgreSQL, Redis, RabbitMQ).
4. No terminal do Dev Container na raiz, execute o comando para subir ambos os apps simultaneamente:
   ```bash
   npm run dev
   ```

#### Método B: Execução Manual (No Host/Máquina Física)
1. Suba os serviços auxiliares na raiz do projeto:
   ```bash
   docker compose up -d
   ```
2. Configure as variáveis de ambiente copiando o `.env.example` para `.env` na raiz.
3. Se necessário, sincronize o schema do banco rodando o prisma de dentro do workspace do backend:
   ```bash
   npx prisma db push backend
   ```
4. Execute o comando para subir os apps na raiz:
   ```bash
   npm run dev
   ```
5. Execute o comando para incluir as seed's (dados iniciais do banco):
   ```bash
   npx prisma db seed
   ```
---

### Comandos do Monorepo (NPM Workspaces)

Todos os comandos abaixo devem ser rodados a partir da **raiz do projeto**:

| Comando | Descrição |
|---|---|
| `npm run dev` | Inicia o Backend (NestJS watch) e o Frontend Web (Vite) de forma paralela no Dev Container. |
| `npm run dev:all` | Inicia o Backend, Frontend Web e Frontend Mobile em paralelo no host físico. |
| `npm run dev:backend` | Inicia apenas o servidor do Backend. |
| `npm run dev:frontend` | Inicia apenas o servidor do Frontend Web. |
| `npm run dev:mobile` | Inicia apenas o servidor do Frontend Mobile. |
| `npm run build` | Compila o Backend e o Frontend Web para produção de forma sequencial. |
| `npm run build:backend` | Compila o Backend individualmente. |
| `npm run build:frontend` | Compila o Frontend Web individualmente. |
| `npm run build:mobile` | Compila o Frontend Mobile individualmente. |
| `npm run lint` | Executa o linter (ESLint) em todos os workspaces (backend, frontend e mobile). |
| `npm run prisma:migrate` | Cria e aplica migrações do Prisma no banco local. |
| `npm run prisma:generate` | Gera o cliente do Prisma Client atualizado. |
| `npm run prisma:studio` | Abre a interface web do Prisma Studio para ver/editar dados do banco. |
| `npm run prisma:seed` | Executa o script de dados iniciais (seed) no banco local. |
| `npm run prisma:deploy` | Aplica migrações pendentes em ambiente de produção (seguro). |


---

### Simulador de Autenticação (Offline)

Durante o desenvolvimento local, você não precisa de uma conexão ativa com o Supabase na nuvem. O backend conta com um simulador local de JWT:
* Chame o endpoint `POST http://localhost:3000/api/auth/simulate` com um JSON no body contendo `{ "email": "dev@smiletech.com", "name": "Dev", "role": "DENTIST" }`.
* Exemplo de comando `curl` para gerar o token:
  ```bash
  curl -s -X POST http://localhost:3000/api/auth/simulate \
    -H "Content-Type: application/json" \
    -d '{"email": "dev@smiletech.com", "name": "Dr. Cassio Fiuza", "role": "DENTIST"}'
  ```
* A API retornará um token JWT simulado assinado com a sua chave local do `.env` (`SUPABASE_JWT_SECRET`).
* Use esse token no cabeçalho `Authorization: Bearer <token>` para acessar as rotas protegidas (exemplo com `GET /api/auth/me`):
  ```bash
  curl -s -X GET http://localhost:3000/api/auth/me \
    -H "Authorization: Bearer <SEU_TOKEN_AQUI>"
  ```

---

## Gestão do Banco de Dados (Prisma)

A gestão do banco de dados PostgreSQL é realizada por meio do **Prisma ORM**. Abaixo estão descritos os fluxos ideais e dicas de gerenciamento para evitar erros de consistência ou perda de dados.

Todos os comandos do Prisma listados abaixo devem ser executados diretamente da **raiz do projeto**, aproveitando a estrutura de workspaces do npm.

### 🛠️ Ambiente de Desenvolvimento (Dev)

No desenvolvimento local, o foco é ter agilidade para testar novas modelagens e atualizar o schema.

1. **Alteração do Schema**:
   Sempre que modificar o arquivo [schema.prisma](file:///home/cassiofiuza/Projetos/smiletech/backend/prisma/schema.prisma), gere e aplique a migração local rodando o seguinte comando na raiz:
   ```bash
   npm run prisma:migrate -- --name <nome_da_sua_migracao>
   ```
   *(O `--` é necessário para repassar o argumento `--name` para o script do Prisma).*

2. **Gerar o Cliente Prisma**:
   Para atualizar o Prisma Client gerado no seu `node_modules` local após qualquer alteração de schema:
   ```bash
   npm run prisma:generate
   ```

3. **Visualizar Dados (Prisma Studio)**:
   Para abrir o visualizador interativo de tabelas do banco de dados no seu navegador:
   ```bash
   npm run prisma:studio
   ```

4. **Popular o Banco Manualmente (Seed)**:
   Para popular o banco com dados de teste iniciais definidos em `seed.ts` sem resetar as tabelas:
   ```bash
   npm run prisma:seed
   ```

5. **⚠️ Dica de Resolução de Problemas (`P3015`)**:
   Se ocorrer um erro indicando que o arquivo `migration.sql` não pôde ser encontrado (`P3015`), verifique se há pastas vazias em `backend/prisma/migrations/`. Se houver, apague a pasta vazia e execute o comando abaixo na raiz para sincronizar:
   ```bash
   npm run prisma:migrate
   ```

---

### 🚀 Ambiente de Produção (Prod)

Em ambiente de produção, **segurança e persistência de dados são prioridades absolutas**.

> [!CAUTION]
> **NUNCA** execute `npm run prisma:migrate` em produção. Esse comando é voltado para desenvolvimento e pode apagar/resetar tabelas de forma destrutiva para forçar modificações.

1. **Deploy Seguro de Migrações**:
   Para aplicar novas migrações que já foram criadas e testadas localmente (armazenadas na pasta `prisma/migrations/`), utilize o comando seguro a partir da raiz:
   ```bash
   npm run prisma:deploy
   ```
   *Este comando apenas aplica as migrations pendentes de forma incremental e segura, sem risco de apagar seus dados de produção.*

2. **Gestão de Seeds em Produção**:
   * O arquivo de seed de desenvolvimento ([seed.ts](file:///home/cassiofiuza/Projetos/smiletech/backend/prisma/seed.ts)) utiliza comandos destrutivos como `.deleteMany()` e cria dados de teste de forma estática. Não execute o seed de desenvolvimento em produção.
   * Se precisar carregar dados estáticos indispensáveis para o sistema (ex: perfis de usuário padrão, tipos de procedimentos básicos), crie migrações de dados baseadas em comandos de `upsert` (insere se não existe, atualiza se necessário) ou scripts independentes de provisionamento.

3. **Backup Pré-Deploy**:
   * Crie o hábito de rodar um dump de backup do banco de dados PostgreSQL antes de executar qualquer comando de deploy de migrações (`npx prisma migrate deploy`).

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
