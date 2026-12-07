# Vibe coding × spec + plano

Comparação pedida no requisito RM3: uma funcionalidade feita em *vibe coding* e outra em *spec + plano*, com o mesmo agente, medidas do mesmo jeito.

| | Vibe | Spec + plano |
|---|---|---|
| Funcionalidade | Confirmar consulta (E6, RN-05) | Cancelar consulta (E7, RN-06, RN-07) |
| Issue e branch | #54, `feat/54-confirmar-vibe` | #55, `feat/55-cancelar-spec` |
| O que o agente recebeu | Uma frase | SPEC, cenários, `AGENTS.md` e um plano |
| Saída do agente, sem retoque | commit `6100b4b` | commit `cb0a1d4` |

Os pedidos e o comando exato estão em [prompts.md](prompts.md). Os números vêm da saída do próprio agente, guardada em [metricas-vibe.json](metricas-vibe.json) e [metricas-spec.json](metricas-spec.json).

## Como foi medido

1. Os cenários de aceitação (`features/confirmacao.feature` e `features/cancelamento.feature`) foram escritos e versionados **antes** de qualquer código, na fase de especificação. Eles são a régua dos dois lados.
2. Cada lado rodou uma vez, a partir do mesmo commit, com o mesmo modelo (`claude-sonnet-5-5`) e as mesmas permissões.
3. A saída de cada execução foi guardada num commit sem retoque. Só depois rodamos checagem de tipos, testes e cenários.
4. Cada correção necessária virou um commit separado, para o retrabalho ficar contável.

## Resultado

| Métrica | Vibe | Spec + plano |
|---|---|---|
| Tempo da execução | 52 s | 100 s |
| Turnos do agente | 28 | 29 |
| Custo da execução | US$ 0,28 | US$ 0,44 |
| Tokens de saída | 8.021 | 11.515 |
| Arquivos alterados | 4 | 8 |
| Linhas | +115 / −2 | +202 / −5 |
| Testes Jest escritos pelo agente | 7 | 15 |
| Passos BDD escritos pelo agente | não (não sabia que existiam) | sim |
| O agente rodou os testes antes de entregar? | **não** | **sim** |
| Checagem de tipos na primeira execução | passou | passou |
| Cenários de aceitação na primeira execução | **1 de 4** | **9 de 9** |
| Divergências da SPEC | 2 | 0 |
| Divergências das convenções do projeto | 1 | 0 |
| Commits de correção | 2 (+26 / −44 linhas) | 0 |
| Trabalho que ficou para depois | passos BDD (+11 linhas) | nenhum |

### O que deu errado no lado vibe

1. **Verbo errado.** O agente criou `POST /appointments/{id}/confirm`. A SPEC define `PATCH`. Três dos quatro cenários falharam por isso ("Cannot PATCH"). Corrigido em `60887a5`.
2. **Regra inventada.** O agente decidiu por conta própria que não se confirma consulta cujo horário já passou (resposta 422). A RN-05 não diz isso. Ele avisou na resposta final que era uma decisão dele, o que ajudou a achar. Corrigido em `4e22e02`.
3. **Convenção ignorada.** Usou o validador de id padrão do framework, que responde em inglês, em vez do `IdPipe` do projeto (regra R4: mensagens em português). Corrigido em `4e22e02`.
4. **Entregou sem verificar.** O agente tentou rodar os testes com comandos que não estavam na lista de permitidos (`npm --prefix app ...`) e não conhecia os comandos do projeto, que ficam no `AGENTS.md`. Os 7 testes que ele escreveu passavam, mas testavam o comportamento que ele mesmo inventou: teste verde não quis dizer requisito atendido.

Nenhum desses problemas apareceu na checagem de tipos nem nos testes do próprio agente. Só os cenários escritos antes pegaram.

### O que aconteceu no lado spec

O agente leu a SPEC, os cenários e o plano, implementou os seis passos do plano, escreveu os passos BDD e os testes, rodou tudo e entregou com 9 de 9 cenários passando. Nenhuma correção foi necessária. As decisões que ele destacou para a revisão (consulta que começa exatamente agora conta como "já passou"; espaços nas pontas do motivo não contam) já estavam cobertas pelo plano.

## Leitura dos números

- **A execução em si sai mais barata no vibe** (cerca de 36% a menos em custo e metade do tempo). O agente lê menos e escreve menos.
- **O custo aparece depois.** O lado vibe precisou de duas correções e de mais um commit para ligar os cenários; o lado spec, de nenhuma. E as correções do vibe só foram possíveis porque a especificação existia: sem os cenários, a rota com o verbo errado e a regra inventada teriam ido para a frente com todos os testes verdes.
- **O lado spec não é de graça.** Ele depende de trabalho feito antes: a seção da SPEC, os 9 cenários e o plano (cerca de 40 linhas). Esse custo não aparece na tabela, porque foi pago na fase de especificação e serve a todas as funcionalidades.

## Limites desta comparação

- É **uma execução de cada lado**. Agentes variam de uma rodada para outra; os números mostram um caso, não uma média.
- As funcionalidades são **diferentes**. Cancelar tem mais regras que confirmar, então parte da diferença de tempo e de custo vem do tamanho da tarefa, não do método. Se fosse a mesma funcionalidade, a segunda execução se beneficiaria do que já estivesse escrito.
- O agente do lado vibe viu o código existente (e copiou bem o estilo dele). Num projeto vazio o resultado do vibe tenderia a ser pior.
- O tempo humano de revisar e corrigir não foi cronometrado; por isso o retrabalho está em commits e linhas.

## Conclusão do grupo

Para este projeto, *spec + plano* custou cerca de US$ 0,16 a mais por funcionalidade e entregou certo na primeira vez. O *vibe* foi mais rápido para produzir código que **parecia** pronto: compilava, tinha testes e os testes passavam. O que faltava só ficou visível porque havia uma régua escrita antes.

Na prática, ficamos com esta regra: vibe serve para explorar e para protótipo que vai ser jogado fora; qualquer coisa que entra no `main` passa por cenário e plano. E, mesmo em vibe, o `AGENTS.md` precisa estar à vista do agente — três dos quatro problemas acima (convenção, comandos de teste, verificação antes de entregar) estão resolvidos nele.
