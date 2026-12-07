# MCP — servidor próprio e servidor externo

Requisito RM4. A configuração versionada está em [`.mcp.json`](../../.mcp.json), na raiz.

## Servidor próprio: `smiletech-agenda`

Código em [`mcp_server/`](../../mcp_server/). Fala por stdio e chama a **camada de serviço** da API (ADR 0003), então as regras de agendamento valem do mesmo jeito para a API e para o agente.

| Ferramenta | Serviço chamado | Grava? |
|---|---|---|
| `listar_dentistas` | `DentistsService.list` | não |
| `horarios_livres` | `AvailabilityService.availableSlots` | não |
| `agendar_consulta` | `AppointmentsService.create` | sim |
| `interpretar_pedido` | `InterpretationService.interpret` | não |

De propósito **não há** ferramenta para cancelar nem confirmar consulta: o agente consegue no máximo criar uma consulta que passe por todas as regras.

Como subir (na raiz, depois de `npm ci -w app` e `npm run setup -w app`):

```bash
npm run mcp -w app
```

### Teste

`tests/mcp/mcp-server.spec.ts` liga um cliente MCP ao servidor em memória (sem processo e sem porta) e confere: as quatro ferramentas, horários livres, agendamento com conflito recusado, entradas inválidas com erro em português e interpretação sem gravar nada. Roda no CI junto com os outros testes.

### Evidência de uso (execução real, por stdio)

Comando, na pasta `app/` (o cliente é o `mcp_server/smoke.ts`, que sobe o servidor como um processo separado):

```bash
npx ts-node --transpile-only -P tsconfig.json ../mcp_server/smoke.ts '{"command":"npx","args":["ts-node","--transpile-only","-P","tsconfig.json","../mcp_server/main.ts"],"tool":"horarios_livres","arguments":{"dentistId":2,"date":"2026-12-15"}}'
```

Saída obtida em 07/12/2026:

```text
ferramentas: listar_dentistas, horarios_livres, agendar_consulta, interpretar_pedido
chamada: horarios_livres {"dentistId":2,"date":"2026-12-15"}
isError: false
{
  "dentistId": 2,
  "date": "2026-12-15",
  "slots": [
    "2026-12-15T13:00",
    "2026-12-15T14:00",
    "2026-12-15T15:00",
    "2026-12-15T16:00",
    "2026-12-15T17:00",
    "2026-12-15T18:00"
  ]
}
```

## Servidor externo: Context7

O [Context7](https://github.com/upstash/context7) devolve documentação atualizada de bibliotecas. Serve para o agente consultar a documentação do NestJS, do Jest e do Cucumber em vez de responder de memória. A versão está fixada em `.mcp.json` (`@upstash/context7-mcp@4.9.7`) para o pacote não mudar sozinho.

### Evidência de uso — PENDENTE

**A chamada real ao Context7 ainda não foi registrada.** O agente que montou este projeto foi impedido, pela política de permissões da sessão, de executar um pacote externo baixado da internet, e a saída não foi inventada. Para registrar a evidência, uma pessoa do grupo roda o comando abaixo na pasta `app/` e cola a saída aqui:

```bash
npx ts-node --transpile-only -P tsconfig.json ../mcp_server/smoke.ts '{"command":"npx","args":["-y","@upstash/context7-mcp@4.9.7"],"tool":"resolve-library-id","arguments":{"libraryName":"nestjs","query":"NestJS exception filters"}}'
```

Outra forma: abrir o Claude Code na raiz do repositório, aceitar os servidores do `.mcp.json`, pedir "use o context7 para ver como funciona um exception filter no NestJS" e colar aqui o trecho da conversa.
