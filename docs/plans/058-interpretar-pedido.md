# Plano 058 — Interpretar pedido em texto livre

- **Issue:** #58
- **Branch:** `feat/58-interpretar-pedido`
- **Aprovação:** roteiro delegado ao agente por Eduardo Brochado em 07/12/2026 (ver [README](README.md))

## Objetivo

Entregar E8 (`POST /appointments/interpret`) com as regras RN-08 a RN-11, seguindo o ADR 0002: o modelo só extrai termos do texto; o código calcula a data, acha o dentista e sugere horários. Fazer os 11 cenários de `features/interpretacao.feature` passarem.

## Desenho

```
texto ──► LlmClient.extract ──► validador ──┐ (válido: source = llm)
              │ erro, tempo limite            ├──► resolver (data, dentista) ──► horários livres ──► resposta
              └──────► extrator por regras ───┘ (source = fallback)
```

Tudo fica em `app/src/interpretation/`:

| Arquivo | Papel |
|---|---|
| `extraction.ts` | Os sete campos de extração e o validador da saída do modelo |
| `llm-client.ts` | Interface `LlmClient` e o cliente desligado (`none`) |
| `ollama-client.ts` | Cliente do Ollama (`/api/chat`, resposta em JSON, temperatura 0, tempo limite) |
| `prompt.ts` | Instrução do sistema e montagem do pedido com o texto delimitado |
| `rule-based-extractor.ts` | Fallback: expressões regulares e dicionário de termos em pt-BR |
| `intent-resolver.ts` | Cálculo da data e resolução do dentista (funções puras) |
| `interpretation.service.ts` | Orquestra: LLM → validação → fallback → resolução → horários |
| `interpretation.controller.ts`, `interpretation.dto.ts`, `interpretation.module.ts` | Rota, validação de entrada e documentação OpenAPI |

## Passos

1. **Configuração:** `LLM_PROVIDER` (`ollama` ou `none`; padrão `none`), `LLM_MODEL`, `OLLAMA_URL`, `LLM_TIMEOUT_MS`. Valor inválido impede a subida.
2. **Extração e validador:** os sete campos são obrigatórios (podem ser `null`). Campo fora da lista é descartado. Campo faltando ou valor fora do domínio invalida a saída inteira.
3. **Cliente do Ollama:** usa o `fetch` do Node, recebido por parâmetro para poder ser trocado no teste. Qualquer erro vira `LlmUnavailableError`.
4. **Prompt:** o texto do usuário entra entre marcas `<pedido>` e `</pedido>`; marcas iguais dentro do texto são removidas antes.
5. **Fallback por regras:** mesma estrutura de saída do modelo.
6. **Resolver:** regras de data da SPEC (seção 7); dentista por nome ou especialidade, sem acento e sem título; mais de um → aviso e `dentistId: null`.
7. **Serviço:** valida `text` (3 a 500 caracteres) e `referenceDate`; nunca grava. Horários sugeridos vêm do `AvailabilityService` (o mesmo de E3), no máximo 5, hora exata primeiro.
8. **Controller:** resposta 200 no formato do contrato. Nenhum texto gerado pelo modelo vai para a resposta além do que passou pelo validador e foi resolvido contra o cadastro.
9. **BDD:** `features/steps/interpretacao.steps.ts`; LLM simulado no `AgendaWorld`; arquivo acrescentado em `app/cucumber.js`.
10. **Testes Jest:** validador, extrator por regras, resolver, cliente do Ollama (com `fetch` simulado), serviço e rota.
11. **Prompt injection (RM9):** `tests/security/prompt-injection.spec.ts`, com textos maliciosos e saídas maliciosas do modelo: nenhuma consulta criada ou alterada, prompt do sistema fora da resposta, resposta só com os campos do contrato.

## Decisões que a SPEC deixa em aberto

- `intent.period` traz só o período **citado** no texto; não é deduzido da hora.
- Quando há mais de uma indicação de data, vale a mais específica: dia do mês (com ou sem mês), depois dia relativo, depois dia da semana.
- Com hora exata, os horários sugeridos vêm ordenados pela proximidade da hora pedida. Se a hora pedida não está livre, entra um aviso.
- Dentista e data resolvidos, mas sem horário livre: lista vazia e um aviso.

## Dependências novas

Nenhuma. O validador é escrito à mão (sete campos de domínio fechado) e o cliente usa o `fetch` do Node 24.

## Verificação

- `npm run typecheck -w app`, `npm run test:cov -w app` e `npm run bdd -w app` passam (44 cenários no total).
- Nenhum teste abre conexão de rede nem depende do Ollama.
- Teste manual com o Ollama ligado, registrado no PR.

## Desvios

- Os 11 cenários de `interpretacao.feature` passaram na segunda execução: na primeira, um passo novo repetia um passo que já existia em `comum.steps.ts` (definição duplicada) e foi removido.
- O aviso de dentista ambíguo lista os nomes do cadastro ("mais de um dentista corresponde ao pedido: Dra. Ana Lima, Dr. André Lima") em vez de repetir o termo citado, como no exemplo da SPEC. Motivo: no caminho do LLM o termo é texto gerado pelo modelo, e a SPEC proíbe devolver texto do modelo. O cenário continua passando.
- O golden set e o executor da avaliação (previstos para a etapa 11 do roteiro) entraram neste PR, porque o teste de prompt injection usa as mesmas verificações. O relatório com os modelos locais fica em `evals/RELATORIO.md`.
- O validador aceita texto vazio como "não citado" (modelos pequenos devolvem `""` no lugar de `null`).
