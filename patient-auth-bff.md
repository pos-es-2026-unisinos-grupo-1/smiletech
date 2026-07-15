# Plano de Implementação: Autenticação de Pacientes e BFF

## Objetivo
Implementar autenticação via OTP (por e-mail) para pacientes com sessão de 2 dias, isolar as APIs administrativas existentes para que pacientes não as acessem, criar os endpoints segmentados do BFF `/v1/bff` e integrá-los ao aplicativo móvel Ionic React.

---

## Tarefas

### Fase 1: Banco de Dados e Infraestrutura de E-mail
- [x] **Tarefa 1.1**: Adicionar o modelo `PatientOtp` no [schema.prisma](file:///home/cassiofiuza/Projetos/smiletech/backend/prisma/schema.prisma) → Verificar: Rodar migrate dev no dev container e ver se a tabela é criada.
- [x] **Tarefa 1.2**: Implementar o método `sendOtpEmail` no [mail.service.ts](file:///home/cassiofiuza/Projetos/smiletech/backend/src/modules/mail/mail.service.ts) → Verificar: Chamar o serviço com um e-mail de teste e validar no Mailpit.

### Fase 2: Autenticação no Backend (Segurança e Isolamento)
- [x] **Tarefa 2.1**: Criar o decorator `@AllowPatient()` para marcar rotas acessíveis por pacientes.
- [x] **Tarefa 2.2**: Atualizar o [jwt.strategy.ts](file:///home/cassiofiuza/Projetos/smiletech/backend/src/modules/auth/jwt.strategy.ts) para validar o token no banco de pacientes se `payload.role === 'PATIENT'`.
- [x] **Tarefa 2.3**: Modificar o [jwt-auth.guard.ts](file:///home/cassiofiuza/Projetos/smiletech/backend/src/modules/auth/guards/jwt-auth.guard.ts) para recusar o papel `PATIENT` por padrão, exceto se a rota possuir o decorator `@AllowPatient()`.
- [x] **Tarefa 2.4**: Criar endpoints `POST /auth/patient/otp` e `POST /auth/patient/verify` no [auth.controller.ts](file:///home/cassiofiuza/Projetos/smiletech/backend/src/modules/auth/auth.controller.ts) com limite de 5 tentativas e validade de 10 minutos.

### Fase 3: Endpoints BFF no Backend
- [x] **Tarefa 3.1**: Criar o `BffModule` (`BffController` e `BffService`) mapeando os quatro endpoints segmentados:
  - `GET /api/v1/bff/profile`
  - `GET /api/v1/bff/agenda`
  - `GET /api/v1/bff/financeiro`
  - `GET /api/v1/bff/documentos` (retornando `{ documents: [...], anamneses: [...] }`)
- [x] **Tarefa 3.2**: Registrar o `BffModule` no [app.module.ts](file:///home/cassiofiuza/Projetos/smiletech/backend/src/app.module.ts).

### Fase 4: Integração no App Mobile
- [x] **Tarefa 4.1**: Criar o arquivo [mobile/.env](file:///home/cassiofiuza/Projetos/smiletech/mobile/.env) com `VITE_API_URL=http://localhost:3000/api`.
- [x] **Tarefa 4.2**: Atualizar o [AuthContext.tsx](file:///home/cassiofiuza/Projetos/smiletech/mobile/src/contexts/AuthContext.tsx) para realizar chamadas reais de OTP/Verify e armazenar o JWT de forma segura.
- [x] **Tarefa 4.3**: Integrar os componentes de página ([Agenda.tsx](file:///home/cassiofiuza/Projetos/smiletech/mobile/src/pages/Agenda/Agenda.tsx), [Financeiro.tsx](file:///home/cassiofiuza/Projetos/smiletech/mobile/src/pages/Financeiro/Financeiro.tsx) e [Profile.tsx](file:///home/cassiofiuza/Projetos/smiletech/mobile/src/pages/Profile/Profile.tsx)) para consumir os endpoints do BFF.

### Fase 5: Verificação Geral
- [x] **Tarefa 5.1**: Rodar os testes automatizados do backend (`npm test -w backend`).
- [x] **Tarefa 5.2**: Testar o fluxo de login completo no app móvel e validar a expiração e persistência do token.

---

## Critérios de Aceitação
- [x] O paciente consegue solicitar código OTP por e-mail e fazer login digitando o código de 6 dígitos no app.
- [x] O token JWT de paciente expira em 2 dias e é salvo de forma segura no dispositivo.
- [x] O token de paciente recebe erro HTTP 403 (Forbidden) ao tentar acessar rotas da clínica comuns (ex: `/api/users`, `/api/patients`).
- [x] As telas de agenda, financeiro, dados pessoais e documentos mostram dados reais retornados pelo BFF e não mais dados mockados.

