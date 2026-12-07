# ADR 0003 — Servidor MCP sobre a camada de serviço, por stdio

- **Status:** aceito
- **Data:** 2026-12-07
- **Decisores:** Grupo A (redação com Claude Code)

## Contexto

O projeto precisa de um servidor MCP próprio, com pelo menos duas ferramentas, para que agentes consultem e usem a agenda. Há duas formas de ligá-lo ao sistema: chamando a API HTTP ou usando diretamente os serviços da aplicação.

## Decisão

O servidor MCP (`mcp_server/`) sobe um contexto de aplicação NestJS sem servidor HTTP e chama os **mesmos serviços** usados pelos controllers. O transporte é stdio, para uso local por agentes de código.

Ferramentas previstas: listar dentistas, consultar horários livres, agendar consulta e interpretar pedido. Não haverá ferramenta de cancelamento.

## Justificativa

- As regras de negócio ficam num lugar só: o que vale para a API vale para o agente.
- Stdio não abre porta de rede; quem consegue iniciar o processo já tem acesso à máquina e ao banco.
- Cancelar é a operação mais destrutiva do escopo. Deixá-la fora das ferramentas aplica o princípio do menor privilégio: um agente pode propor e agendar, mas desfazer continua sendo ação humana pela API.

## Consequências

- O servidor MCP não passa pela chave de API (não há HTTP); o controle de acesso é o do sistema operacional.
- A ferramenta de agendamento precisa de descrição clara de que **grava** dados, para o agente pedir confirmação ao usuário.
- Testes do servidor usam um cliente MCP em memória, sem processo externo.
