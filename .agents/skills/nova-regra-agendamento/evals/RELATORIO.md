# Eval de trigger — skill `nova-regra-agendamento`

Requisito RM5. Mede se a **descrição** da skill faz o agente carregá-la nos pedidos certos e deixá-la de lado nos pedidos errados.

## Como foi medido

- [casos.json](casos.json): 12 pedidos, 6 em que a skill deve disparar (P1–P6) e 6 em que não deve (N1–N6). Os negativos são parecidos de propósito: tocam em agendamento, testes, SPEC, DTO, LLM e banco, mas não são regra de agendamento.
- [rodar.mjs](rodar.mjs): para cada pedido, chama o Claude Code sem conversa (`claude -p ... --model haiku --output-format json`), fora do repositório, mostrando só o nome e a descrição da skill, e pergunta: "você carregaria essa skill para este pedido? SIM ou NAO". Roda 4 chamadas por vez.
- Modelo: `haiku` (claude-haiku-5-5). Data: 07/12/2026.
- Positivo = disparou. Precisão = disparos certos ÷ disparos. Recall = disparos certos ÷ casos em que devia disparar.

Para repetir:

```bash
node .agents/skills/nova-regra-agendamento/evals/rodar.mjs v1
node .agents/skills/nova-regra-agendamento/evals/rodar.mjs v2
```

## Resultados

| Versão | Descrição | TP | FP | FN | TN | Precisão | Recall | F1 | Custo |
|---|---|---|---|---|---|---|---|---|---|
| v1 | "Ajuda a trabalhar com agendamento de consultas no projeto." | 6 | 5 | 0 | 1 | 0,545 | 1,000 | 0,706 | US$ 0,041 |
| v2 | descrição atual do [SKILL.md](../SKILL.md) | 6 | 0 | 0 | 6 | 1,000 | 1,000 | 1,000 | US$ 0,038 |

Dados completos: [resultado-v1.json](resultado-v1.json) e [resultado-v2.json](resultado-v2.json).

## Iteração

**v1 — descrição vaga.** Disparou em todos os positivos, mas também em 5 dos 6 negativos: corrigir teste do CI (N2), atualizar a SPEC (N3), validar campo no DTO (N4), melhorar o prompt do LLM (N5) e criar índice no banco (N6). Só o endpoint de pacientes (N1) ficou de fora. Como a descrição fala em "agendamento" de forma genérica, qualquer pedido do projeto parecia caber. Na prática isso carregaria a skill à toa, gastando contexto e empurrando o agente para um roteiro que não se aplica.

**v2 — o que mudou.**

1. Diz **o que é** uma regra de agendamento ("condição que decide se um horário pode ou não ser marcado") e dá exemplos concretos (antecedência mínima, limite por dia, almoço, feriado).
2. Cita os **lugares do código** que a skill cobre (`domain/rules/`, `AppointmentScheduler`, `SchedulingError`, `tests/unit/domain/`).
3. Tem uma lista explícita de **quando não usar**: endpoint, validação de DTO, banco, teste quebrado, SPEC, LLM.

Resultado: os 5 falsos positivos sumiram e nenhum positivo foi perdido.

## Limites desta medição

- É uma **aproximação** do disparo real. No uso de verdade, o agente vê a descrição junto com as outras skills e com o contexto da conversa, e decide sozinho se carrega; aqui a pergunta é feita de forma direta e isolada.
- São 12 casos e **uma execução** por versão, com um modelo só. F1 = 1,000 quer dizer "acertou estes 12", não "nunca erra". Os casos foram escritos por quem escreveu a descrição, o que favorece o resultado.
- A lista de "não use" da v2 cobre exatamente os tipos de pedido dos negativos. Um próximo passo honesto é acrescentar negativos de tipos que a descrição não cita (por exemplo, "mude a grade de horários do Dr. Bruno na carga inicial") e rodar em mais de um modelo.
