# ADR 0002 — O LLM só extrai; o código calcula, valida e decide

- **Status:** aceito
- **Data:** 2026-12-07
- **Decisores:** Grupo A (redação com Claude Code)

## Contexto

A funcionalidade com LLM interpreta pedidos como "terça à tarde com a Dra. Ana". O modelo de referência roda localmente no Ollama, numa máquina sem GPU e com 8 GB de RAM, o que limita a escolha a modelos pequenos. Modelos pequenos erram aritmética de datas e inventam identificadores. O enunciado exige fallback determinístico, e os testes e o CI não podem depender de um modelo.

## Opções consideradas

1. O LLM devolve a intenção final (id do dentista e data ISO).
2. O LLM recebe ferramentas e consulta a agenda por conta própria.
3. O LLM devolve só os **termos extraídos do texto**; o código resolve dentista, data e horários.

## Decisão

Opção 3, atrás de uma interface `LlmClient` com três implementações: Ollama, desligado (`none`) e simulado (testes).

- A saída do modelo é um JSON com sete campos de domínio fechado (dentista citado, dia da semana, dia relativo, dia do mês, mês, período e hora).
- Um validador rejeita qualquer valor fora do domínio. Saída rejeitada, erro de rede ou estouro de tempo levam ao interpretador por regras.
- O cálculo de data, a resolução do dentista contra o cadastro e a busca de horários livres são feitos em código, iguais para o caminho do LLM e para o fallback.
- O endpoint é somente leitura.

## Justificativa

- Tira do modelo as tarefas em que modelos pequenos mais erram (data e identificadores).
- Reduz a superfície de prompt injection: sem ferramentas e sem texto livre na resposta, o pior que um texto malicioso consegue é uma extração errada, que ainda passa pela validação.
- O fallback e o LLM produzem a mesma estrutura, então dá para comparar os dois no mesmo golden set.
- A opção 2 foi descartada por ampliar a superfície de ataque e depender de suporte a ferramentas no modelo local.

## Consequências

- O ganho do LLM fica restrito ao que as regras não cobrem: paráfrases, erros de digitação e expressões coloquiais. Se o golden set mostrar que o modelo não supera o fallback, a decisão sobre o modelo padrão será revista num ADR próprio.
- Trocar de provedor (Ollama por uma API paga) exige só uma nova implementação de `LlmClient`.
- O prompt e o schema de extração precisam evoluir juntos; o golden set é o teste de regressão dessa dupla.
