# Schema de Banco de Dados MongoDB - Chatbot WhatsApp

Este documento detalha o design e a modelagem do banco de dados MongoDB para o chatbot de atendimento via WhatsApp do **SmileTech**. A estrutura foi desenhada de forma independente das tabelas PostgreSQL existentes para permitir um microsserviço de chat autônomo, modular e escalável.

---

## Estrutura Geral das Coleções

```mermaid
erDiagram
    CHANNELS ||--o{ CHAT_ROOMS : "opera em"
    CUSTOMERS ||--o{ CHAT_ROOMS : "possui"
    SECTORS ||--o{ CHAT_ROOMS : "direcionado para"
    ATTENDANTS ||--o{ CHAT_ROOMS : "atendido por"
    CHAT_ROOMS ||--o{ MESSAGES : "contém"
    TEMPLATES ||--o{ MESSAGES : "envia como"
```

---

## 1. Customers (`customers`)
Armazena as informações básicas de contato dos clientes que iniciam conversas via WhatsApp.

### Schema (Mongoose / JSON)
- `_id`: `ObjectId` — Chave primária.
- `name`: `String` (Obrigatório) — Nome do cliente (conforme informado ou obtido do perfil do WhatsApp).
- `phoneNumber`: `String` (Obrigatório, Único) — Número de telefone formatado com código do país (DDI + DDD + Número), ex: `"5551999999999"`.
- `email`: `String` (Opcional) — E-mail do cliente.
- `externalCustomerId`: `String` (Opcional, Indexado) — Vínculo opcional com a tabela de Pacientes (`Patient.id`) do banco PostgreSQL.
- `createdAt`: `Date` — Data de criação do registro.
- `updatedAt`: `Date` — Data da última atualização do registro.

### Índices sugeridos
* `{ phoneNumber: 1 }` (Unique) — Para busca ultrarrápida do cliente ao receber uma mensagem no webhook.
* `{ externalCustomerId: 1 }` (Sparse) — Para sincronização de prontuário e dados do PostgreSQL.

### Exemplo de Documento (JSON)
```json
{
  "_id": "60d5ecb8b394d12a7c8b4567",
  "name": "João da Silva",
  "phoneNumber": "5551999999999",
  "email": "joao.silva@email.com",
  "externalCustomerId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "createdAt": "2026-07-11T12:00:00.000Z",
  "updatedAt": "2026-07-11T12:00:00.000Z"
}
```

---

## 2. Attendants (`attendants`)
Armazena o perfil dos atendentes humanos dedicados ao chat de suporte.

### Schema (Mongoose / JSON)
- `_id`: `ObjectId` — Chave primária.
- `name`: `String` (Obrigatório) — Nome do atendente.
- `email`: `String` (Obrigatório, Único) — E-mail do atendente.
- `status`: `String` (Obrigatório) — Estado do atendente. Valores aceitos: `"online"`, `"offline"`, `"busy"`.
- `maxChatsLimit`: `Number` (Obrigatório, Default: `5`) — Limite máximo de conversas simultâneas em aberto.
- `activeChatsCount`: `Number` (Obrigatório, Default: `0`) — Quantidade de conversas ativas no momento sob a responsabilidade do atendente.
- `createdAt`: `Date` — Data de criação.
- `updatedAt`: `Date` — Última atualização.

### Índices sugeridos
* `{ email: 1 }` (Unique) — Login/Validação.
* `{ status: 1, activeChatsCount: 1 }` — Roteamento inteligente de novas conversas ("round-robin" ou "menor carga").

### Exemplo de Documento (JSON)
```json
{
  "_id": "60d5ecb8b394d12a7c8b4568",
  "name": "Maria Antendente",
  "email": "maria.atendente@smiletech.com.br",
  "status": "online",
  "maxChatsLimit": 5,
  "activeChatsCount": 2,
  "createdAt": "2026-07-11T12:00:00.000Z",
  "updatedAt": "2026-07-11T12:30:00.000Z"
}
```

---

## 3. Sectors (`sectors`)
Configurações dos setores de atendimento (ex: Agendamento, Financeiro) e as regras que definem o comportamento do chatbot de IA em cada um.

### Schema (Mongoose / JSON)
- `_id`: `ObjectId` — Chave primária.
- `name`: `String` (Obrigatório, Único) — Nome do setor, ex: `"Agendamento"`, `"Financeiro"`.
- `description`: `String` — Descrição amigável do setor.
- `aiConfig`: `Object` — Configuração do chatbot IA de atendimento deste setor.
  - `enabled`: `Boolean` (Default: `true`) — Se o bot está ativo no setor.
  - `systemPrompt`: `String` — Prompt de sistema que molda a personalidade e regras do bot.
  - `model`: `String` (Default: `"gemini-1.5-flash"`) — Modelo de IA utilizado.
  - `temperature`: `Number` (Default: `0.3`) — Nível de criatividade da IA.
  - `actionType`: `String` — Ações automáticas mapeadas. Valores aceitos: `"appointment_booking"`, `"financial_queries"`, `"none"`.
- `routingConfig`: `Object` — Regras para transferência para o humano.
  - `fallbackToAttendant`: `Boolean` (Default: `true`) — Transferir para atendente se a IA falhar ou o cliente solicitar.
  - `maxBotMessagesBeforeFallback`: `Number` (Default: `3`) — Quantidade limite de loops/falhas da IA antes do desvio automático.
- `createdAt`: `Date` — Data de criação.
- `updatedAt`: `Date` — Última atualização.

### Exemplo de Documento (JSON)
```json
{
  "_id": "60d5ecb8b394d12a7c8b4569",
  "name": "Agendamento",
  "description": "Setor responsável pela marcação, remarcação e cancelamento de consultas.",
  "aiConfig": {
    "enabled": true,
    "systemPrompt": "Você é o assistente inteligente da clínica SmileTech. Seu objetivo exclusivo é guiar o paciente a agendar uma consulta...",
    "model": "gemini-1.5-flash",
    "temperature": 0.2,
    "actionType": "appointment_booking"
  },
  "routingConfig": {
    "fallbackToAttendant": true,
    "maxBotMessagesBeforeFallback": 3
  },
  "createdAt": "2026-07-11T12:00:00.000Z",
  "updatedAt": "2026-07-11T12:00:00.000Z"
}
```

---

## 4. Channels (`channels`)
Armazena a configuração das conexões e canais de comunicação com brokers (Meta, Gupshup, Infobip) que a empresa utiliza.

### Schema (Mongoose / JSON)
- `_id`: `ObjectId` — Chave primária.
- `name`: `String` (Obrigatório) — Nome de exibição interno da conexão.
- `provider`: `String` (Obrigatório) — Broker de API. Valores aceitos: `"meta"`, `"gupshup"`, `"infobip"`.
- `phoneNumber`: `String` (Obrigatório, Único) — Número de telefone do canal (ex: `"555133333333"`).
- `credentials`: `Object` (Obrigatório) — Objeto dinâmico contendo dados de autenticação criptografados.
  - `apiKey`: `String` (Gupshup/Infobip)
  - `accessToken`: `String` (Meta Cloud API)
  - `phoneNumberId`: `String` (Meta)
  - `wabaId`: `String` (Meta - WhatsApp Business Account ID)
- `status`: `String` (Obrigatório, Default: `"active"`) — `"active"` ou `"inactive"`.
- `createdAt`: `Date` — Data de criação.
- `updatedAt`: `Date` — Última atualização.

### Exemplo de Documento (JSON)
```json
{
  "_id": "60d5ecb8b394d12a7c8b4570",
  "name": "WhatsApp Clínicas Centro",
  "provider": "meta",
  "phoneNumber": "555133333333",
  "credentials": {
    "accessToken": "EAAGkb...",
    "phoneNumberId": "109876543210",
    "wabaId": "1234567890"
  },
  "status": "active",
  "createdAt": "2026-07-11T12:00:00.000Z",
  "updatedAt": "2026-07-11T12:00:00.000Z"
}
```

---

## 5. Templates (`templates`)
Configuração de templates HSM (Highly Structured Message) cadastrados e pré-aprovados pela Meta para o envio de mensagens ativas.

### Schema (Mongoose / JSON)
- `_id`: `ObjectId` — Chave primária.
- `name`: `String` (Obrigatório, Único) — Nome identificador do template homologado.
- `category`: `String` (Obrigatório) — Categoria. Valores: `"UTILITY"`, `"MARKETING"`, `"AUTHENTICATION"`.
- `language`: `String` (Obrigatório, Default: `"pt_BR"`) — Idioma cadastrado.
- `status`: `String` (Obrigatório, Default: `"PENDING"`) — Status de homologação: `"APPROVED"`, `"PENDING"`, `"REJECTED"`.
- `components`: `Array` (Obrigatório) — Blocos de texto que formam o template.
  - `type`: `String` — `"HEADER"`, `"BODY"`, `"BUTTONS"`.
  - `text`: `String` (Opcional) — Conteúdo textual contendo marcadores de variáveis como `{{1}}`, `{{2}}`.
  - `format`: `String` (Opcional) — Formato de mídia no HEADER, ex: `"TEXT"`, `"IMAGE"`, `"VIDEO"`, `"DOCUMENT"`.
  - `buttons`: `Array` (Opcional) — Botões de resposta rápida ou chamada para ação (CTA).
- `createdAt`: `Date` — Data de criação.
- `updatedAt`: `Date` — Última atualização.

### Exemplo de Documento (JSON)
```json
{
  "_id": "60d5ecb8b394d12a7c8b4571",
  "name": "lembrete_consulta_v1",
  "category": "UTILITY",
  "language": "pt_BR",
  "status": "APPROVED",
  "components": [
    {
      "type": "HEADER",
      "format": "TEXT",
      "text": "Lembrete de Consulta!"
    },
    {
      "type": "BODY",
      "text": "Olá {{1}}, confirmamos sua consulta com o Dr. {{2}} no dia {{3}} às {{4}}h. Podemos confirmar a sua presença?"
    },
    {
      "type": "BUTTONS",
      "buttons": [
        {
          "type": "QUICK_REPLY",
          "text": "Sim, confirmado"
        },
        {
          "type": "QUICK_REPLY",
          "text": "Não, remarcar"
        }
      ]
    }
  ],
  "createdAt": "2026-07-11T12:00:00.000Z",
  "updatedAt": "2026-07-11T12:00:00.000Z"
}
```

---

## 6. Chat Rooms (`chat_rooms`)
Controle das sessões de atendimento. Cada interação do cliente gera um histórico de sessões. É aqui que monitoramos a janela de 24h e quem está conduzindo o atendimento.

### Schema (Mongoose / JSON)
- `_id`: `ObjectId` — Chave primária.
- `customerId`: `ObjectId` (Obrigatório, Ref: `customers`) — Referência ao cliente correspondente.
- `channelId`: `ObjectId` (Obrigatório, Ref: `channels`) — Canal no qual a conversa está ativa.
- `sectorId`: `ObjectId` (Obrigatório, Ref: `sectors`) — Setor da clínica encarregado da conversa no momento.
- `attendantId`: `ObjectId` (Opcional, Ref: `attendants`) — Referência ao atendente humano, se a sessão estiver no estágio de transferência humana.
- `status`: `String` (Obrigatório) — Estado da sessão. Valores aceitos:
  - `"bot"` — O cliente está conversando ativamente com o bot de IA.
  - `"waiting_attendant"` — O bot finalizou a triagem ou houve fallback e o cliente aguarda na fila por um humano.
  - `"with_attendant"` — A conversa está sendo conduzida por um atendente humano.
  - `"closed"` — Atendimento encerrado.
- `lastCustomerMessageAt`: `Date` (Obrigatório) — Timestamp exato da última mensagem enviada pelo cliente. **Usado para calcular a janela de 24 horas.**
- `sessionOpenedAt`: `Date` (Obrigatório, Default: `now`) — Data de abertura da sessão de atendimento.
- `sessionClosedAt`: `Date` (Opcional) — Data em que a sessão foi formalmente finalizada.
- `createdAt`: `Date` — Data de criação.
- `updatedAt`: `Date` — Última atualização.

### Índices sugeridos
* `{ customerId: 1, status: 1 }` — Permite encontrar a sessão ativa do cliente rapidamente ao receber novas mensagens.
* `{ attendantId: 1, status: 1 }` — Exibição do painel em tempo real de chats em andamento por atendente.
* `{ lastCustomerMessageAt: 1 }` — Utilizado em rotinas/cron jobs de expiração de janela de 24 horas.

### Exemplo de Documento (JSON)
```json
{
  "_id": "60d5ecb8b394d12a7c8b4572",
  "customerId": "60d5ecb8b394d12a7c8b4567",
  "channelId": "60d5ecb8b394d12a7c8b4570",
  "sectorId": "60d5ecb8b394d12a7c8b4569",
  "attendantId": "60d5ecb8b394d12a7c8b4568",
  "status": "with_attendant",
  "lastCustomerMessageAt": "2026-07-11T12:45:00.000Z",
  "sessionOpenedAt": "2026-07-11T12:05:00.000Z",
  "createdAt": "2026-07-11T12:05:00.000Z",
  "updatedAt": "2026-07-11T12:45:00.000Z"
}
```

---

## 7. Messages (`messages`)
Registro de todo o tráfego de mensagens enviadas e recebidas. Contém o metadado dos arquivos (mídias) de forma embutida para otimização de leitura.

### Schema (Mongoose / JSON)
- `_id`: `ObjectId` — Chave primária.
- `chatRoomId`: `ObjectId` (Obrigatório, Ref: `chat_rooms`) — Sessão/sala associada.
- `messageId`: `String` (Obrigatório, Único) — ID exclusivo retornado pelo WhatsApp/Broker (ex: `wamid.HBgNNTU1MTk5OTk5OTk5OQ...`).
- `senderType`: `String` (Obrigatório) — Quem enviou a mensagem. Valores aceitos: `"customer"`, `"attendant"`, `"bot"`.
- `senderId`: `ObjectId` (Opcional) — ID correspondente ao emissor se for `"customer"` (Ref `customers`) ou `"attendant"` (Ref `attendants`). Nulo se enviado pelo `"bot"`.
- `messageType`: `String` (Obrigatório) — Formato da mensagem. Valores aceitos: `"text"`, `"image"`, `"audio"`, `"video"`, `"document"`, `"location"`, `"template"`.
- `text`: `String` — Texto bruto da mensagem enviada ou recebida (se `messageType` for `"text"`, ou legenda da imagem/arquivo).
- `file`: `Object` (Opcional) — Aninhado. Metadados do arquivo trocado por mensagem. Presente se o `messageType` for `image`, `audio`, `video` ou `document`.
  - `url`: `String` (Obrigatório) — Link para download/visualização do arquivo (S3, MinIO, CDN, etc.).
  - `filename`: `String` (Obrigatório) — Nome do arquivo original.
  - `mimeType`: `String` (Obrigatório) — Tipo MIME do arquivo (ex: `image/png`, `application/pdf`, `audio/ogg`).
  - `size`: `Number` (Obrigatório) — Tamanho em bytes.
  - `storagePath`: `String` (Obrigatório) — Caminho interno de armazenamento no bucket/disco.
- `templateConfig`: `Object` (Opcional) — Detalhes se `messageType` for `"template"`.
  - `templateId`: `ObjectId` (Ref: `templates`) — ID do template utilizado.
  - `parameters`: `[String]` — Parâmetros passados para preenchimento de variáveis, ex: `["João", "Dr. Carlos", "15/07/2026", "14:00"]`.
- `status`: `String` (Obrigatório, Default: `"sent"`) — Status de entrega. Valores: `"sent"`, `"delivered"`, `"read"`, `"failed"`.
- `errorMessage`: `String` (Opcional) — Mensagem técnica de falha caso o status seja `"failed"`.
- `createdAt`: `Date` — Data em que a mensagem foi processada/registrada.
- `updatedAt`: `Date` — Data da última atualização de status.

### Índices sugeridos
* `{ chatRoomId: 1, createdAt: 1 }` — Usado para listar o histórico de conversas de um chat de forma cronológica ordenada.
* `{ messageId: 1 }` (Unique) — Para receber webhooks de status (delivered/read) e atualizar a mensagem exata sem varrer a tabela.

### Exemplo de Documento (JSON) - Mensagem de Mídia Recebida (Imagem)
```json
{
  "_id": "60d5ecb8b394d12a7c8b4573",
  "chatRoomId": "60d5ecb8b394d12a7c8b4572",
  "messageId": "wamid.HBgNNTU1MTk5OTk5OTk5OQYVAgASGBQyM0I4M0VDMUYyQTBD...",
  "senderType": "customer",
  "senderId": "60d5ecb8b394d12a7c8b4567",
  "messageType": "image",
  "text": "Foto do dente inflamado para avaliação",
  "file": {
    "url": "https://bucket-smiletech.s3.amazonaws.com/uploads/2026-07-11/dente_inflamado.png",
    "filename": "dente_inflamado.png",
    "mimeType": "image/png",
    "size": 154200,
    "storagePath": "uploads/2026-07-11/dente_inflamado.png"
  },
  "status": "read",
  "createdAt": "2026-07-11T12:45:00.000Z",
  "updatedAt": "2026-07-11T12:46:00.000Z"
}
```

### Exemplo de Documento (JSON) - Mensagem de Template Enviada (Ativa)
```json
{
  "_id": "60d5ecb8b394d12a7c8b4574",
  "chatRoomId": "60d5ecb8b394d12a7c8b4572",
  "messageId": "wamid.HBgNNTU1MTk5OTk5OTk5OQYVAgASGBQyM0I4M0VDMUYyQTBE...",
  "senderType": "bot",
  "messageType": "template",
  "text": "Lembrete de Consulta!\nOlá João, confirmamos sua consulta com o Dr. Carlos no dia 15/07/2026 às 14:00h. Podemos confirmar a sua presença?",
  "templateConfig": {
    "templateId": "60d5ecb8b394d12a7c8b4571",
    "parameters": ["João", "Dr. Carlos", "15/07/2026", "14:00"]
  },
  "status": "delivered",
  "createdAt": "2026-07-11T13:00:00.000Z",
  "updatedAt": "2026-07-11T13:01:10.000Z"
}
```
