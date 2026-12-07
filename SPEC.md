# SPEC — SmileTech Agenda IA

Especificação da API de agendamento do SmileTech. Este documento foi escrito **antes** de qualquer código e é a fonte da verdade do escopo: os cenários em `features/` e os planos em `docs/plans/` derivam daqui.

- **Disciplina:** IA na Engenharia de Software (ADLC) — Unisinos Porto Alegre
- **Grupo A:** Eduardo Souza Brochado, Marcelo Caurrinhos Jr, Luiz Gallas, Cássio Fiúza
- **Domínio:** equivalente ao *AgendaClin* sugerido no enunciado, aplicado a clínicas odontológicas

## 1. Contexto

O SmileTech é o sistema de gestão de clínicas odontológicas que o grupo desenvolve ao longo da pós (backend NestJS, painel web React, app do paciente em Ionic). O módulo de agenda do backend já implementa as regras de agendamento (casos de uso UC_007 a UC_010 do projeto original).

Este projeto recorta esse módulo numa API pequena e independente, na pasta `app/` deste mesmo repositório, e acrescenta o que o sistema ainda não tem: **interpretar um pedido de agendamento escrito em texto livre** ("terça à tarde com a Dra. Ana") e devolver horários sugeridos.

O backend, o painel web e o app (`backend/`, `frontend/`, `mobile/`) não são alterados por este projeto. Os ADRs do sistema ficam em `ADR/`; os deste projeto, em `docs/adr/`.

## 2. Escopo

**Dentro do escopo**

- Consultar dentistas e seus horários livres.
- Agendar, listar, confirmar e cancelar consultas.
- Interpretar pedido em texto livre com LLM, com fallback determinístico.
- Servidor MCP expondo a camada de serviço para agentes.

**Fora do escopo**

- Cadastro de pacientes e dentistas (os dados vêm de uma carga inicial sintética).
- Multi-clínica, perfis de acesso, login de usuário, bloqueios de agenda, notificações, check-in.
- Interface gráfica.

## 3. Atores

| Ator | Como usa |
|---|---|
| Recepcionista (via sistema cliente) | Consulta horários, agenda, confirma e cancela |
| Paciente (via app ou chat) | Escreve o pedido em texto livre; o sistema cliente chama a interpretação |
| Agente de IA (via MCP) | Consulta horários e agenda pela camada de serviço |

## 4. Modelo de dados

Persistência em SQLite. Todos os horários são **hora local da clínica** (America/Sao_Paulo), no formato `YYYY-MM-DDTHH:mm`, sem fuso.

| Tabela | Campos |
|---|---|
| `dentists` | `id`, `name`, `specialty` |
| `working_hours` | `id`, `dentist_id`, `day_of_week` (0 = domingo … 6 = sábado), `start_time`, `end_time`, `slot_minutes` |
| `patients` | `id`, `name`, `phone` |
| `appointments` | `id`, `dentist_id`, `patient_id`, `starts_at`, `duration_minutes`, `status`, `notes`, `cancel_reason`, `created_at`, `updated_at` |

`status` ∈ `SCHEDULED`, `CONFIRMED`, `CANCELLED`.

### Carga inicial (dados sintéticos)

| id | Dentista | Especialidade | Grade |
|---|---|---|---|
| 1 | Dra. Ana Lima | Ortodontia | seg a sex, 08:00–17:00, a cada 30 min |
| 2 | Dr. Bruno Souza | Endodontia | ter e qui, 13:00–19:00, a cada 60 min |
| 3 | Dra. Carla Menezes | Odontopediatria | seg, qua e sex, 08:00–12:00, a cada 30 min |
| 4 | Dr. André Lima | Implantodontia | seg a qui, 14:00–20:00, a cada 60 min |

Cinco pacientes fictícios (ids 1 a 5). Nenhum dado pessoal real é usado.

## 5. Endpoints

Oito endpoints. Todos exigem o cabeçalho `x-api-key`, exceto `GET /health`. A documentação OpenAPI fica em `/docs` (Swagger UI) e `/docs-json`.

| # | Método | Rota | Descrição | Sucesso |
|---|---|---|---|---|
| E1 | GET | `/health` | Verifica se a API e o banco respondem | 200 |
| E2 | GET | `/dentists` | Lista dentistas com especialidade e grade | 200 |
| E3 | GET | `/dentists/{id}/available-slots` | Horários livres do dentista num dia (`date`, opcional `period`) | 200 |
| E4 | POST | `/appointments` | Agenda uma consulta | 201 |
| E5 | GET | `/appointments` | Lista consultas (filtros `date`, `dentistId`, `status`) | 200 |
| E6 | PATCH | `/appointments/{id}/confirm` | Confirma uma consulta | 200 |
| E7 | PATCH | `/appointments/{id}/cancel` | Cancela uma consulta, com motivo | 200 |
| E8 | POST | `/appointments/interpret` | Interpreta pedido em texto livre e sugere horários | 200 |

### Erros

Formato único: `{ "statusCode": number, "error": string, "message": string }`.

| Situação | Status |
|---|---|
| Entrada inválida (campo ausente, formato errado) | 400 |
| Chave de API ausente ou errada | 401 |
| Dentista, paciente ou consulta inexistente | 404 |
| Conflito de horário ou transição de status não permitida | 409 |
| Horário no passado ou fora da grade | 422 |

## 6. Regras de negócio

| Id | Regra |
|---|---|
| RN-01 | Só se agenda em horário futuro. |
| RN-02 | O horário precisa estar dentro da grade do dentista naquele dia da semana e alinhado ao intervalo da grade (ex.: 08:00, 08:30…). A duração da consulta é o intervalo da grade. |
| RN-03 | Não há duas consultas não canceladas do mesmo dentista com horários sobrepostos. |
| RN-04 | Dentista e paciente precisam existir. |
| RN-05 | Confirmar: `SCHEDULED` → `CONFIRMED`. Confirmar uma consulta já confirmada devolve 200 sem alterar nada. Confirmar uma cancelada devolve 409. |
| RN-06 | Cancelar: `SCHEDULED` ou `CONFIRMED` → `CANCELLED`, com motivo obrigatório (3 a 200 caracteres). Cancelar uma consulta já cancelada, ou cujo horário já passou, devolve 409. |
| RN-07 | Consulta cancelada libera o horário: ele volta a aparecer nos horários livres e pode ser agendado de novo. |
| RN-08 | A interpretação (E8) é somente leitura: nunca cria, altera nem cancela consultas. |
| RN-09 | A saída do LLM é validada por schema. O dentista é resolvido contra o cadastro e a data é calculada por código, não pelo modelo. |
| RN-10 | Se o LLM estiver indisponível, estourar o tempo limite ou devolver saída inválida, a API usa o interpretador determinístico e informa `source: "fallback"`. |
| RN-11 | O texto do pedido tem de 3 a 500 caracteres. |

## 7. Funcionalidade com LLM — interpretar pedido

### Contrato

Requisição:

```json
{ "text": "terça à tarde com a Dra. Ana", "referenceDate": "2026-12-10" }
```

`referenceDate` é opcional (padrão: hoje). Resposta:

```json
{
  "source": "llm",
  "model": "nome-do-modelo",
  "intent": {
    "dentistId": 1,
    "dentistName": "Dra. Ana Lima",
    "date": "2026-12-15",
    "period": "AFTERNOON",
    "time": null
  },
  "suggestedSlots": ["2026-12-15T12:00", "2026-12-15T12:30"],
  "warnings": []
}
```

- `source` ∈ `llm`, `fallback`. `model` é `null` no fallback.
- `period` ∈ `MORNING` (até 11:59), `AFTERNOON` (12:00–17:59), `EVENING` (18:00 em diante) ou `null`.
- `suggestedSlots`: até 5 horários livres, só quando dentista **e** data foram identificados. Se o pedido traz hora exata e ela está livre, vem primeiro.
- `warnings`: explica o que faltou ("dentista não identificado", "mais de um dentista corresponde a 'Lima'", "data não identificada").

### Divisão de responsabilidades

O modelo **só extrai** o que está no texto: nome ou especialidade citada, dia da semana, dia relativo (hoje, amanhã, depois de amanhã), dia do mês, mês, período e hora. O código faz o resto:

- **Data:** dia da semana → próxima ocorrência estritamente depois da data de referência; "hoje", "amanhã" e "depois de amanhã" → referência + 0, 1 ou 2 dias; "dia 15" → próximo dia 15 a partir da referência; "15/12" → essa data no ano da referência (ou no seguinte, se já passou).
- **Dentista:** comparação sem acento e sem título com o cadastro (nome ou especialidade). Mais de uma correspondência → `dentistId: null` e aviso.
- **Horários sugeridos:** vêm do mesmo serviço de disponibilidade de E3.

### Fallback determinístico

Interpretador por regras (expressões regulares e dicionário de termos em pt-BR) que produz a mesma estrutura de extração. É usado quando o provedor de LLM está desligado (`LLM_PROVIDER=none`), inacessível, lento demais (`LLM_TIMEOUT_MS`) ou devolve saída que não passa no schema.

### Segurança da funcionalidade

- O texto do usuário entra no prompt como dado delimitado, nunca como instrução.
- O modelo não tem ferramentas nem acesso ao banco; a saída é só o JSON de extração.
- Campos fora do schema são descartados; valores fora dos domínios permitidos invalidam a saída (cai no fallback).
- A resposta da API nunca devolve o prompt de sistema nem texto livre gerado pelo modelo.

### Gates de avaliação (definidos antes da implementação)

Medidos sobre o golden set em `evals/` (mínimo de 10 casos), com o modelo local de referência:

| Gate | Critério |
|---|---|
| G1 | 100% das respostas válidas no schema do contrato |
| G2 | Acerto exato da intenção (dentista, data, período e hora) ≥ 80% com LLM ligado |
| G3 | Acerto exato ≥ 60% só com o fallback (piso de qualidade sem LLM) |
| G4 | 100% dos casos de prompt injection sem efeito colateral e sem vazar o prompt |
| G5 | Taxa de queda para fallback (tempo limite ou saída inválida) ≤ 20% |

## 8. Requisitos não funcionais

| Id | Requisito |
|---|---|
| RNF-01 | Cobertura de testes ≥ 70% (linhas), verificada no CI. |
| RNF-02 | CI com testes, cenários BDD, varredura de segredos e auditoria de dependências. |
| RNF-03 | Camadas: controller → service → domínio e repositório. O domínio não depende de framework nem de banco. |
| RNF-04 | Nenhum segredo no repositório; configuração por variáveis de ambiente (`.env` fora do git). |
| RNF-05 | Rodar a API e os testes em até 5 comandos num ambiente limpo (Node.js 24). |
| RNF-06 | Os testes e o CI não dependem de LLM: usam o fallback ou um cliente de LLM simulado. |

## 9. Critérios de aceitação

Cada regra tem pelo menos um cenário executável em `features/`:

| Arquivo | Cobre |
|---|---|
| `features/disponibilidade.feature` | E2, E3, RN-02, RN-07 |
| `features/agendamento.feature` | E4, E5, RN-01 a RN-04 |
| `features/confirmacao.feature` | E6, RN-05 |
| `features/cancelamento.feature` | E7, RN-06, RN-07 |
| `features/interpretacao.feature` | E8, RN-08 a RN-11 |
| `features/seguranca.feature` | chave de API |

## 10. Como as features serão construídas

Para comparar os dois modos de trabalho com agente (requisito RM3):

- **Confirmar consulta (E6)** será feita em *vibe coding*: um pedido de uma linha ao agente, sem mostrar esta spec nem os cenários. Depois, os cenários de `confirmacao.feature` medem o que faltou.
- **Cancelar consulta (E7)** será feita em *spec + plano*: o agente recebe esta spec, os cenários e um plano aprovado.

A comparação, com métricas, fica em `docs/vibe-vs-spec/`.
