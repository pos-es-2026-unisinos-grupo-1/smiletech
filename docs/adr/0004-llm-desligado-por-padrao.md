# ADR 0004 — LLM desligado por padrão depois da avaliação

- **Status:** aceito
- **Data:** 2026-12-07
- **Decisores:** Grupo A (redação com Claude Code)

## Contexto

O ADR 0002 previa: "se o golden set mostrar que o modelo não supera o fallback, a decisão sobre o modelo padrão será revista num ADR próprio". A avaliação (`evals/RELATORIO.md`, 18 casos) mostrou exatamente isso:

| Execução | Acerto exato | Gate |
|---|---|---|
| Interpretador por regras | 89% | G3 (≥ 60%): passou |
| qwen2.5:3b, prompt v1 | 56% | G2 (≥ 80%): falhou |
| qwen2.5:1.5b, prompt v1 | 33% | G2: falhou |
| qwen2.5:3b, prompt v2 | 56% | G2: falhou |
| qwen2.5:1.5b, prompt v2 | 61% | G2: falhou |

Os gates G1 (contrato), G4 (prompt injection) e G5 (quedas para o fallback) passaram em todas as execuções. O modelo de 3 bilhões de parâmetros levou em média 9,6 s por pedido na máquina de referência (sem GPU).

O erro mais comum do modelo foi preencher o período a partir da hora ("às 14h" virando "tarde") e confundir dia relativo com dia da semana. A segunda versão do prompt, com uma regra e um exemplo a mais, melhorou o modelo menor e não mudou o maior. A primeira rodada está guardada em `evals/historico/`.

## Opções consideradas

1. Manter o LLM ligado por padrão, mesmo abaixo do gate.
2. Baixar o gate G2 para o modelo passar.
3. Desligar o LLM por padrão e mantê-lo como opção, até um modelo ou um desenho passar no gate.

## Decisão

Opção 3. O valor padrão e o do arquivo de exemplo passam a ser `LLM_PROVIDER=none`. Quem quiser usar o modelo local define `LLM_PROVIDER=ollama`.

O gate G2 **não foi alterado** e fica registrado como não atingido.

## Justificativa

- Um gate definido antes da implementação só serve se o resultado for respeitado. Baixar a régua depois de ver o número (opção 2) é o que a regra R2 do `AGENTS.md` proíbe.
- Com o LLM ligado, a resposta fica pior (56% a 61% contra 89%) e muito mais lenta (segundos contra milissegundos).
- A arquitetura do ADR 0002 se pagou mesmo assim: como o modelo só extrai termos e não tem ferramentas, nenhum caso de injection teve efeito, e trocar o padrão é mudar uma variável.

## Consequências

- A funcionalidade com LLM continua no código, testada e avaliável (`npm run eval -w app -- <modelo>`), mas a API responde pelo interpretador por regras a menos que seja configurada de outro jeito.
- Próximos passos para tentar passar no G2: usar o LLM só quando as regras não extraem nada (os casos G12 e G13 mostram onde ele pode ajudar); testar um modelo maior numa máquina com GPU; ampliar o golden set, que tem poucos casos de paráfrase.
- O golden set foi escrito por quem escreveu as regras, o que favorece as regras. Um conjunto com pedidos reais de pacientes provavelmente reduziria a diferença.
