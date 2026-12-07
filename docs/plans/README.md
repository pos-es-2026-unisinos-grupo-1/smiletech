# Planos — SmileTech Agenda IA

Cada issue do projeto de IA/ADLC tem um plano nesta pasta, escrito **antes** do código: `NNN-titulo.md`, em que `NNN` é o número da issue no GitHub. O plano diz o que será feito, em que arquivos, como será verificado e, depois da implementação, o que saiu diferente (seção "Desvios").

## Roteiro

Uma issue por linha, um PR pequeno por issue. Os números das issues são preenchidos conforme elas são abertas.

| Ordem | Entrega | Requisitos do enunciado | Issue |
|---|---|---|---|
| 1 | Especificação: SPEC, cenários BDD, ADRs, AGENTS.md | RM1, RM2 | #46 |
| 2 | Base da API (`app/`), banco, OpenAPI e CI com testes, cobertura, varredura de segredos e auditoria | RM7 | #48 |
| 3 | Dentistas e horários livres, com o domínio de agenda do SmileTech | escopo | #50 |
| 4 | Agendar e listar consultas | escopo | #52 |
| 5 | Confirmar consulta em *vibe coding* (experimento) | RM3 | #54 |
| 6 | Cancelar consulta em *spec + plano* e comparação vibe × spec | RM3 | #55 |
| 7 | Interpretar pedido com LLM, fallback e teste de prompt injection | escopo, RM9 | #58 |
| 8 | Servidor MCP próprio e uso de MCP externo | RM4 | #59 |
| 9 | Guardrail (hook) com teste | RM6 | #59 |
| 10 | Skill própria com eval de trigger | RM5 | #59 |
| 11 | Golden set e relatório de avaliação | RM10 | #58 (golden set), #59 (relatório) |
| 12 | Threat model | RM9 | #59 |
| 13 | ADLC-REPORT, README final e apresentação | RM12 | #59 |
| 14 | Apresentação em PDF e threat model no MAESTRO | RM9, RM12 | #62 |
| 15 | Threat model reagrupado pelas 7 fases do ADLC | RM9 | #64 |

A revisão por agente (RM8) e a rastreabilidade (RM11) acontecem ao longo dos PRs.

## Aprovação

Em 07/12/2026, Eduardo Souza Brochado delegou ao agente (Claude Code) a definição do escopo e deste roteiro e autorizou a abertura de issues e PRs neste repositório. Os planos individuais seguem o roteiro; quem revisa cada um fica registrado no próprio plano e no PR correspondente.
