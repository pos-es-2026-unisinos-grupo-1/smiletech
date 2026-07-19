# SmileTech - Sistema de Gestão para Clínicas Odontológicas

Sistema completo para gestão de clínicas odontológicas, arquitetado como **monorepo NPM Workspaces** com backend em NestJS, frontend web em React e aplicativo mobile em Ionic/Capacitor.

---

## Desenvolvimento Local

Esta seção descreve os passos necessários para configurar e rodar o ambiente de desenvolvimento do SmileTech.

### Pré-requisitos

* **Docker** & **Docker Compose** instalados na máquina física.
* **VS Code** com a extensão **Dev Containers** (altamente recomendado para backend + frontend).
* **Android Studio** instalado (para desenvolvimento mobile).
* *Caso não utilize Dev Container*: Node.js `v22+` e npm `10+` instalados no host.

---

### Passo 1: Variáveis de Ambiente

Copie o arquivo `.env.example` (ou edite o `.env` existente) na raiz do projeto:

```env
# Banco de dados
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/smiletech?schema=public"

# JWT — TROQUE ESTE VALOR antes de qualquer deploy!
JWT_SECRET=troque-por-uma-chave-forte-e-aleatoria

# Backend
PORT=3000
API_PREFIX=api

# Frontend (consumido pelo Vite)
VITE_API_URL=http://localhost:3000/api

# E-mail local (Mailpit)
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_USER=""
SMTP_PASS=""
FRONTEND_URL=http://localhost:5173
```

> [!CAUTION]
> **Nunca** faça deploy com `JWT_SECRET` contendo valores de placeholder. Gere uma chave forte com: `openssl rand -hex 64`

---

### Passo 2: Instalar Dependências

Na raiz do projeto, instale as dependências de todos os workspaces de uma vez:

```bash
npm install
```

---

### Passo 3: Subir os Serviços de Infraestrutura

```bash
docker compose up -d
```

Isso iniciará os serviços auxiliares:

| Serviço | Porta | Uso |
|---|---|---|
| PostgreSQL | `5432` | Banco de dados principal |
| Redis | `6379` | Reservado para cache futuro |
| RabbitMQ | `5672` / `15672` | Reservado para mensageria futura |
| Mailpit (SMTP local) | `1025` (SMTP) / `8025` (UI) | Captura de e-mails em desenvolvimento |

---

### Passo 4: Sincronizar o Banco de Dados

Aplique as migrations e gere o Prisma Client:

```bash
npm run prisma:migrate
npm run prisma:generate
```

Opcionalmente, popule o banco com dados de teste:

```bash
npm run prisma:seed
```

---

### Passo 5: Executar o Projeto

#### Método A: Usando VS Code Dev Container (Recomendado para backend + frontend)

1. Abra a pasta raiz do projeto no VS Code.
2. Quando solicitado, clique em **Reopen in Container** (ou `Ctrl+Shift+P` → `Dev Containers: Reopen in Container`).
3. O Dev Container iniciará automaticamente os serviços do Docker Compose.
4. No terminal do Dev Container, execute:
   ```bash
   npm run dev
   ```
   Isso inicia o backend (porta `3000`) e o frontend web (porta `5173`) simultaneamente.

#### Método B: Execução no Host (para incluir o Mobile)

Com os serviços Docker já rodando (Passo 3):

```bash
# Sobe backend + frontend + mobile
npm run dev:all
```

Para o **Android Studio**, abra diretamente a pasta `mobile/android/` (pasta do projeto Gradle).

---

### Guia do Aplicativo Mobile (Emulador & Debugging)

Esta seção detalha como compilar, rodar no emulador Android e debugar o aplicativo móvel do paciente (Ionic React + Capacitor).

#### 📱 1. Compilar e Gerar o APK no Emulador

Para rodar o app mobile no emulador Android via linha de comando:

```bash
# 1. Compila os assets do React/Vite no workspace mobile
npm run build -w mobile

# 2. Sincroniza os assets compilados com o projeto Android
npx cap sync android -w mobile

# 3. Compila o APK Debug no Gradle
cd mobile/android && ./gradlew assembleDebug

# 4. Instala o APK diretamente no emulador em execução
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

> **Nota (Android Studio):** Você também pode abrir a pasta `mobile/android/` diretamente no Android Studio e clicar no botão **Run (Shift+F10)** com o emulador selecionado.

---

#### 📷 2. Configurar a Câmera do Emulador (para Leitura de QR Code)

Para testar o escaneamento de QR Code no emulador, você pode transmitir a câmera do seu próprio computador (webcam) para o emulador:

1. No Android Studio, acesse o **Device Manager**.
2. Clique no ícone de lápis (*Edit*) do emulador em uso (ex: `Medium_Phone`) → **Show Advanced Settings**.
3. Na seção **Camera**, altere **Back Camera** de `VirtualScene` para **`Webcam0`**.
4. Reinicie o emulador. A câmera traseira do emulador utilizará a webcam física do seu notebook/PC, permitindo que você aponte um QR Code na frente da webcam!

> **Alternativa (Virtual Scene):** Se mantiver a câmera em `VirtualScene`, abra a câmera dentro do app e mantenha pressionada a tecla `Shift` + mova o mouse (ou teclas `W`, `A`, `S`, `D`) para girar a visão 3D até a parede com a imagem virtual do QR Code.

---

#### 🐛 3. Como Debugar e Visualizar os Logs

##### Método A: Chrome DevTools Inspect (Recomendado ⭐)

Como o app roda dentro de um WebView Android, o Google Chrome permite inspecionar logs do `console.log`, erros de JS e requisições HTTP em tempo real:

1. Abra o **Google Chrome** no seu computador.
2. Acesse o endereço:
   ```text
   chrome://inspect/#devices
   ```
3. Na seção **Remote Target**, localize o emulador (`emulator-5554`) e o processo do aplicativo (`ionic-app-base` ou `SmileTech`).
4. Clique em **Inspect**.
5. Uma janela do DevTools se abrirá:
   - **Aba Console**: exibe logs de JavaScript, scanner nativo e erros em tempo real.
   - **Aba Network**: monitora chamadas HTTP enviadas às APIs do BFF.

##### Método B: Terminal com `adb logcat` (Logs Nativos do Android)

Para visualizar permissões do sistema Android, logs nativos da câmera ou erros de compilação/WebView:

```bash
# Ver apenas erros nativos do aplicativo:
adb logcat *:E

# Ver logs do WebView/Chromium:
adb logcat -s chromium

# Limpar buffer e acompanhar logs em tempo real:
adb logcat -c && adb logcat | grep -i "chromium\|camera\|smiletech"
```

---

### Comandos do Monorepo (NPM Workspaces)

Todos os comandos abaixo devem ser executados na **raiz do projeto**:

#### Execução

| Comando | Descrição |
|---|---|
| `npm run dev` | Inicia Backend + Frontend Web (Dev Container) |
| `npm run dev:all` | Inicia Backend + Frontend Web + Mobile (host) |
| `npm run dev:backend` | Inicia apenas o Backend (NestJS watch) |
| `npm run dev:frontend` | Inicia apenas o Frontend Web (Vite) |
| `npm run dev:mobile` | Inicia apenas o Frontend Mobile (Vite/Ionic) |

#### Build

| Comando | Descrição |
|---|---|
| `npm run build` | Compila Backend + Frontend Web para produção |
| `npm run build:backend` | Compila apenas o Backend |
| `npm run build:frontend` | Compila apenas o Frontend Web |
| `npm run build:mobile` | Compila apenas o Mobile (gera `dist/` para Capacitor) |

#### Qualidade

| Comando | Descrição |
|---|---|
| `npm run lint` | Executa ESLint em todos os workspaces |

#### Banco de Dados (Prisma)

| Comando | Descrição |
|---|---|
| `npm run prisma:migrate` | Cria e aplica migrations (desenvolvimento) |
| `npm run prisma:generate` | Gera o Prisma Client |
| `npm run prisma:studio` | Abre a interface visual do Prisma Studio |
| `npm run prisma:seed` | Popula o banco com dados de teste |
| `npm run prisma:deploy` | Aplica migrations em produção (seguro) |

---

### Simulador de Login (Desenvolvimento)

O backend expõe um endpoint especial para simular autenticação **sem precisar de credenciais reais** no banco:

```bash
curl -s -X POST http://localhost:3000/api/auth/simulate \
  -H "Content-Type: application/json" \
  -d '{"email": "dev@smiletech.com", "name": "Dr. Dev", "role": "DENTIST"}'
```

A resposta retornará um `token` JWT. Use-o para autenticar requests protegidos:

```bash
curl -s -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer <SEU_TOKEN_AQUI>"
```

> [!NOTE]
> Este endpoint (`/auth/simulate`) existe **apenas para desenvolvimento**. Ele gera tokens assinados com o `JWT_SECRET` local. Deve ser removido ou bloqueado em ambientes de produção.

---

## Gestão do Banco de Dados (Prisma)

Todos os comandos do Prisma podem ser executados diretamente da **raiz do projeto**.

### 🛠️ Ambiente de Desenvolvimento

1. **Criar/Aplicar Migrations** (após alterar o [schema.prisma](file:///home/cassiofiuza/Projetos/smiletech/backend/prisma/schema.prisma)):
   ```bash
   npm run prisma:migrate -- --name <nome_da_migracao>
   ```
   *(O `--` é necessário para repassar o argumento `--name` para o script).*

2. **Gerar o Prisma Client** (após qualquer alteração no schema):
   ```bash
   npm run prisma:generate
   ```

3. **Abrir o Prisma Studio** (interface visual para inspecionar o banco):
   ```bash
   npm run prisma:studio
   ```

4. **Executar Seed** (popular com dados de teste sem resetar as tabelas):
   ```bash
   npm run prisma:seed
   ```

5. **⚠️ Resolução de Erro `P3015`**: Se aparecer erro de `migration.sql` não encontrado, verifique se há pastas vazias em `backend/prisma/migrations/`. Apague a pasta vazia e execute:
   ```bash
   npm run prisma:migrate
   ```

---

### 🚀 Ambiente de Produção

> [!CAUTION]
> **NUNCA** execute `npm run prisma:migrate` em produção. Esse comando é para desenvolvimento e pode ser destrutivo. Use apenas `npm run prisma:deploy`.

1. **Aplicar Migrations em Produção**:
   ```bash
   npm run prisma:deploy
   ```
   Este comando aplica apenas as migrations pendentes de forma incremental e segura.

2. **Seeds em Produção**: O arquivo [seed.ts](file:///home/cassiofiuza/Projetos/smiletech/backend/prisma/seed.ts) usa `.deleteMany()` e é destrutivo. **Não execute em produção**. Para dados iniciais obrigatórios, crie migrations de dados com `upsert`.

3. **Backup Pré-Deploy**: Faça um dump do PostgreSQL antes de aplicar migrations em produção.

---

## Estrutura do Projeto

```text
smiletech/                    ← Raiz do monorepo (NPM Workspaces)
├── backend/                  ← API NestJS 11
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/         ← Autenticação JWT local + OTP paciente + biometria
│   │   │   ├── appointments/ ← Agendamentos, calendário, fila de atendimento
│   │   │   ├── bff/          ← Backend for Frontend (app mobile do paciente)
│   │   │   ├── clinics/      ← Gestão de clínicas e registro de nova clínica
│   │   │   ├── dashboard/    ← Indicadores e resumo executivo
│   │   │   ├── financial/    ← Cobranças (invoices), despesas e indicadores financeiros
│   │   │   ├── mail/         ← Envio de e-mails via SMTP (Nodemailer)
│   │   │   ├── patients/     ← Cadastro de pacientes, anamnese PDF e documentos
│   │   │   ├── schedule-blocks/ ← Bloqueios de agenda por dentista
│   │   │   ├── schedules/    ← Grade de horários dos dentistas
│   │   │   └── users/        ← Gestão de usuários internos (ADMIN/DENTIST/RECEPTIONIST)
│   │   ├── common/
│   │   │   ├── decorators/   ← @GetUser()
│   │   │   ├── guards/       ← ClinicActiveGuard (global)
│   │   │   └── utils/        ← crypto.ts (PBKDF2), cpf.ts
│   │   ├── prisma/           ← PrismaModule + PrismaService
│   │   ├── app.module.ts
│   │   ├── app.controller.ts ← GET /, GET auth/me, POST auth/simulate (dev only)
│   │   └── main.ts
│   └── prisma/
│       ├── schema.prisma     ← 14 models (ver seção Arquitetura de Dados)
│       ├── migrations/
│       └── seed.ts
│
├── frontend/                 ← App Web React 19 + Vite + Tailwind CSS 4
│   └── src/
│       ├── components/
│       │   ├── appointments/ ← Lista, Calendário, Fila de atendimento
│       │   ├── auth/         ← Login, ForgotPassword, ResetPassword, RegisterClinic
│       │   ├── dashboard/    ← Dashboard executivo
│       │   ├── financial/    ← Visão geral financeira
│       │   ├── layout/       ← DashboardLayout (sidebar + header)
│       │   ├── patients/     ← Lista e Detalhes do paciente
│       │   ├── settings/     ← Clínica, Usuários, Horários, Clínicas
│       │   ├── ui/           ← Componentes base (ShadCN UI)
│       │   └── users/        ← Gestão de usuários
│       ├── contexts/         ← ApiContext (base URL)
│       ├── lib/              ← utils (clsx/tailwind-merge)
│       ├── router.tsx        ← Todas as rotas (TanStack Router)
│       └── main.tsx          ← Interceptor global de fetch para 401
│
├── mobile/                   ← App Mobile Ionic React + Capacitor 8
│   ├── src/
│   │   ├── pages/            ← Telas do app
│   │   ├── components/       ← Componentes Ionic
│   │   ├── contexts/         ← Contextos React
│   │   └── utils/            ← Utilitários
│   ├── android/              ← Projeto Gradle (abrir no Android Studio)
│   ├── ios/                  ← Projeto Xcode
│   └── capacitor.config.ts   ← appId: com.smiletech.app
│
├── docker-compose.yml        ← PostgreSQL, Redis, RabbitMQ, Mailpit
├── package.json              ← Scripts do monorepo + workspaces
└── .env                      ← Variáveis de ambiente (não commitado)
```

---

## Arquitetura de Dados (Prisma Schema)

O banco de dados tem **14 models** em PostgreSQL:

| Model | Descrição |
|---|---|
| `Clinic` | Clínica odontológica com dados cadastrais e geolocalização |
| `User` | Usuário interno (ADMIN, DENTIST, RECEPTIONIST) com senha em hash PBKDF2 |
| `LoginAttempt` | Registro de tentativas de login (bloqueio automático após 5 falhas em 30min) |
| `PasswordRecoveryToken` | Tokens de recuperação de senha com expiração |
| `Patient` | Paciente com dados pessoais, endereço e suporte a login biométrico |
| `PatientOtp` | Códigos OTP de 6 dígitos para login de pacientes via e-mail |
| `DentistSchedule` | Grade semanal de horários por dentista/dia da semana |
| `ScheduleBlock` | Bloqueios de agenda (folgas, feriados, ausências) |
| `Appointment` | Agendamento com status, notas clínicas e check-in |
| `AppointmentNotification` | Fila de notificações para o app do paciente |
| `Invoice` | Cobrança do paciente (Pix, Boleto, Cartão, Dinheiro) em centavos |
| `Expense` | Despesa operacional da clínica por categoria |
| `Anamnese` | Upload de PDF de anamnese do paciente |
| `Document` | Upload de documentos e exames (EXAME, RADIOGRAFIA, etc.) |

---

## Stack Tecnológica

### Backend

| Tecnologia | Versão | Finalidade |
|---|---|---|
| Node.js | 22+ | Runtime |
| NestJS | 11 | Framework principal |
| TypeScript | 5.7+ | Linguagem |
| Prisma ORM | 6.x | ORM + migrations |
| PostgreSQL | 16 | Banco de dados |
| Passport.js / passport-jwt | — | Autenticação JWT |
| Nodemailer | 9+ | Envio de e-mails (SMTP) |
| jsonwebtoken | 9+ | Geração/validação de tokens |
| Redis | 7 (infra) | Reservado (cache futuro) |
| RabbitMQ | 3 (infra) | Reservado (mensageria futura) |

> [!NOTE]
> Redis e RabbitMQ estão presentes no `docker-compose.yml` como infraestrutura provisionada, mas ainda **não possuem integração implementada** no código do backend. São reservados para fases futuras.

### Frontend Web

| Tecnologia | Versão | Finalidade |
|---|---|---|
| React | 19 | UI Framework |
| TypeScript | 6.0 | Linguagem |
| Vite | 8+ | Build tool |
| Tailwind CSS | 4.x | Estilização |
| TanStack Router | 1.x | Roteamento |
| ShadCN UI / Radix UI | — | Componentes base |
| Lucide React | 1.x | Ícones |

### Mobile

| Tecnologia | Versão | Finalidade |
|---|---|---|
| Ionic React | 8.x | Framework UI Mobile |
| Capacitor | 8.x | Bridge nativo (iOS/Android) |
| React Router | v5 | Roteamento |
| Vite | 5+ | Build tool |
| TypeScript | 5.9 | Linguagem |

---

## Segurança e Autenticação

O sistema utiliza **JWT local** (sem dependência de serviços externos):

* **Autenticação interna** (ADMIN, DENTIST, RECEPTIONIST): E-mail + senha com hash PBKDF2. Token JWT assinado com `JWT_SECRET`.
* **Autenticação do paciente**: OTP de 6 dígitos por e-mail (validade de 10min, cooldown de 60s entre envios). Suporte opcional a **login biométrico** via ECDSA (chave pública registrada no dispositivo).
* **Bloqueio automático**: Conta bloqueada temporariamente após 5 tentativas de login falhadas em 30 minutos.
* **Multi-tenant**: Cada requisição é validada com a `clinicId` embutida no JWT. O guard global `ClinicActiveGuard` impede acesso a clínicas inativas.
* **RBAC**: Controle de acesso por roles (`ADMIN`, `DENTIST`, `RECEPTIONIST`, `PATIENT`) com guards específicos por endpoint.
* **Recuperação de senha**: Fluxo completo via e-mail com token de uso único e expiração.
* **Multi-clínica**: Usuários podem ter acesso a múltiplas clínicas e alternar entre elas via `POST /api/auth/switch-clinic`.

---

## Endpoints da API

A API é servida em `http://localhost:3000/api`. Todos os endpoints (exceto os de autenticação e cadastro de clínica) exigem o header:

```
Authorization: Bearer <token>
```

### Autenticação (`/api/auth`)

```http
POST   /auth/login                      # Login com e-mail + senha
POST   /auth/logout                     # Logout (JWT stateless, limpa sessão)
POST   /auth/recover-password           # Solicita link de recuperação de senha
POST   /auth/reset-password             # Redefine senha com token
POST   /auth/switch-clinic              # Troca de clínica ativa (novo JWT)
POST   /auth/patient/otp                # Envia OTP por e-mail para paciente
POST   /auth/patient/verify             # Verifica OTP e retorna JWT de paciente
POST   /auth/patient/biometric/challenge # Retorna desafio para login biométrico
POST   /auth/patient/biometric/login    # Login biométrico com assinatura ECDSA
POST   /auth/simulate                   # [DEV ONLY] Gera token simulado
GET    /auth/me                         # Retorna dados do usuário autenticado
```

### Pacientes (`/api/patients`)

```http
GET    /patients                        # Lista pacientes da clínica (com busca)
POST   /patients                        # Cadastra novo paciente
GET    /patients/:id                    # Busca paciente por ID
PUT    /patients/:id                    # Atualiza dados do paciente
DELETE /patients/:id                    # Remove paciente
POST   /patients/:id/anamnese           # Upload de PDF de anamnese (ADMIN/DENTIST)
POST   /patients/:id/documents          # Upload de exame ou documento
DELETE /patients/:id/documents/:docId  # Remove documento
GET    /patients/:id/files/:type/:fileId # Download seguro de arquivo
```

### Agendamentos (`/api/appointments`)

```http
GET    /appointments                    # Lista agendamentos (com filtros)
POST   /appointments                    # Cria agendamento
GET    /appointments/:id                # Busca agendamento por ID
PUT    /appointments/:id                # Reagenda (altera data/horário)
PATCH  /appointments/:id/cancel         # Cancela agendamento
PATCH  /appointments/:id/call           # Chama paciente para atendimento
PATCH  /appointments/:id/conclude       # Conclui atendimento (com notas de sessão)
POST   /appointments/:id/notification   # Envia notificação ao app do paciente
GET    /appointments/calendar           # Visão de calendário
GET    /appointments/dentists           # Lista dentistas disponíveis
GET    /appointments/available-slots    # Horários disponíveis por dentista/data
GET    /appointments/queue              # Fila de atendimento do dia
```

### Usuários (`/api/users`)

```http
GET    /users                           # Lista usuários da clínica (ADMIN)
POST   /users                           # Cria usuário (ADMIN)
PUT    /users/:id                       # Atualiza usuário
PATCH  /users/:id/toggle                # Ativa/desativa usuário (ADMIN)
```

### Clínicas (`/api/clinics`)

```http
POST   /clinics/register                # Cadastro público de nova clínica + admin
POST   /clinics                         # Cria clínica adicional (ADMIN)
GET    /clinics                         # Lista clínicas acessíveis ao usuário
GET    /clinics/me                      # Dados da clínica ativa
PUT    /clinics/me                      # Atualiza clínica ativa (ADMIN)
PUT    /clinics/:id                     # Atualiza clínica por ID (ADMIN)
POST   /clinics/me/deactivate           # Desativa clínica ativa (ADMIN)
POST   /clinics/me/activate             # Ativa clínica ativa (ADMIN)
POST   /clinics/:id/deactivate          # Desativa clínica por ID (ADMIN)
POST   /clinics/:id/activate            # Ativa clínica por ID (ADMIN)
```

### Grade de Horários (`/api/schedules`)

```http
GET    /schedules/dentists              # Lista dentistas (ADMIN/RECEPTIONIST)
GET    /schedules/:dentistId            # Grade semanal de um dentista
PUT    /schedules/:dentistId            # Define/atualiza grade semanal (ADMIN/DENTIST)
```

### Bloqueios de Agenda (`/api/schedule-blocks`)

```http
GET    /schedule-blocks                 # Lista bloqueios
POST   /schedule-blocks                 # Cria bloqueio (ausência, folga)
DELETE /schedule-blocks/:id             # Remove bloqueio
```

### Financeiro (`/api/invoices` e `/api/expenses`)

```http
GET    /invoices                        # Lista cobranças (com filtros de status/busca)
POST   /invoices                        # Cria cobrança
PATCH  /invoices/:id                    # Atualiza cobrança
PATCH  /invoices/:id/pay                # Registra pagamento
POST   /invoices/:id/resend-email       # Reenvia e-mail de cobrança ao paciente
GET    /expenses                        # Lista despesas
POST   /expenses                        # Registra despesa
GET    /expenses/categories             # Lista categorias de despesas
GET    /financial/summary               # Resumo financeiro (indicadores + gráfico)
GET    /financial/indicators            # Indicadores econômicos via BrasilAPI
```

### Dashboard (`/api/dashboard`)

```http
GET    /dashboard/summary               # Resumo executivo (indicadores por role)
```

### BFF Mobile do Paciente (`/api/v1/bff`)

```http
GET    /v1/bff/profile                  # Perfil do paciente
GET    /v1/bff/agenda                   # Agendamentos do paciente
GET    /v1/bff/agenda/dentistas         # Dentistas disponíveis
GET    /v1/bff/agenda/slots             # Horários disponíveis
POST   /v1/bff/agenda                   # Agendamento pelo paciente
GET    /v1/bff/agenda/:id               # Detalhe de agendamento
GET    /v1/bff/notifications            # Notificações pendentes
POST   /v1/bff/notifications/:id/consume # Consome notificação
GET    /v1/bff/financeiro               # Cobranças do paciente
GET    /v1/bff/documentos               # Documentos do paciente
POST   /v1/bff/checkin                  # Check-in por proximidade ou QR
POST   /v1/bff/biometrics/register      # Registra chave biométrica
```

---

## Roadmap

### MVP (Escopo Ativo — Em Desenvolvimento)

* **Autenticação e Segurança**: Login, logout, recuperação/redefinição de senha, bloqueio por tentativas, multi-clínica, RBAC por roles.
* **Gestão de Pacientes**: Cadastro, busca, ficha clínica, upload de **Anamnese (PDF)** e documentos/exames.
* **Agenda Inteligente**: Grade de horários por dentista, bloqueios, agendamento/reagendamento/cancelamento, fila de atendimento com check-in.
* **Prontuário Clínico**: Notas de sessão por atendimento (campo `sessionNotes`).
* **Financeiro Básico**: Cobranças (Pix/Boleto/Cartão/Dinheiro), despesas por categoria, reenvio de e-mail de cobrança, indicadores financeiros.
* **Dashboard**: Resumo executivo com indicadores por role (ADMIN/DENTIST/RECEPTIONIST).
* **App Mobile do Paciente (BFF)**: Login por OTP e biometria, agendamento próprio, visualização de agenda, documentos, cobranças e notificações push.

### Fase 2 (Expansões)

* **Multiunidades**: Gestão hierárquica de filiais sob o mesmo tenant.
* **Controle de Estoque**: Insumos, materiais, lotes e validade.
* **Controle Protético**: Rastreamento de ordens para laboratórios externos.
* **Integração WhatsApp**: Lembretes e confirmações automáticas.
* **Uso de Redis**: Cache de sessões, rate limiting avançado.
* **Uso de RabbitMQ**: Filas de notificações e processamento assíncrono.

### Fase 3 (Maturação)

* **Business Intelligence**: Dashboards profundos, projeções de DRE.
* **Odontograma Digital**: Mapa interativo dos dentes com histórico visual.
* **Prescrições Digitais**: Receituário com assinatura digital (e-CPF/ICP-Brasil).
* **Termos de Consentimento**: Assinatura eletrônica e armazenamento automático.
* **Automações de Marketing**: Reengajamento de pacientes inativos.

---

## Funcionalidades

### Para Dentistas e Equipe

* Cadastro e busca de pacientes
* Histórico clínico e notas de sessão
* Agenda inteligente com detecção de conflitos
* Calendário visual de agendamentos
* Fila de atendimento com check-in por QR/proximidade
* Upload de anamnese em PDF e documentos de exames
* Cobranças e controle financeiro

### Para Proprietários e Gestores

* Dashboard executivo com KPIs em tempo real
* Indicadores financeiros e econômicos (BrasilAPI)
* Gestão de usuários e permissões (RBAC)
* Gestão de múltiplas clínicas
* Controle de despesas operacionais por categoria

### Para Pacientes (App Mobile)

* Login por OTP (e-mail) ou biometria (ECDSA)
* Visualização e agendamento de consultas
* Check-in por geolocalização ou QR Code
* Acesso a documentos e exames
* Visualização de cobranças
* Notificações de chamada para atendimento

---

# Licença

Proprietário — SmileTech

Todos os direitos reservados.
