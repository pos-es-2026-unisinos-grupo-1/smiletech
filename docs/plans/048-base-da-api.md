# Plano 048 — Base da API em `app/`

- **Issue:** #48
- **Branch:** `feat/48-base-api`
- **Aprovação:** roteiro delegado ao agente por Eduardo Brochado em 07/12/2026 (ver [README](README.md))

## Objetivo

Ter uma API NestJS mínima rodando em `app/`, com banco, chave de API, documentação OpenAPI e pipeline próprio, para que as próximas issues só acrescentem regra de negócio.

## Passos

1. **Workspace:** acrescentar `app` aos workspaces do `package.json` da raiz; `app/package.json` com as mesmas versões de NestJS, Jest e TypeScript do `backend/`.
2. **Configuração:** `app/src/config/app-config.ts` lê variáveis de ambiente (`PORT`, `API_KEY`, `DATABASE_PATH`) e falha na subida se `API_KEY` faltar. `app/.env.example` com valores de exemplo.
3. **Banco:** `app/src/database/` com `DatabaseService` (único ponto que importa `node:sqlite`), esquema e carga inicial da SPEC, seção 4.
4. **Saúde:** `GET /health` consulta o banco e devolve 200, ou 503 se o banco não responder.
5. **Chave de API:** guard global que compara o cabeçalho `x-api-key` em tempo constante; `/health` é marcado como público.
6. **Erros e validação:** `ValidationPipe` global com mensagem única em texto (formato da SPEC, seção 5).
7. **OpenAPI:** Swagger em `/docs` e `/docs-json`, com o esquema de segurança da chave de API.
8. **Testes** em `tests/`: configuração, banco (esquema, carga, transação), guard e `/health` de ponta a ponta. Piso de cobertura de 70% no Jest.
9. **CI:** `.github/workflows/agenda-ia.yml` com dois jobs: testes (checagem de tipos + Jest com cobertura) e segurança (gitleaks + `npm audit` do workspace).
10. **AGENTS.md:** trocar a seção "Comandos" pelos comandos reais.

## Dependências novas

| Pacote | Por quê |
|---|---|
| `@nestjs/swagger` | OpenAPI exigido pelo enunciado |
| `class-validator`, `class-transformer` | validação de entrada padrão do NestJS |

As demais já existem no repositório (usadas pelo `backend/`).

## Verificação

- `npm test -w app` passa, com cobertura ≥ 70%.
- `npm start -w app` sobe a API; `GET /health` responde 200 sem chave.
- Os dois workflows (Agenda IA e DevSecOps) ficam verdes no PR.
- Nenhum arquivo de `backend/`, `frontend/` ou `mobile/` alterado.

## Desvios

- `isolatedModules: true` no `tsconfig` do `app/`: o ts-jest exige isso com módulos `nodenext`. Não estava no plano.
- O relatório de cobertura em HTML (lcov) ficou de fora: no Windows ele falha ao gravar por causa de caminhos com `file:`. Ficam o resumo em texto e o `coverage-summary.json`, que é o que o CI usa.
- O piso de cobertura ficou em 70% para linhas, comandos e funções, e 60% para desvios (branches).
