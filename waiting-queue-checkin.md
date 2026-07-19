# Plano de Implementação: Check-in por Geofencing, QR Code e Fila de Atendimento

## Objetivo
Implementar check-in de pacientes por aproximação (Geofencing) e QR Code, encaminhando o paciente para uma fila de atendimento organizada por ordem de chegada. No painel administrativo (Staff), criar a tela de fila de atendimento, permitindo chamar o paciente (mudando para "Em atendimento") e concluir a consulta salvando observações clínicas.

---

## Tarefas

### Fase 1: Atualização de Banco de Dados
- [x] **Tarefa 1.1**: Adicionar os campos `latitude` (Float?) e `longitude` (Float?) no modelo `Clinic` em [schema.prisma](file:///home/cassiofiuza/Projetos/smiletech/backend/prisma/schema.prisma) → Verificar: Executar migration e validar novas colunas.
- [x] **Tarefa 1.2**: Adicionar o campo `sessionNotes` (String?) no modelo `Appointment` em [schema.prisma](file:///home/cassiofiuza/Projetos/smiletech/backend/prisma/schema.prisma) → Verificar: Executar migration e validar nova coluna.

### Fase 2: Backend (BFF de Paciente e APIs da Fila)
- [x] **Tarefa 2.1**: Implementar o endpoint `POST /api/v1/bff/checkin` em [bff.controller.ts](file:///home/cassiofiuza/Projetos/smiletech/backend/src/modules/bff/bff.controller.ts) → Verificar: Calcular a fórmula Haversine para geofencing (100m) ou validar o QR Code `smiletech-checkin:{clinicId}`.
- [x] **Tarefa 2.2**: Criar rotas na API do staff para visualização e controle da fila de hoje em `AppointmentsController`:
  - `GET /api/appointments/queue`: Lista consultas do dia com status `WAITING` ou `IN_PROGRESS`, ordenadas por check-in.
  - `PATCH /api/appointments/:id/call`: Altera status da consulta para `IN_PROGRESS` (Em atendimento).
  - `PATCH /api/appointments/:id/conclude`: Altera status da consulta para `ATTENDED` (Concluída) e salva as observações no campo `sessionNotes`.

### Fase 3: App Móvel do Paciente (Ionic React)
- [x] **Tarefa 3.1**: Identificar consultas pré-agendadas do dia em [Agenda.tsx](file:///home/cassiofiuza/Projetos/smiletech/mobile/src/pages/Agenda/Agenda.tsx) e exibir botão "Fazer Check-in".
- [x] **Tarefa 3.2**: Criar modal/sheet de Check-in no app móvel com opções:
  - "Por Aproximação": Obtém coordenadas por Geolocation API e envia ao backend.
  - "Leitura de QR Code": Realiza a leitura e extração real do código `smiletech-checkin:{clinicId}` através da câmera do dispositivo (via `html5-qrcode`).

### Fase 4: Painel Administrativo (Staff Frontend)
- [x] **Tarefa 4.1**: Atualizar os formulários de cadastro e edição de clínicas ([ClinicSettings.tsx](file:///home/cassiofiuza/Projetos/smiletech/frontend/src/components/settings/ClinicSettings.tsx) e [ClinicsManagement.tsx](file:///home/cassiofiuza/Projetos/smiletech/frontend/src/components/settings/ClinicsManagement.tsx)) para incluir os inputs numéricos de Latitude e Longitude.
- [x] **Tarefa 4.2**: Criar a tela de Fila de Atendimento em `frontend/src/components/appointments/AppointmentQueue.tsx`, listando a fila e permitindo as ações de chamar ("Chamar para atendimento") e concluir ("Concluir atendimento") abrindo um modal para notas clínicas (`sessionNotes`).
- [x] **Tarefa 4.3**: Registrar a rota `/appointments/queue` em [router.tsx](file:///home/cassiofiuza/Projetos/smiletech/frontend/src/router.tsx) e adicionar o link no menu lateral de `DashboardLayout.tsx` (exposto em `AppSidebar.tsx`).

### Fase 5: Verificação
- [x] **Tarefa 5.1**: Rodar os testes do backend e garantir conformidade de tipos de compilação.
- [x] **Tarefa 5.2**: Testar o fluxo ponta a ponta (cadastro de coordenadas → check-in no app → chamada e conclusão na fila administrativa).

---

## Critérios de Aceitação
- [x] O app móvel restringe o check-in por aproximação se o paciente estiver a mais de 100 metros da clínica.
- [x] O check-in por QR Code funciona como fallback em caso de falta de coordenadas ou distância superior.
- [x] O paciente entra na fila de hoje e o painel administrativo exibe a fila ordenada.
- [x] O médico consegue chamar o paciente (muda para `IN_PROGRESS`) e finalizar o atendimento salvando as anotações (`sessionNotes`).
