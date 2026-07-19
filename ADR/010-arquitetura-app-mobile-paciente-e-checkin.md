# ADR 010: Arquitetura do Aplicativo Móvel do Paciente e Fluxos de Check-in (BFF & OTP)

## Status
**Aceito** (Alinhado com as especificidades do escopo do MVP do aplicativo móvel do paciente)

## Contexto
O ecossistema **SmileTech** original foi concebido com foco administrativo e clínico (Recepcionistas, Dentistas e Administradores). Com o objetivo de digitalizar a jornada do paciente e otimizar o fluxo de atendimento dentro das clínicas, surgiu a necessidade de desenvolver um **aplicativo móvel para o Paciente** (Ionic React + Capacitor).

Este aplicativo requer decisões claras de engenharia de software sobre:
1. **Segurança e Armazenamento do Token JWT**: Onde salvar de forma segura o token JWT que possui expiração de 2 dias no dispositivo do paciente.
2. **Consumo de APIs e Cache (Redes Móveis)**: Como estruturar as chamadas contra as APIs consolidadas do BFF (`/v1/bff`), decidindo entre a simplicidade do consumo em tempo real ou a complexidade de sincronização offline-first no MVP.
3. **Mecanismo de Check-in e Entrada na Fila**: Como garantir resiliência operacional para o check-in por geofencing (aproximação física de 100m) e leitura de QR Code (fallback físico) na clínica, prevendo alternativas na falha de sinal de internet ou hardware do celular.
4. **Notificação de Chamada do Médico/Dentista**: Como notificar o paciente na sala de espera quando o status de sua consulta mudar de "Aguardando" para "Em atendimento", considerando a complexidade de infraestrutura de Push Notifications em segundo plano para o MVP.

## Decisão
Adotamos as seguintes diretrizes arquiteturais para o aplicativo móvel do paciente com base no escopo acordado para o MVP:

### 1. Persistência Segura do Token com Capacitor Secure Storage
* **Capacitor Secure Storage**: Decidimos que a persistência do token JWT de 2 dias no dispositivo do paciente será realizada de forma criptografada nativamente utilizando o plugin **Capacitor Secure Storage** (ou o Keychain nativo do iOS e o Keystore do Android por debaixo dos panos).
* **Banimento do LocalStorage Comum**: É formalmente proibido o uso de `LocalStorage` ou `SessionStorage` convencional do navegador para a guarda do JWT do paciente no aplicativo, mitigando potenciais riscos de vazamento de credenciais via injeção de scripts (XSS).

### 2. Consumo de APIs em Tempo Real (On-Demand) no MVP
* **Consumo Sem Offline-First**: O aplicativo do paciente realizará chamadas HTTP on-demand em tempo real diretamente para os endpoints segmentados do BFF (`/v1/bff/profile`, `/v1/bff/agenda`, etc.) sempre que as telas forem acessadas ou quando o usuário realizar um gesto de recarga (*pull-to-refresh*).
* **Justificativa**: Evita-se a introdução de bibliotecas complexas de sincronização de estado offline persistente (como offline plugins do TanStack Query integrados a bancos de dados móveis locais) na fase inicial do MVP, reduzindo bugs de dados desatualizados clínicos e financeiros.

### 3. Fila de Atendimento e Notificação em Tempo Real In-App
* **Notificação In-App Apenas**: Não utilizaremos infraestrutura de Push Notifications em segundo plano (como Firebase Cloud Messaging - FCM ou APNs) nesta versão.
* **Mecanismo de Chamada com App Aberto**: Se o paciente estiver com o aplicativo aberto (em primeiro plano) na sala de espera, ele será notificado ativamente em tempo real por um alerta destacado na tela (in-app modal/alert com feedback tátil de vibração) informando-o que o médico o chamou para o consultório. Isso será implementado através de conexões ativas (como WebSockets, Server-Sent Events - SSE ou *short polling* leve e controlado enquanto o agendamento do dia estiver no status `WAITING`).
* **Fallback Passivo**: Caso o aplicativo esteja fechado ou em segundo plano no momento da chamada, ao ser reaberto pelo paciente, a atualização em tempo real do BFF atualizará imediatamente o status do agendamento na tela para "Em atendimento", orientando-o visualmente.

### 4. Triplo Canal de Check-in com Redundância Assistida na Web
O check-in do paciente na fila de atendimento da clínica operará de forma resiliente em três camadas:
1. **Aproximação (Geofencing)**: O app móvel obtém as coordenadas geográficas do dispositivo (via Geolocation API do Capacitor/Browser) e as envia ao backend. O backend calcula a distância física utilizando a fórmula de Haversine contra as coordenadas cadastradas para a clínica (campos `latitude` e `longitude` no modelo `Clinic`). Se a distância for menor ou igual a 100 metros, o check-in é efetuado.
2. **Leitura de QR Code (Fallback Físico)**: Se houver problemas de GPS ou distância, o paciente pode escanear com a câmera do celular um QR Code impresso e fixado no balcão da clínica. O QR Code carrega a string estruturada `smiletech-checkin:{clinicId}` que valida a presença do paciente no local.
3. **Check-in pela Recepção (Redundância Web na Agenda)**: Como última linha de defesa para pacientes sem celular, sem bateria, sem internet ou com dificuldades de uso, a recepcionista poderá realizar o check-in manualmente através do painel web administrativo diretamente na grade de agendamentos do dia.

---

## Consequências

### Pontos Positivos
* **Segurança Móvel Adequada**: O uso de Capacitor Secure Storage protege o token contra interceptações e vazamentos nativos, mantendo o padrão exigido para dados médicos/LGPD.
* **Agilidade no Time-to-Market**: O consumo em tempo real simplifica significativamente a lógica do aplicativo e acelera a entrega do MVP sem introduzir complexidade de sincronização offline.
* **Acolhimento Flexível**: A redundância com o painel da recepcionista garante que falhas técnicas de rede móvel ou precisão de GPS na geolocalização não barrem o atendimento físico do paciente.
* **Interatividade Controlada**: A notificação in-app garante um canal direto de aviso na recepção quando o paciente está engajado no app, sem necessitar de configurações de push certificates e integrações pesadas no Firebase nesta fase.

### Pontos Negativos / Desafios
* **Falta de Alertas em Background**: O paciente não receberá notificações de chamada com a tela do celular bloqueada ou se estiver usando outro aplicativo (mitigado pelo painel de chamada físico da recepção/painel de sala de espera).
* **Necessidade de Rede Ativa**: Sem suporte offline, o aplicativo exibirá uma tela de aviso de falha de conexão caso o usuário fique totalmente sem internet, exigindo rede móvel para qualquer consulta.
