# ADR 0001 — API em `app/` com NestJS e SQLite embutido, reaproveitando o domínio de agenda

- **Status:** aceito
- **Data:** 2026-12-07
- **Decisores:** Grupo A (decisão de stack e de repositório tomada por Eduardo Brochado; redação com Claude Code)

## Contexto

O enunciado pede uma API pequena (5 a 8 endpoints) com persistência e OpenAPI, executável em até 5 comandos num ambiente limpo, numa estrutura de pastas fixa (`app/`, `tests/`, `features/`, `mcp_server/`, `evals/`). O repositório de exemplo da disciplina (TriageDesk) é em Python.

O grupo já entregou este repositório ao professor. Nele, o backend do SmileTech é NestJS 11 com TypeScript, PostgreSQL e Prisma, e as regras de agendamento estão escritas como um domínio puro e testado (`backend/src/modules/appointments/domain`, estado do commit `ad23303`).

## Opções consideradas

1. **Python + FastAPI**, seguindo o exemplo da disciplina e reescrevendo as regras.
2. **Usar o backend atual como a API do projeto**, acrescentando a funcionalidade com LLM.
3. **Nova API NestJS em `app/`**, neste repositório, reaproveitando o domínio de agenda.

## Decisão

Opção 3. A API do projeto é um workspace npm novo, `app/`, ao lado de `backend/`, `frontend/` e `mobile/`. O domínio de agendamento é **copiado e adaptado** do backend (regras de horário futuro, grade e conflito; o bloqueio de agenda fica fora por estar fora do escopo).

Persistência com o módulo embutido `node:sqlite` do Node.js, sem ORM.

## Justificativa

- O grupo precisa explicar qualquer parte do projeto no Q&A individual, e TypeScript com NestJS é a stack que todos já usam.
- Reaproveitar um domínio já testado deixa o esforço para o que a disciplina avalia: o processo com agentes.
- A opção 2 foi descartada porque o backend tem mais de 50 endpoints, perfis de acesso e multi-clínica, o que foge do envelope de 5 a 8 endpoints. Além disso, o código já existe, então não haveria como mostrar que a especificação veio antes dele.
- `node:sqlite` evita dependência nativa compilada. O npm 12 bloqueia scripts de pós-instalação por padrão, o que quebraria a instalação de `better-sqlite3` num ambiente limpo, e o Prisma exigiria um passo de geração de cliente.

## Consequências

- A estrutura pedida no enunciado fica na raiz do repositório, convivendo com as pastas do sistema. As ferramentas são do ecossistema Node: Jest no lugar de pytest e cucumber-js para os cenários BDD.
- Como workspace, as dependências de `app/` entram no `package-lock.json` da raiz e passam pela auditoria que o pipeline DevSecOps do repositório já faz.
- O projeto tem pipeline próprio, que só roda o que é dele; o pipeline DevSecOps do sistema continua como está.
- Exige Node.js 22.13 ou mais novo (recomendado: 24). O `node:sqlite` ainda é marcado como em desenvolvimento ativo na documentação do Node; o risco é aceito por ser um projeto de curso e fica isolado numa única classe de acesso ao banco.
- SQL escrito à mão: os repositórios usam sempre parâmetros, nunca concatenação de texto.
- O domínio copiado diverge do original a partir daqui; não há sincronização automática.
