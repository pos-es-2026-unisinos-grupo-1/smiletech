# Plano 064 — Threat model reagrupado pelas 7 fases do ADLC

- **Issue:** #64
- **Branch:** `docs/64-threat-model-fases-adlc`
- **Aprovação:** pedido direto de Eduardo Brochado em 07/12/2026, depois de encontrar o diagrama das fases no material da aula ("achei os 7 pilares nos docs da aula"; "faz as 3 tarefas").

## Objetivo

Trocar o agrupamento do threat model: sair das 7 camadas do MAESTRO (achadas numa busca, PR #63) e usar as 7 fases do ADLC do material da aula (roteiro "ADLC ponta a ponta com Claude Code"). As ameaças e os controles continuam os mesmos.

## Passos

1. Reescrever a tabela de `docs/threat-model.md` com uma linha por fase: planejamento, especificação, testes, implementação, revisão, CI/CD e deploy, operação. A fase 0 (setup) fica citada como preparação.
2. Atualizar o slide 10 e as notas em `gerar_apresentacao.py`; gerar de novo o `.pptx` e os dois PDFs; conferir a página 10 como imagem.
3. Atualizar o `ADLC-REPORT.md` (fase 5, números e lista do que falta).
4. Depois do merge: mover a tag `entrega-final` para o novo commit e refazer o zip. Autorizado pelo Eduardo.

## Dependências novas

Nenhuma.

## Verificação

- O PDF tem 11 páginas e a página 10 cita as fases do ADLC.
- O CI do PR passa (nenhum código do `app/` muda).

## Desvios

- O material da aula não usa a palavra "pilares" e o diagrama tem 8 caixas, de 0 a 7. Ler "7 pilares" como as fases 1 a 7 é interpretação do grupo e está avisado no topo do threat model.
- Sem revisão por agente neste PR, pelo prazo.
- Durante o PR, os merges dos PRs #45 e #43 (outra disciplina) no `main` tiraram do `package-lock.json` as entradas `ip-address` e `stackframe`, e o CI passou a falhar no `npm ci` (756 pacotes em vez de 758). As duas entradas foram repostas neste PR, iguais às do commit `c6363e3`; nenhuma dependência nova.
