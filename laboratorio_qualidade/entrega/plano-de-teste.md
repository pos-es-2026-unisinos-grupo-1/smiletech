<!-- capa
instituicao: UNIVERSIDADE DO VALE DO RIO DOS SINOS (UNISINOS)
curso: ESPECIALIZAÇÃO EM ENGENHARIA DE SOFTWARE
autores: Cassio Fiuza da Silva; Eduardo Souza Brochado; Luiz Eduardo Trindade Gallas; Marcelo da Silva Caurrinhos Junior
titulo: Plano de teste do SmileTech
subtitulo: autenticação, agenda inteligente e controle de acesso (RBAC)
natureza: Plano de teste apresentado como requisito parcial para aprovação na atividade Laboratório III da Especialização em Engenharia de Software da Universidade do Vale do Rio dos Sinos (UNISINOS).
local: Porto Alegre
ano: 2026
-->

# 1. Introdução

## 1.1 Identificação do projeto

O SmileTech é um sistema de gestão para clínicas odontológicas, desenvolvido pelo Grupo 1 ao longo das Unidades Temáticas da especialização. O sistema atende várias clínicas na mesma instalação (multi-clínica) e controla o acesso por perfil: Administrador, Dentista e Recepcionista. O paciente usa um aplicativo móvel próprio.

A aplicação é um monorepo com backend em NestJS 11 e PostgreSQL (Prisma), frontend web em React 19 e aplicativo móvel em Ionic React com Capacitor 8.

Quadro: Identificação do projeto
| Item | Valor |
|---|---|
| Projeto | SmileTech, gestão de clínicas odontológicas (MVP) |
| Documento | Plano de teste, versão 1.0 |
| Base da especificação | Casos de uso UC_001 a UC_038 (docs/use-cases.md), PRD e ADRs do repositório |
| Responsável pelo plano | Cassio Fiuza da Silva (líder de testes) |
| Data | 03/10/2026 |

## 1.2 Objetivo do documento

Este plano define como o grupo vai testar uma parte do SmileTech: o que será verificado, com quais técnicas e ferramentas, por quem, em qual ambiente, em qual prazo e com quais critérios para considerar o teste concluído. Ele também traz os casos de teste funcionais, de interface e usabilidade, de segurança e de desempenho, com dados de entrada e resultado esperado.

## 1.3 Público-alvo

- Equipe de desenvolvimento do SmileTech, que corrige os defeitos e mantém os testes automatizados.
- Analistas de teste, que executam os casos e registram os incidentes.
- Product Owner (PO), que valida as divergências de especificação apontadas na seção 2.4.
- Professores e colegas da disciplina, como leitores e avaliadores.

## 1.4 Escopo

O sistema tem 38 casos de uso. Como o enunciado permite, o grupo escolheu uma parte deles. Os critérios da escolha foram dois: cobrir todos os tipos de requisito citados no enunciado (funcionalidade, interface, desempenho, segurança e controle de acesso) e aproveitar a documentação mais madura do projeto.

**Dentro do escopo**

Quadro: Casos de uso dentro do escopo
| Módulo | Casos de uso |
|---|---|
| Autenticação e Segurança | UC_001 Realizar Login, UC_002 Realizar Logout, UC_003 Recuperar Senha |
| Agenda Inteligente | UC_007 Gerenciar Agendamentos, UC_008 Visualizar Calendário, UC_009 Configurar Grade de Horários, UC_010 Bloquear Horário na Agenda |
| Administração | UC_025 Configurar Permissões (RBAC) |
| Regras globais | RG_01 a RG_05, aplicadas aos casos de uso acima |

**Fora do escopo**

- Gestão de pacientes, tratamentos, odontograma, prontuário, termos, financeiro, dashboard e relatórios (UC_004 a UC_006 e UC_011 a UC_023).
- Gestão de usuários e de clínicas (UC_024, UC_026 e UC_027). Usuários e clínicas são criados pela massa de dados, não pelos testes.
- Aplicativo móvel do paciente (UC_028 a UC_038).
- Testes de infraestrutura de produção. O projeto não tem ambiente de produção provisionado.

## 1.5 Termos e abreviações

Quadro: Termos e abreviações
| Termo | Significado |
|---|---|
| CT | Caso de teste |
| UC | Caso de uso (Use Case), conforme docs/use-cases.md |
| FA / FE | Fluxo alternativo / fluxo de exceção de um caso de uso |
| RG | Regra global da especificação de casos de uso |
| RBAC | Controle de acesso baseado em papéis (Role-Based Access Control) |
| JWT | JSON Web Token, token de sessão emitido no login |
| Grade | Horário semanal de atendimento do dentista: início, fim e intervalo entre consultas |
| Bloqueio | Período em que o dentista não aceita novos agendamentos |
| Multi-clínica | Isolamento dos dados por clínica (clinicId presente no token) |
| E2E | Teste de ponta a ponta, executado pela interface |
| SUS | System Usability Scale, questionário de usabilidade com nota de 0 a 100 |
| p95 | Percentil 95 do tempo de resposta |
| PO | Product Owner |
| HTTP | Protocolo de comunicação da API; os códigos 401, 403, 404 e 409 são respostas HTTP |
| URL | Endereço de uma página do sistema |
| ADR | Architecture Decision Record, registro de decisão de arquitetura |
| PRD | Product Requirements Document, documento de requisitos do produto |
| TDD | Test-Driven Development, desenvolvimento guiado por testes |
| ATDD | Acceptance Test-Driven Development, desenvolvimento guiado por testes de aceitação |
| API | Interface de programação usada pelo frontend para falar com o backend |
| WCAG | Web Content Accessibility Guidelines, diretrizes de acessibilidade do W3C |
| MVP | Minimum Viable Product, produto mínimo viável |

## 1.6 Documentação existente

Os casos de teste deste plano foram derivados da especificação, não do código (teste funcional, caixa-preta). Os documentos usados como base estão na seção 6.1 e seguem junto com a entrega, na pasta documentacao-projeto.

## 1.7 Evolução do plano

O plano fica versionado no repositório do projeto, em laboratorio_qualidade/entrega. Mudanças de escopo, de critério ou de casos de teste geram nova versão, registrada na tabela abaixo. As respostas do PO às divergências da seção 2.4 também geram revisão.

Quadro: Histórico de versões do plano
| Versão | Data | Autor | Descrição |
|---|---|---|---|
| 1.0 | 03/10/2026 | Cassio Fiuza da Silva | Versão inicial |

# 2. Requisitos a serem testados

## 2.1 Visão geral por tipo de requisito

Quadro: Requisitos a serem testados por tipo
| Tipo de requisito | O que será verificado |
|---|---|
| Funcionalidade | Login, logout e recuperação de senha. Criação, reagendamento, cancelamento e listagem de agendamentos. Grade de horários, bloqueios e conflitos de horário. Matriz de permissões. |
| Interface e usabilidade | Clareza das mensagens de erro, navegação por teclado, responsividade da agenda, retorno visual das ações, contraste e legibilidade das cores de status, facilidade de uso medida com usuários. |
| Segurança | Bloqueio por tentativas de login, mensagem que não revela e-mails cadastrados, token de recuperação de uso único e com validade, token inválido após logout, chamadas sem token. |
| Controle de acesso | Permissões por perfil (RG_03), isolamento entre clínicas (RG_02), dentista restrito à própria agenda, proteção do acesso do Administrador ao módulo de Permissões. |
| Desempenho | Tempo de resposta do login e da agenda com volume de dados de uma clínica movimentada, e comportamento com agendamentos simultâneos no mesmo horário. |

## 2.2 Requisitos funcionais por caso de uso

Quadro: Requisitos funcionais por caso de uso
| Caso de uso | Requisitos a verificar | Casos de teste |
|---|---|---|
| UC_001 Realizar Login | Fluxo principal; FE_01 credenciais inválidas; FE_02 bloqueio na 5ª falha em 30 minutos; FE_03 conta bloqueada; FE_04 usuário inativo; RG_05 campos obrigatórios | CT-AUT-01 a CT-AUT-09 |
| UC_002 Realizar Logout | Encerramento da sessão e invalidação do token | CT-AUT-10, CT-AUT-11 |
| UC_003 Recuperar Senha | Fluxo principal; FA_01 e-mail não cadastrado; FE_01 link expirado; FE_02 critérios de senha; token de uso único | CT-AUT-12 a CT-AUT-17 |
| UC_007 Gerenciar Agendamentos | Variantes listar, inserir, alterar e cancelar; FA_01 conflito; FE_01 fora da grade; FE_02 recusa em forçar; FE_03 horário bloqueado | CT-AGE-01 a CT-AGE-15 |
| UC_008 Visualizar Calendário | Visões dia, semana e mês; navegação; filtro por dentista; cores por status; FA_01 acesso por dentista | CT-AGE-16, CT-AGE-17 |
| UC_009 Configurar Grade de Horários | Fluxo principal; FE_01 horários inconsistentes | CT-AGE-18 a CT-AGE-20 |
| UC_010 Bloquear Horário na Agenda | Fluxo principal; FA_01 agendamentos existentes no período | CT-AGE-21 a CT-AGE-23 |
| UC_025 Configurar Permissões (RBAC) | Fluxo principal; FE_01 remoção de acesso crítico; efeito nos próximos acessos | CT-SEG-06 a CT-SEG-08 |
| RG_01, RG_02 e RG_03 | Autenticação obrigatória, isolamento entre clínicas e autorização por perfil nos módulos acima | CT-SEG-01 a CT-SEG-05 |
| RG_04 e RG_05 | Registro de data, hora e usuário nas operações; validação de campos obrigatórios | CT-AUT-01, CT-AUT-02, CT-AUT-04, CT-AGE-09, CT-AGE-12, CT-AGE-23 |

## 2.3 Requisitos não funcionais

A especificação do SmileTech não define metas numéricas de desempenho nem de usabilidade. Os valores abaixo são propostos pelo grupo, com base no uso esperado de uma clínica, e precisam ser confirmados pelo PO antes da execução.

Quadro: Metas propostas para os requisitos não funcionais
| Requisito | Meta proposta | Casos de teste |
|---|---|---|
| Tempo de resposta do login | p95 até 1 segundo com 50 usuários simultâneos | CT-DES-01 |
| Tempo de resposta da agenda | p95 até 2 segundos na listagem mensal com 1.000 agendamentos | CT-DES-02 |
| Concorrência no agendamento | Nunca criar dois agendamentos no mesmo horário do mesmo dentista sem a confirmação de conflito | CT-DES-03 |
| Usabilidade | Nota SUS de pelo menos 68 e taxa de conclusão de tarefas de pelo menos 80% | CT-USA-06 |
| Acessibilidade | Contraste mínimo de 4,5:1 (WCAG 2.1 nível AA) nos textos e nas cores de status | CT-USA-05 |

## 2.4 Divergências encontradas na revisão da especificação

Antes de escrever os casos, o grupo fez um teste estático da documentação: uma revisão em grupo dos casos de uso, do PRD e dos ADRs do escopo. A revisão encontrou divergências entre os documentos. Cada uma vira pergunta para o PO. Enquanto não houver resposta, os casos de teste seguem a decisão indicada na última coluna.

Quadro: Divergências encontradas na revisão da especificação
| ID | Divergência | Documentos | Decisão adotada nos casos |
|---|---|---|---|
| D1 | Validade do link de recuperação de senha: 15 minutos no caso de uso, 1 hora no PRD e no ADR 003 | UC_003, PRD, ADR 003 | CT-AUT-16 testa as duas fronteiras e registra o valor observado |
| D2 | Logout: o caso de uso diz que o sistema invalida o token; o PRD descreve apenas o descarte do token no frontend | UC_002, PRD | CT-AUT-11 segue o caso de uso. Se o token continuar válido, abre incidente de segurança |
| D3 | Atores da agenda: o caso de uso não inclui o Dentista entre os atores do UC_007; o ADR 007 permite que o Dentista gerencie os próprios agendamentos | UC_007, ADR 007 | Segue o ADR 007 até a resposta do PO. CT-SEG-03 cobre a restrição |
| D4 | Grade de horários: o caso de uso dá o UC_009 só ao Administrador; o ADR 007 permite que o Dentista edite a própria grade | UC_009, ADR 007 | Segue o ADR 007 até a resposta do PO. CT-SEG-01 verifica só a Recepcionista |
| D5 | O caso de uso cita "intervalo inválido" na grade, mas não define a faixa válida | UC_009 | CT-AGE-20 usa a faixa de 5 a 240 minutos e exige que o intervalo divida o período da grade em partes iguais, a confirmar com o PO |
| D6 | Regras do ADR 007 e do documento de TDD que não aparecem no caso de uso: horário alinhado ao intervalo da grade, proibição de agendar no passado, recusa do cancelamento sem motivo (o caso de uso pede o motivo, mas não diz o que ocorre se ele vier vazio) e bloqueio de alteração de agendamento cancelado ou atendido | UC_007, ADR 007, TDD | Incluídas nos casos CT-AGE-04, CT-AGE-05, CT-AGE-13 e CT-AGE-14 |
| D7 | O UC_025 descreve uma matriz de permissões configurável; o ADR 007 traz uma tabela fixa de permissões por perfil para a agenda, e nenhum ADR prevê a tela de matriz | UC_025, ADR 007 | CT-SEG-06 a CT-SEG-08 seguem o caso de uso. Se a tela não existir, ficam como Bloqueado |
| D8 | Duração do bloqueio por tentativas: não aparece no caso de uso; o PRD e o ADR 003 definem 30 minutos | UC_001, PRD, ADR 003 | CT-AUT-07 usa 30 minutos |
| D9 | Contagem para o bloqueio: o caso de uso e o PRD contam 5 falhas em 30 minutos; o ADR 003 fala em 5 falhas consecutivas | UC_001, PRD, ADR 003 | CT-AUT-06 segue o caso de uso e inclui uma variação com login correto no meio das falhas, para registrar a regra implementada |
| D10 | O UC_007 prevê na tela o alerta de conflito (FA_01), a mensagem de horário bloqueado (FE_03) e a de horário fora da grade (FE_01), e o ADR 007 e o documento de TDD acrescentam a recusa de horário já passado (D6). Pelo ADR 007, a lista de horários da interface já exclui horários ocupados, bloqueados, passados e fora da grade, então, na prática, esses fluxos só aparecem pela API ou quando outra sessão ocupa o horário enquanto o formulário está aberto | UC_007, ADR 007 | CT-AGE-02 a 06, CT-AGE-08, CT-AGE-11 e CT-AGE-21 executam esses passos pela API e conferem na interface que o horário não é oferecido. CT-AGE-06 (b) e CT-AGE-07 testam o alerta na tela com duas sessões |

# 3. Estratégias e ferramentas de teste

## 3.1 Abordagem geral

O teste combina três frentes:

- **Teste estático**, antes da execução: revisão em grupo da especificação (seção 2.4) e revisão dos casos de teste por um colega que não os escreveu (peer deskcheck). A análise estática do código já roda na esteira do projeto (ESLint e Semgrep).
- **Teste dinâmico funcional (caixa-preta)**, baseado nos casos de uso: é o núcleo do plano e gera os casos da seção 6.3.
- **Testes não funcionais**: interface e usabilidade, segurança e desempenho.

Os casos de maior risco e mais estáveis são automatizados e passam a rodar a cada pull request, como teste de regressão. Os demais são executados manualmente, seguindo o passo a passo da seção 6.3.

## 3.2 Níveis de teste

Quadro: Níveis de teste
| Nível | Objetivo no escopo | Forma de execução |
|---|---|---|
| Unidade | Regras de agenda isoladas: grade, conflito, bloqueio, horário passado | Automatizado (Jest). Parte já existe, criada na atividade de TDD |
| Integração (API) | Endpoints de autenticação, agendamentos, grade, bloqueios e permissões, com banco de teste | Automatizado (Jest e Supertest) e exploratório (Postman) |
| Sistema (E2E) | Fluxos completos pela interface web | Manual nesta rodada; automação dos casos críticos com Cypress |
| Aceitação | Cenários escritos com o PO em Gherkin (Dado, Quando, Então) | Revisão com o PO e execução dos cenários críticos |

## 3.3 Tipos de teste e técnicas

Quadro: Tipos de teste e técnicas
| Tipo de teste | Técnicas | Onde se aplica |
|---|---|---|
| Funcional | Particionamento em classes de equivalência, análise de valor limite, tabela de decisão, teste de transição de estado, cobertura dos fluxos do caso de uso | Todos os UCs do escopo |
| Interface | Verificação de campos, mensagens, estados dos botões e consistência visual entre telas | Login, recuperação de senha, agenda, grade, bloqueio, permissões |
| Usabilidade | Teste com usuários (tarefas guiadas e pensar em voz alta), questionário SUS, checklist de heurísticas | Agendar, reagendar e cancelar consultas; login |
| Acessibilidade | Inspeção automática (axe, Lighthouse) e navegação só com teclado | Login e agenda |
| Segurança | Casos negativos de autenticação e autorização, manipulação de token e de identificadores na API | UC_001 a UC_003, UC_025, RG_01, RG_02 e RG_03 |
| Desempenho | Teste de carga com usuários virtuais e teste de concorrência | Login, listagem da agenda, criação de agendamento |
| Regressão | Reexecução automática dos testes a cada pull request | Esteira do GitHub Actions |

Exemplos de aplicação das técnicas:

- **Valor limite** no bloqueio de login (4ª falha não bloqueia, 5ª bloqueia), no tamanho mínimo da senha (7 e 8 caracteres), no intervalo da grade (4, 5, 240 e 241 minutos) e nos extremos da grade (07:30, 08:00, 11:30 e 12:00).
- **Classes de equivalência** na senha nova: válida (letras e números, 8 ou mais caracteres) e inválidas (curta, só letras, só números, confirmação diferente).
- **Tabela de decisão** na criação do agendamento, abaixo.
- **Transição de estado** no agendamento: Agendado pode ir para Cancelado; Cancelado e Atendido não aceitam reagendamento nem cancelamento.

Quadro: Tabela de decisão da criação de agendamento (UC_007, variante inserir)

| Condição / ação | R1 | R2 | R3 | R4 | R5 | R6 |
|---|---|---|---|---|---|---|
| Horário no futuro | Sim | Não | Sim | Sim | Sim | Sim |
| Dentro da grade e alinhado ao intervalo | Sim | - | Não | Sim | Sim | Sim |
| Horário bloqueado | Não | - | - | Sim | Não | Não |
| Conflito com outro agendamento | Não | - | - | - | Sim | Sim |
| Usuário confirma forçar | - | - | - | - | Sim | Não |
| **Resultado** | Cria | Recusa: passado | Recusa: fora da grade | Recusa: bloqueio | Cria com conflito | Não cria |
| **Caso de teste** | CT-AGE-01 | CT-AGE-05 | CT-AGE-02 a 04 | CT-AGE-08 | CT-AGE-06 | CT-AGE-07 |

## 3.4 Cenários de aceitação em Gherkin

Os cenários críticos também são escritos em Gherkin, para revisão com o PO e para servir de base à automação (ATDD). O quadro a seguir mostra os cenários do conflito de horário e dos limites da grade. Como a interface só oferece horários disponíveis (D10), esses cenários são automatizados pela API.

Quadro: Cenários de aceitação do agendamento em Gherkin

```gherkin
Funcionalidade: Agendar consulta
  Contexto:
    Dado que a Dra. Ana atende de segunda a sexta, das 08:00 às 12:00, com intervalo de 30 minutos
    E que a Dra. Ana já tem consulta na próxima segunda-feira às 09:00

  Cenário: Agendamento forçado em horário com conflito
    Quando o sistema recebe um agendamento do Paciente Teste 02 com a Dra. Ana na próxima segunda-feira às 09:00
    Então o sistema alerta "Conflito detectado: o dentista já possui agendamento neste horário. Deseja agendar mesmo assim?"
    E nenhum agendamento é criado
    Quando o mesmo agendamento é reenviado com a confirmação do conflito
    Então o agendamento é criado com status "Agendado"

  Esquema do Cenário: Limites da grade de atendimento
    Quando o sistema recebe um agendamento com a Dra. Ana na próxima segunda-feira às <horario>
    Então o sistema responde "<resultado>"

    Exemplos:
      | horario | resultado |
      | 07:30 | Horário fora da grade de atendimento do dentista selecionado. |
      | 08:00 | Agendamento criado com sucesso. |
      | 11:30 | Agendamento criado com sucesso. |
      | 12:00 | Horário fora da grade de atendimento do dentista selecionado. |
```

## 3.5 Gestão de incidentes

Toda falha encontrada vira um incidente registrado no GitHub Issues do repositório, com o modelo da seção 6.4. O grupo escolheu o GitHub Issues em vez de uma planilha porque ele controla o fluxo do incidente e se vincula aos pull requests de correção.

**Ciclo de vida:** Novo, Aberto, Em análise, Em correção, Em verificação e Fechado. Um incidente pode ir para Rejeitado (não é defeito ou é duplicado) ou voltar de Em verificação para Em análise quando a correção falha.

**Severidade**

Quadro: Níveis de severidade dos incidentes
| Nível | Descrição |
|---|---|
| S1 Crítico | O sistema ou a funcionalidade para por completo, sem alternativa. Inclui falhas de segurança que expõem dados ou acesso. |
| S2 Prioritário | Falha com alternativa manual para obter o resultado esperado. |
| S3 Regular | Não impede o uso, mas gera resultado incompleto ou inconsistente, ou prejudica a usabilidade. |
| S4 Pouca importância | Não prejudica o uso e é fácil de contornar. Inclui textos e ajustes visuais. |
| S5 Sugestão | Pedido de melhoria. |
Fonte: Adaptado do material da disciplina sobre gerenciamento de incidentes.

**Prioridade:** P1 resolver imediatamente, P2 alta, P3 fila normal, P4 baixa, P5 avaliar para depois.

Regras do relato: título específico, passos numerados para reproduzir, dados usados, resultado esperado e obtido, ambiente e evidência (print, vídeo ou log). O relato diz o que está errado, não como corrigir. Antes de abrir, o analista confere se o incidente já foi registrado.

Defeitos recorrentes passam por análise de causa raiz (5 porquês) na avaliação dos resultados, para gerar ações de melhoria no processo.

## 3.6 Métricas e acompanhamento

Quadro: Métricas de acompanhamento
| Métrica | Uso |
|---|---|
| Casos especificados, executados, aprovados, reprovados e bloqueados | Progresso diário da execução |
| Cobertura de requisitos (fluxos dos UCs com pelo menos um caso executado) | Critério de finalização |
| Incidentes abertos por severidade e prioridade | Critério de finalização e risco residual |
| Defeitos por caso de uso | Indica as áreas mais frágeis para a regressão |
| Taxa de reprovação na reexecução (correções que falham) | Qualidade das correções |
| Tempo médio entre abertura e fechamento dos incidentes | Capacidade da equipe |
| Falhas escapadas (encontradas depois da rodada de testes) | Qualidade do próprio teste |

O líder de testes atualiza o painel de execução diariamente e publica um resumo ao fim de cada semana. O relatório final consolida as métricas.

## 3.7 Critérios de entrada, suspensão e finalização

**Entrada:** ambiente de teste no ar com a massa de dados M1 carregada; versão a testar identificada por commit; divergências D1 a D10 enviadas ao PO.

**Suspensão:** defeito S1 que impede o login ou a criação de agendamentos; ambiente indisponível por mais de meio dia. A execução é retomada quando a causa for corrigida, reexecutando os casos afetados.

**Finalização:** o teste termina quando todos os pontos abaixo forem atendidos.

- 100% dos casos de prioridade Alta executados, exceto os bloqueados por lacuna de requisito registrada e aceita pelo PO (ver D7).
- Pelo menos 95% dos casos executados, sem contar os bloqueados por lacuna de requisito aceita pelo PO. Todo caso bloqueado precisa ter justificativa registrada.
- Todos os fluxos (principal, alternativos e de exceção) dos UCs do escopo cobertos por pelo menos um caso executado, salvo os fluxos do UC_025, se a tela não existir.
- Nenhum incidente S1 aberto e nenhum S2 com prioridade P1 ou P2 aberto.
- Incidentes S3 com plano de correção aceito pelo PO.
- Metas de desempenho e usabilidade da seção 2.3 atingidas, ou desvio aceito pelo PO.

Se o prazo terminar antes disso, o relatório final registra o risco residual: casos não executados e incidentes abertos.

## 3.8 Ferramentas

Quadro: Ferramentas de teste
| Ferramenta | Uso |
|---|---|
| Jest e Supertest | Testes de unidade e de API do backend (já usados no projeto) |
| Vitest | Testes de unidade do frontend (já usado no projeto) |
| Cypress | Automação E2E dos casos críticos (já usado no app móvel; a configuração no frontend web faz parte da preparação do ambiente) |
| Postman | Testes exploratórios de API e casos de segurança com token manipulado |
| Apache JMeter | Testes de carga e de concorrência (CT-DES-01 a CT-DES-03) |
| Lighthouse e axe DevTools | Acessibilidade e contraste |
| Chrome DevTools | Simulação de telas de celular e tablet |
| Mailpit | Captura dos e-mails de recuperação de senha no ambiente de teste, sem envio externo |
| GitHub Actions | Execução da regressão automática a cada pull request (esteira já existente) |
| GitHub Issues e Projects | Registro de incidentes e painel de execução |
| Google Forms | Questionário SUS do teste de usabilidade |

## 3.9 Riscos do teste

Quadro: Riscos do teste
| Risco | Impacto | Resposta |
|---|---|---|
| Divergências D1 a D10 sem resposta do PO | Casos com resultado esperado incerto | Seguir a decisão da seção 2.4 e registrar a resposta numa nova versão do plano |
| Tela de permissões (UC_025) não implementada | CT-SEG-06 a CT-SEG-08 bloqueados | Registrar como Bloqueado e reportar como lacuna de requisito |
| Casos que dependem do tempo (bloqueio de 30 minutos, validade do link) | Execução lenta | Ajustar a data dos registros no banco de teste, com o apoio do desenvolvedor |
| Pouca disponibilidade de participantes para o teste de usabilidade | Amostra pequena | Mínimo de 5 participantes, todos de fora do grupo; convidar colegas de outras turmas |

# 4. Equipe e infraestrutura

## 4.1 Equipe

Quadro: Papéis da equipe de teste
| Papel | Responsável | Atividades |
|---|---|---|
| Líder de testes | Cassio Fiuza da Silva | Planejamento, acompanhamento das métricas, contato com o PO, relatório final. Conduz o teste de usabilidade |
| Analista de testes | Eduardo Souza Brochado | Revisão da especificação, escrita e execução dos casos funcionais, de interface e de controle de acesso |
| Analista de testes (automação e desempenho) | Luiz Eduardo Trindade Gallas | Automação com Jest, Supertest e Cypress; testes de carga e de concorrência com JMeter |
| Desenvolvedor de apoio e Product Owner | Marcelo da Silva Caurrinhos Junior | Ambiente, massa de dados e correção de defeitos. Como PO, responde às divergências e aceita os critérios e os desvios |
| Participantes do teste de usabilidade | 5 pessoas de fora do grupo | Execução das tarefas e resposta ao questionário SUS |

A distribuição dos papéis é fictícia, feita para esta atividade. Como o grupo tem quatro pessoas, o papel de PO foi acumulado pelo desenvolvedor de apoio, que não escreve nem executa casos de teste. A revisão por pares dos casos (peer deskcheck) é cruzada: o líder revisa os casos do analista de automação e o analista de automação revisa os do analista de testes.

## 4.2 Hardware

Quadro: Equipamentos utilizados nos testes
| Equipamento | Especificação | Uso no teste |
|---|---|---|
| Estação Linux | AMD Ryzen 7, 32 GB de RAM, Linux (Fedora 44), Docker | Hospeda o ambiente de teste em containers. Execução manual em Chrome e Firefox |
| Estação Windows | Intel Core i7-11700K, 32 GB de RAM DDR4 3200 MHz (4 x 8 GB), Windows 11 | Máquina do teste de carga com JMeter, separada da que hospeda a aplicação. Execução manual em Chrome e Firefox |
| Notebook Mac | MacBook com chip Apple M3, 16 GB de RAM, macOS | Execução manual em Safari e automação com Cypress |
| Celular iOS | iPhone 14 com iOS 27 | Interface e responsividade no Safari móvel |
| Celular Android | Motorola Edge 60 Pro com Android 15 ou superior | Interface e responsividade no Chrome móvel |
| Tablet | Não previsto | Larguras de tablet simuladas no Chrome DevTools |

Todos os equipamentos usam a mesma rede local durante a execução, para que os celulares e a máquina de carga acessem o ambiente hospedado na estação Linux.

## 4.3 Software e ambiente

- Ambiente de teste em containers (compose.demo.yml do repositório), com banco PostgreSQL e volume próprios, separados do ambiente de desenvolvimento.
- Massa de dados fictícia M1 (seção 6.3), carregada por script. Nenhum dado real de paciente ou de clínica é usado nos testes.
- Navegadores Google Chrome, Mozilla Firefox e Safari (macOS e iOS), versões atuais.
- Ferramentas da seção 3.8.

## 4.4 Materiais

- Este plano e os casos de teste da seção 6.3.
- Roteiro e termo de participação do teste de usabilidade.
- Modelo de relatório de incidente (seção 6.4).
- Documentação do projeto (seção 6.1).

# 5. Cronograma de atividades

O cronograma parte de 03/10/2026, data desta versão do plano. As durações contam só dias úteis e já descontam os feriados nacionais de 12/10, 02/11 e 20/11.

Quadro: Cronograma de atividades
| Marco | Início | Fim | Duração | Responsável |
|---|---|---|---|---|
| Planejamento do teste e revisão da especificação | 05/10/2026 | 09/10/2026 | 5 dias úteis | Cassio e Eduardo |
| Projeto dos casos de teste e revisão por pares | 13/10/2026 | 19/10/2026 | 5 dias úteis | Eduardo e Luiz (revisão: Cassio e Luiz) |
| Preparação do ambiente e da massa de dados | 20/10/2026 | 22/10/2026 | 3 dias úteis | Marcelo |
| Execução dos testes funcionais, de interface e de segurança | 23/10/2026 | 06/11/2026 | 10 dias úteis | Eduardo |
| Testes de desempenho e teste de usabilidade com usuários | 09/11/2026 | 13/11/2026 | 5 dias úteis | Luiz e Cassio |
| Reteste das correções e regressão | 16/11/2026 | 23/11/2026 | 5 dias úteis | Eduardo e Luiz |
| Avaliação dos resultados e relatório final | 24/11/2026 | 26/11/2026 | 3 dias úteis | Cassio |

# 6. Documentação complementar

## 6.1 Documentos do projeto

Os documentos abaixo foram produzidos nas Unidades Temáticas anteriores.

Quadro: Documentos do projeto
| Documento | Conteúdo | Local no repositório |
|---|---|---|
| Especificação de casos de uso | UC_001 a UC_038, regras globais, matriz ator por caso de uso | docs/use-cases.md |
| PRD | Regras de negócio, roteiro de aceitação, roadmap | docs/prd.md |
| ADR 003 | Autenticação local com JWT, bloqueio por tentativas, recuperação de senha | ADR/003-arquitetura-autenticacao-e-seguranca.md |
| ADR 006 | Multi-clínica e controle de acesso hierárquico | ADR/006-arquitetura-multi-clinicas-e-controle-acesso-hierarquico.md |
| ADR 007 | Agenda, grade de horários, bloqueios e permissões da agenda | ADR/007-agenda-e-gestao-de-horarios.md |
| Análise e Modelagem, Etapa 1 | Descrição do sistema e diagramas de casos de uso por ator | Análise e Modelagem de Sistemas/ |
| Atividade de TDD | Requisito "agendar consulta", cenários de aceitação e testes | docs/TDD/TDD-Agendar-Consulta-SmileTech.pdf |

## 6.2 Rastreabilidade

Quadro: Matriz de rastreabilidade entre requisitos e casos de teste
| Requisito | Fluxo | Casos de teste |
|---|---|---|
| UC_001 | Fluxo principal | CT-AUT-01, CT-USA-01, CT-USA-02, CT-DES-01 |
| UC_001 | FE_01 | CT-AUT-02, CT-AUT-03, CT-AUT-05, CT-AUT-08, CT-USA-01 |
| UC_001 | FE_02 e FE_03 | CT-AUT-06, CT-AUT-07 |
| UC_001 | FE_04 | CT-AUT-09 |
| UC_002 | Fluxo principal | CT-AUT-10, CT-AUT-11 |
| UC_003 | Fluxo principal | CT-AUT-12, CT-AUT-14, CT-AUT-17 |
| UC_003 | FA_01 | CT-AUT-13 |
| UC_003 | FE_01 | CT-AUT-16 |
| UC_003 | FE_02 | CT-AUT-15, CT-USA-01 |
| UC_007 | Variante inserir | CT-AGE-01 a CT-AGE-05, CT-AGE-09, CT-USA-04 |
| UC_007 | FA_01 e FE_02 | CT-AGE-06, CT-AGE-07, CT-DES-03 |
| UC_007 | FE_01 | CT-AGE-02, CT-AGE-03 |
| UC_007 | FE_03 | CT-AGE-08, CT-AGE-21 |
| UC_007 | Variante alterar | CT-AGE-10, CT-AGE-11, CT-AGE-14 |
| UC_007 | Variante cancelar | CT-AGE-12, CT-AGE-13, CT-AGE-14 |
| UC_007 | Variante listar | CT-AGE-15, CT-DES-02 |
| UC_008 | Fluxo principal e FA_01 | CT-AGE-16, CT-AGE-17, CT-USA-03, CT-USA-05 |
| UC_009 | Fluxo principal e FE_01 | CT-AGE-18, CT-AGE-19, CT-AGE-20 |
| UC_010 | Fluxo principal e FA_01 | CT-AGE-21, CT-AGE-22, CT-AGE-23 |
| UC_025 | Fluxo principal e FE_01 | CT-SEG-06, CT-SEG-07, CT-SEG-08 |
| RG_01 | Autenticação obrigatória | CT-SEG-05 |
| RG_02 | Isolamento multi-clínica | CT-SEG-04 |
| RG_03 | Autorização por perfil | CT-SEG-01, CT-SEG-02, CT-SEG-03, CT-SEG-08 |
| RG_04 | Auditoria | CT-AUT-01, CT-AUT-02, CT-AGE-12 |
| RG_05 | Validação de dados | CT-AUT-04, CT-AGE-09, CT-AGE-23 |
| Usabilidade | Teste com usuários | CT-USA-06 |

## 6.3 Casos de teste

**Massa de dados M1.** Todos os dados são fictícios. Os casos de teste se referem a eles pelos nomes abaixo.

Quadro: Massa de dados M1
| Item | Dados |
|---|---|
| Clínica A | Clínica Sorriso Teste |
| Clínica B | Clínica Dente Feliz Teste |
| Administrador (Clínica A) | admin@sorriso.test, senha Senha123 |
| Recepcionista (Clínica A) | recepcao@sorriso.test, senha Senha123 |
| Dra. Ana, dentista (Clínica A) | ana@sorriso.test, senha Senha123. Grade de segunda a sexta, das 08:00 às 12:00, intervalo de 30 minutos |
| Dr. Bruno, dentista (Clínica A) | bruno@sorriso.test, senha Senha123. Grade de segunda a sexta, das 13:00 às 18:00, intervalo de 30 minutos |
| Usuário inativo (Clínica A) | inativo@sorriso.test, senha Senha123, status desativado |
| Recepcionista (Clínica B) | recepcao@dentefeliz.test, senha Senha123 |
| Pacientes (Clínica A) | Paciente Teste 01, Paciente Teste 02, Paciente Teste 03 |
| Data D | Próxima segunda-feira, sempre no futuro em relação à execução |
| Status | Um agendamento em cada status (Agendado, Confirmado, Atendido, Cancelado), do Paciente Teste 03 com o Dr. Bruno, na semana anterior a D, inseridos pelo script da massa, já que o sistema não tem tela nem endpoint para confirmar ou marcar atendimento (ADR 007). Nenhum agendamento da massa cai em D |

Prioridade dos casos: **Alta** (bloqueia o uso ou afeta a segurança), **Média** (regra de negócio com alternativa) e **Baixa** (ajuste de interface ou conveniência).

### 6.3.1 Autenticação e segurança (UC_001, UC_002, UC_003)

| Campo | Especificação |
|---|---|
| ID | CT-AUT-01 |
| Requisito | UC_001, fluxo principal; PRD (registro da tentativa) |
| Objetivo | Verificar o login com credenciais válidas de usuário ativo |
| Técnica / prioridade | Classe válida / Alta |
| Pré-condições | Massa M1 carregada. Usuário fora do sistema, na página de login |
| Dados de entrada | E-mail ana@sorriso.test; senha Senha123 |
| Resultado esperado | Acesso liberado e redirecionamento para o Dashboard. A tentativa bem-sucedida é registrada |

| Campo | Especificação |
|---|---|
| ID | CT-AUT-02 |
| Requisito | UC_001, FE_01 |
| Objetivo | Verificar a recusa de senha incorreta |
| Técnica / prioridade | Classe inválida / Alta |
| Pré-condições | Nenhuma tentativa falha para o e-mail nos últimos 30 minutos |
| Dados de entrada | E-mail ana@sorriso.test; senha Errada123 |
| Resultado esperado | Mensagem "E-mail ou senha incorretos." e permanência na página de login. Data, hora e e-mail da tentativa ficam registrados |

| Campo | Especificação |
|---|---|
| ID | CT-AUT-03 |
| Requisito | UC_001, FE_01 |
| Objetivo | Verificar que o sistema não revela se o e-mail existe |
| Técnica / prioridade | Classe inválida / Alta |
| Pré-condições | Nenhuma |
| Dados de entrada | E-mail naoexiste@sorriso.test; senha Senha123 |
| Resultado esperado | A mesma mensagem do CT-AUT-02: "E-mail ou senha incorretos." |

| Campo | Especificação |
|---|---|
| ID | CT-AUT-04 |
| Requisito | UC_001, RG_05 |
| Objetivo | Verificar a validação de campos obrigatórios |
| Técnica / prioridade | Classe inválida / Média |
| Pré-condições | Página de login aberta |
| Dados de entrada | (a) e-mail e senha vazios; (b) e-mail preenchido e senha vazia; (c) e-mail "ana-sorriso.test" (formato inválido) e senha Senha123 |
| Resultado esperado | Nos três casos o login não é enviado, o campo com problema fica destacado e aparece mensagem de campo obrigatório ou de e-mail inválido |

| Campo | Especificação |
|---|---|
| ID | CT-AUT-05 |
| Requisito | UC_001, FE_01 |
| Objetivo | Verificar que 4 falhas em 30 minutos não bloqueiam a conta (limite inferior) |
| Técnica / prioridade | Valor limite / Alta |
| Pré-condições | Nenhuma tentativa falha para o e-mail nos últimos 30 minutos |
| Dados de entrada | 4 tentativas seguidas com ana@sorriso.test e senha Errada123; depois, 1 tentativa com a senha Senha123 |
| Resultado esperado | As 4 primeiras exibem a mensagem "E-mail ou senha incorretos." Na quinta tentativa, com a senha correta, o usuário entra no sistema |

| Campo | Especificação |
|---|---|
| ID | CT-AUT-06 |
| Requisito | UC_001, FE_02 (ver D9) |
| Objetivo | Verificar o bloqueio na 5ª falha em 30 minutos |
| Técnica / prioridade | Valor limite / Alta |
| Pré-condições | Nenhuma tentativa falha para o e-mail nos últimos 30 minutos (após o CT-AUT-05, aguardar 31 minutos ou limpar as tentativas no banco de teste) |
| Dados de entrada | (a) 5 tentativas seguidas com ana@sorriso.test e senha Errada123; (b) depois do CT-AUT-07, com a conta liberada e sem falhas recentes, 3 falhas, 1 login com Senha123 e mais 2 falhas, tudo em menos de 30 minutos |
| Resultado esperado | (a) As 4 primeiras exibem a mensagem "E-mail ou senha incorretos." A 5ª exibe "Conta bloqueada por excesso de tentativas. Contate o administrador da clínica." e a conta fica bloqueada. (b) Pelo UC_001, a conta é bloqueada na última falha. Registrar o comportamento obtido para fechar a divergência D9 com o PO |

| Campo | Especificação |
|---|---|
| ID | CT-AUT-07 |
| Requisito | UC_001, FE_03 (ver D8) |
| Objetivo | Verificar que a conta bloqueada não entra nem com a senha correta, e que o bloqueio expira em 30 minutos |
| Técnica / prioridade | Transição de estado / Alta |
| Pré-condições | Conta de ana@sorriso.test bloqueada pelo CT-AUT-06 (a) |
| Dados de entrada | (a) senha Senha123 logo após o bloqueio; (b) senha Senha123 31 minutos após a última falha |
| Resultado esperado | (a) Mensagem "Conta bloqueada. Contate o administrador da clínica." (b) Acesso liberado |

| Campo | Especificação |
|---|---|
| ID | CT-AUT-08 |
| Requisito | UC_001, FE_01 |
| Objetivo | Verificar que só as falhas dos últimos 30 minutos contam para o bloqueio |
| Técnica / prioridade | Valor limite (tempo) / Média |
| Pré-condições | Conta de ana@sorriso.test liberada (após o CT-AUT-06 (b)) e 4 falhas registradas há 31 minutos. As duas condições são preparadas ajustando as datas no banco de teste, para evitar duas esperas de 31 minutos |
| Dados de entrada | 1 tentativa com senha Errada123 |
| Resultado esperado | Mensagem "E-mail ou senha incorretos." A conta não é bloqueada |

| Campo | Especificação |
|---|---|
| ID | CT-AUT-09 |
| Requisito | UC_001, FE_04 |
| Objetivo | Verificar que usuário desativado não entra |
| Técnica / prioridade | Classe inválida / Alta |
| Pré-condições | Usuário inativo@sorriso.test com status desativado |
| Dados de entrada | E-mail inativo@sorriso.test; senha Senha123 |
| Resultado esperado | Mensagem "Conta desativada. Contate o administrador da clínica." e nenhum token emitido |

| Campo | Especificação |
|---|---|
| ID | CT-AUT-10 |
| Requisito | UC_002, fluxo principal |
| Objetivo | Verificar o encerramento da sessão pela interface |
| Técnica / prioridade | Fluxo principal / Alta |
| Pré-condições | Recepcionista logada na Agenda |
| Dados de entrada | Acionar "Sair"; em seguida, usar o botão Voltar do navegador e abrir a URL da Agenda diretamente |
| Resultado esperado | Redirecionamento para a página de login. Voltar e abrir a URL não mostram a Agenda: o sistema leva de novo para o login. Data e hora do logout ficam registradas |

| Campo | Especificação |
|---|---|
| ID | CT-AUT-11 |
| Requisito | UC_002, passo 2 (ver D2) |
| Objetivo | Verificar que o token deixa de valer após o logout |
| Técnica / prioridade | Segurança / Alta |
| Pré-condições | Token da recepcionista copiado antes do logout |
| Dados de entrada | Após o logout, requisição GET à listagem de agendamentos pelo Postman, com o token copiado |
| Resultado esperado | Resposta 401 (não autorizado). Se a resposta for 200, abrir incidente S1 de segurança |

| Campo | Especificação |
|---|---|
| ID | CT-AUT-12 |
| Requisito | UC_003, passos 1 a 8 |
| Objetivo | Verificar o envio do link de recuperação para e-mail cadastrado |
| Técnica / prioridade | Fluxo principal / Alta |
| Pré-condições | Mailpit sem mensagens |
| Dados de entrada | Em "Esqueci minha senha", informar recepcao@sorriso.test |
| Resultado esperado | Mensagem "Se o e-mail estiver cadastrado, um link de redefinição foi enviado." Um e-mail com o link chega no Mailpit para recepcao@sorriso.test |

| Campo | Especificação |
|---|---|
| ID | CT-AUT-13 |
| Requisito | UC_003, FA_01 |
| Objetivo | Verificar que a recuperação não revela se o e-mail existe |
| Técnica / prioridade | Classe inválida / Alta |
| Pré-condições | Mailpit sem mensagens |
| Dados de entrada | E-mail naoexiste@sorriso.test |
| Resultado esperado | A mesma mensagem do CT-AUT-12, no mesmo formato. Nenhum e-mail enviado |

| Campo | Especificação |
|---|---|
| ID | CT-AUT-14 |
| Requisito | UC_003, passos 9 a 15 |
| Objetivo | Verificar a redefinição com senha válida |
| Técnica / prioridade | Classe válida / Alta |
| Pré-condições | Link recebido no CT-AUT-12, dentro da validade |
| Dados de entrada | Nova senha NovaSenha1; confirmação NovaSenha1 |
| Resultado esperado | Mensagem "Senha redefinida com sucesso." e redirecionamento para o login. Login com NovaSenha1 funciona; login com Senha123 é recusado |

| Campo | Especificação |
|---|---|
| ID | CT-AUT-15 |
| Requisito | UC_003, FE_02 |
| Objetivo | Verificar os critérios mínimos da nova senha |
| Técnica / prioridade | Classes de equivalência e valor limite / Alta |
| Pré-condições | Link de recuperação válido de bruno@sorriso.test |
| Dados de entrada | (a) Abcd123 (7 caracteres); (b) abcdefgh (só letras); (c) 12345678 (só números); (d) Abcd1234 com confirmação Abcd1235; (e) Abcd1234 com confirmação igual (8 caracteres) |
| Resultado esperado | De (a) a (c): mensagem com os requisitos de senha (mínimo de 8 caracteres, letras e números) e senha não alterada. (d): mensagem de que as senhas não coincidem. (e): senha redefinida |

| Campo | Especificação |
|---|---|
| ID | CT-AUT-16 |
| Requisito | UC_003, FE_01 (ver D1) |
| Objetivo | Verificar a expiração do link de recuperação |
| Técnica / prioridade | Valor limite (tempo) / Média |
| Pré-condições | Para cada idade, um link novo gerado para recepcao@sorriso.test, com a data de criação ajustada no banco de teste. Os links são gerados e testados um por vez, porque um pedido novo pode invalidar o anterior |
| Dados de entrada | Abrir os links com idade de (a) 14 minutos; (b) 16 minutos; (c) 59 minutos; (d) 61 minutos |
| Resultado esperado | Segundo o UC_003: (a) aceito; (b), (c) e (d) mensagem "Link expirado. Solicite uma nova recuperação de senha." Registrar o resultado obtido em (b) e (c) para fechar a divergência D1 com o PO |

| Campo | Especificação |
|---|---|
| ID | CT-AUT-17 |
| Requisito | UC_003, passo 7 (uso único) |
| Objetivo | Verificar que o link não pode ser usado duas vezes |
| Técnica / prioridade | Segurança / Alta |
| Pré-condições | Link já usado com sucesso no CT-AUT-14. Executar logo após o CT-AUT-14, antes de qualquer novo pedido de recuperação para recepcao@sorriso.test |
| Dados de entrada | Abrir o mesmo link e informar a senha OutraSenha2 |
| Resultado esperado | Link recusado como inválido ou expirado. A senha continua NovaSenha1 |

### 6.3.2 Agenda inteligente (UC_007, UC_008, UC_009, UC_010)

Antes dos casos de agenda, a massa M1 é restaurada, porque os casos de autenticação alteram senhas e bloqueiam contas. Ao fim de cada caso de agenda, a massa M1 é restaurada pelo script, para que cada caso parta só do que está nas suas pré-condições. As pré-condições que vão além da massa M1 são inseridas pelo script ou pela API no início de cada caso, o que vale também para os casos das seções 6.3.3 a 6.3.5. Cancelar os agendamentos não basta, porque o cancelamento no sistema é lógico e deixaria registros Cancelados em D.

| Campo | Especificação |
|---|---|
| ID | CT-AGE-01 |
| Requisito | UC_007, variante inserir |
| Objetivo | Verificar a criação de agendamento em horário livre dentro da grade |
| Técnica / prioridade | Fluxo principal / Alta |
| Pré-condições | Recepcionista logada. Dra. Ana sem agendamentos em D |
| Dados de entrada | Paciente Teste 01; Dra. Ana; data D; horário 09:00; procedimento "Avaliação" |
| Resultado esperado | Mensagem "Agendamento criado com sucesso." O agendamento aparece na lista e no calendário com status Agendado e duração de 30 minutos |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-02 |
| Requisito | UC_007, FE_01 (ver D10) |
| Objetivo | Verificar os extremos da grade da Dra. Ana (08:00 às 12:00, intervalo de 30 minutos) |
| Técnica / prioridade | Valor limite / Alta |
| Pré-condições | Recepcionista logada. Dra. Ana sem agendamentos em D |
| Dados de entrada | Paciente Teste 01, Dra. Ana, data D, nos horários (a) 07:30; (b) 08:00; (c) 11:30; (d) 12:00. (b) e (c) pela interface; (a) e (d) pela API (Postman), porque a interface só oferece os horários disponíveis |
| Resultado esperado | (b) e (c): agendamento criado. (a) e (d): mensagem "Horário fora da grade de atendimento do dentista selecionado." e nenhum agendamento criado. Na interface, 07:30 e 12:00 não aparecem entre os horários disponíveis |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-03 |
| Requisito | UC_007, FE_01 (ver D10) |
| Objetivo | Verificar agendamento em dia sem grade |
| Técnica / prioridade | Classe inválida / Média |
| Pré-condições | Dra. Ana sem grade aos sábados |
| Dados de entrada | Pela API (Postman), porque a interface não oferece esse horário: Paciente Teste 01; Dra. Ana; sábado seguinte a D; 09:00 |
| Resultado esperado | Mensagem "Horário fora da grade de atendimento do dentista selecionado." e nenhum agendamento criado. Na interface, o sábado não oferece horários |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-04 |
| Requisito | UC_007 e ADR 007 (ver D6 e D10) |
| Objetivo | Verificar que o horário precisa coincidir com o início de um intervalo da grade |
| Técnica / prioridade | Classe inválida / Média |
| Pré-condições | Grade da Dra. Ana com intervalo de 30 minutos |
| Dados de entrada | Pela API (Postman): Paciente Teste 01; Dra. Ana; data D; 09:15 |
| Resultado esperado | Agendamento recusado com a mensagem "Horário fora da grade de atendimento do dentista selecionado." Na interface, 09:15 não aparece entre os horários disponíveis |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-05 |
| Requisito | ADR 007 e documento de TDD (ver D6 e D10) |
| Objetivo | Verificar que não é possível agendar no passado |
| Técnica / prioridade | Classe inválida / Alta |
| Pré-condições | Execução num dia útil, depois das 09:00 |
| Dados de entrada | Pela API (Postman): Paciente Teste 01; Dra. Ana; data de hoje; 08:00 |
| Resultado esperado | Mensagem "Não é possível agendar consultas em horário que já passou." e nenhum agendamento criado. Na interface, os horários já passados não aparecem entre os disponíveis |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-06 |
| Requisito | UC_007, FA_01 (ver D10) |
| Objetivo | Verificar o alerta de conflito e a criação quando o agendamento é forçado |
| Técnica / prioridade | Tabela de decisão (R5) / Alta |
| Pré-condições | Dra. Ana com agendamento do Paciente Teste 01 em D às 09:00 e livre às 10:00. Para (b), recepcionista logada em duas sessões |
| Dados de entrada | (a) Pela API (Postman), porque a interface não oferece esse horário: Paciente Teste 02; Dra. Ana; data D; 09:00. Primeiro sem forceConflict, depois com forceConflict: true. (b) Pela interface, com duas sessões e a Dra. Ana livre às 10:00: a recepcionista abre o formulário com 10:00 selecionado, outra sessão agenda o Paciente Teste 01 às 10:00, e a recepcionista confirma o agendamento do Paciente Teste 02 e, com o alerta na tela, aciona "Forçar agendamento" |
| Resultado esperado | (a) Primeira chamada: resposta 409 com code APPOINTMENT_CONFLICT e a mensagem "Conflito detectado: o dentista já possui agendamento neste horário. Deseja agendar mesmo assim?" Nenhum agendamento criado. Segunda chamada: agendamento criado com status Agendado, e os dois agendamentos aparecem no horário. Na interface, 09:00 não aparece entre os horários disponíveis. (b) O alerta de conflito aparece no formulário e, após "Forçar agendamento", o agendamento é criado com status Agendado |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-07 |
| Requisito | UC_007, FE_02 (ver D10) |
| Objetivo | Verificar que nada é criado quando a recepcionista recusa forçar o conflito |
| Técnica / prioridade | Tabela de decisão (R6) / Alta |
| Pré-condições | Recepcionista logada em duas sessões. Dra. Ana sem agendamentos em D às 10:00 |
| Dados de entrada | Pela interface, com duas sessões e a Dra. Ana livre às 10:00: a recepcionista abre o formulário com 10:00 selecionado, outra sessão agenda o Paciente Teste 01 às 10:00, e a recepcionista confirma o agendamento do Paciente Teste 02 e, com o alerta na tela, não aciona "Forçar agendamento" |
| Resultado esperado | O alerta de conflito aparece no formulário. O formulário continua com os dados preenchidos e nenhum agendamento novo é criado |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-08 |
| Requisito | UC_007, FE_03 (ver D10) |
| Objetivo | Verificar a recusa de horário bloqueado pelo dentista |
| Técnica / prioridade | Tabela de decisão (R4) / Alta |
| Pré-condições | Bloqueio da Dra. Ana em D, das 10:00 às 11:00 |
| Dados de entrada | Pela API (Postman), porque a interface não oferece esse horário: Paciente Teste 01; Dra. Ana; data D; 10:30 |
| Resultado esperado | Mensagem "Horário bloqueado pelo dentista. Escolha outro horário." e nenhum agendamento criado. Na interface, 10:00 e 10:30 não aparecem entre os horários disponíveis |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-09 |
| Requisito | UC_007, RG_05 |
| Objetivo | Verificar campos obrigatórios do agendamento |
| Técnica / prioridade | Classe inválida / Média |
| Pré-condições | Formulário de novo agendamento aberto |
| Dados de entrada | (a) sem paciente; (b) sem dentista; (c) sem data e horário. Demais campos preenchidos |
| Resultado esperado | O agendamento não é salvo. O campo vazio fica destacado com mensagem de obrigatório |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-10 |
| Requisito | UC_007, variante alterar |
| Objetivo | Verificar o reagendamento para horário livre |
| Técnica / prioridade | Fluxo principal / Alta |
| Pré-condições | Agendamento do Paciente Teste 01 com a Dra. Ana em D às 09:00 |
| Dados de entrada | Alterar o horário para 10:00 do mesmo dia |
| Resultado esperado | Mensagem "Agendamento reagendado com sucesso." O agendamento passa para 10:00 e o horário das 09:00 volta a ficar disponível |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-11 |
| Requisito | UC_007, variante alterar, passo 3.4 (ver D10) |
| Objetivo | Verificar que o reagendamento repete as validações de grade e conflito |
| Técnica / prioridade | Classe inválida / Média |
| Pré-condições | Agendamentos da Dra. Ana em D às 09:00 (Paciente Teste 01) e às 10:00 (Paciente Teste 02) |
| Dados de entrada | Pela API (Postman), porque a interface não oferece esses horários: reagendar o das 09:00 para (a) 10:00; (b) 12:30. Nas duas chamadas, sem forceConflict |
| Resultado esperado | (a) Resposta 409 com a mensagem de conflito do CT-AGE-06. (b) Mensagem "Horário fora da grade de atendimento do dentista selecionado." Nos dois casos, o agendamento continua às 09:00 |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-12 |
| Requisito | UC_007, variante cancelar |
| Objetivo | Verificar o cancelamento com motivo e a liberação do horário |
| Técnica / prioridade | Fluxo principal / Alta |
| Pré-condições | Agendamento do Paciente Teste 01 com a Dra. Ana em D às 09:00 |
| Dados de entrada | Cancelar com o motivo "Paciente pediu remarcação"; depois agendar o Paciente Teste 02 em D às 09:00 |
| Resultado esperado | Mensagem "Agendamento cancelado.", status Cancelado e motivo registrado. O cancelamento fica registrado com data, hora e usuário responsável (RG_04). O horário das 09:00 volta a aparecer entre os disponíveis, e o novo agendamento é criado sem alerta de conflito |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-13 |
| Requisito | UC_007, passo 4.3 e ADR 007 (ver D6) |
| Objetivo | Verificar que o motivo do cancelamento é obrigatório |
| Técnica / prioridade | Classe inválida / Média |
| Pré-condições | Agendamento Agendado do Dr. Bruno em D às 14:00, inserido pelo script |
| Dados de entrada | Confirmar o cancelamento com o motivo vazio |
| Resultado esperado | O cancelamento não é concluído e o campo de motivo fica destacado. O status continua Agendado |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-14 |
| Requisito | ADR 007 (ver D6) |
| Objetivo | Verificar que agendamento cancelado ou atendido não pode ser reagendado nem cancelado |
| Técnica / prioridade | Transição de estado / Média |
| Pré-condições | Agendamento Cancelado e agendamento Atendido da massa M1 |
| Dados de entrada | Para cada um, pela API (Postman): (a) reagendar para D às 14:00, horário livre da grade do Dr. Bruno; (b) cancelar com motivo |
| Resultado esperado | As duas chamadas são recusadas e os agendamentos continuam com o status original. Na interface, com a lista filtrada pela semana anterior a D, Reagendar e Cancelar não aparecem para esses agendamentos |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-15 |
| Requisito | UC_007, variante listar |
| Objetivo | Verificar os filtros da listagem |
| Técnica / prioridade | Tabela de decisão / Média |
| Pré-condições | Em D: 2 agendamentos da Dra. Ana (1 Agendado, 1 Cancelado) e 1 do Dr. Bruno (Agendado) |
| Dados de entrada | Filtros: (a) período D, todos; (b) período D e dentista Dra. Ana; (c) período D e status Cancelado |
| Resultado esperado | (a) 3 registros; (b) 2 registros; (c) 1 registro. A lista se atualiza ao mudar o filtro |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-16 |
| Requisito | UC_008, fluxo principal |
| Objetivo | Verificar as visões e a navegação do calendário |
| Técnica / prioridade | Interface / Média |
| Pré-condições | Os mesmos agendamentos das pré-condições do CT-AGE-15, inseridos pelo script, mais os agendamentos nos quatro status da massa M1, na semana anterior a D. Recepcionista logada |
| Dados de entrada | Abrir o calendário; alternar entre dia, semana e mês; navegar até a semana anterior a D e depois até D; filtrar pela Dra. Ana |
| Resultado esperado | O calendário abre no dia atual. Cada visão mostra os agendamentos do período, com cor diferente por status (Agendado, Confirmado, Atendido, Cancelado). O filtro mostra só a Dra. Ana |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-17 |
| Requisito | UC_008, FA_01 |
| Objetivo | Verificar que o dentista vê primeiro a própria agenda |
| Técnica / prioridade | Fluxo alternativo / Média |
| Pré-condições | Os mesmos agendamentos das pré-condições do CT-AGE-15, inseridos pelo script. Dra. Ana logada |
| Dados de entrada | Abrir o calendário e navegar até D; depois escolher ver a agenda de toda a clínica |
| Resultado esperado | Inicialmente só os agendamentos da Dra. Ana. Depois da troca, também os do Dr. Bruno |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-18 |
| Requisito | UC_009, fluxo principal |
| Objetivo | Verificar a configuração de uma grade válida |
| Técnica / prioridade | Fluxo principal / Alta |
| Pré-condições | Administrador logado. Dr. Bruno com a grade da massa M1 |
| Dados de entrada | Quarta-feira: início 14:00, fim 17:00, intervalo 60 minutos |
| Resultado esperado | Mensagem "Grade de horários configurada com sucesso." Na quarta-feira, os horários disponíveis do Dr. Bruno passam a ser 14:00, 15:00 e 16:00 |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-19 |
| Requisito | UC_009, FE_01 |
| Objetivo | Verificar a recusa de horário de fim igual ou anterior ao início |
| Técnica / prioridade | Valor limite / Alta |
| Pré-condições | Administrador logado, grade do Dr. Bruno aberta |
| Dados de entrada | Quinta-feira: (a) início 12:00 e fim 08:00; (b) início 08:00 e fim 08:00 |
| Resultado esperado | Nos dois casos, mensagem com o erro e grade não salva. A grade anterior continua valendo |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-20 |
| Requisito | UC_009, FE_01 (ver D5) |
| Objetivo | Verificar os limites do intervalo entre consultas |
| Técnica / prioridade | Valor limite / Média |
| Pré-condições | Administrador logado. Sexta-feira do Dr. Bruno ajustada para início 08:00 e fim 12:00 (240 minutos), diferente da massa M1 |
| Dados de entrada | Intervalo de (a) 4; (b) 5; (c) 240; (d) 241; (e) 0; (f) 50 minutos |
| Resultado esperado | (b) e (c) aceitos. (a), (d) e (e) recusados com mensagem de intervalo inválido. (f) recusado porque 50 não divide o período de 240 minutos em partes iguais. Faixa e regra a confirmar com o PO |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-21 |
| Requisito | UC_010, fluxo principal, e UC_007, FE_03 (ver D10) |
| Objetivo | Verificar o bloqueio de um período livre e o efeito na agenda |
| Técnica / prioridade | Fluxo principal / Alta |
| Pré-condições | Dra. Ana e recepcionista logadas em sessões separadas. Dra. Ana sem agendamentos em D entre 10:00 e 11:00 |
| Dados de entrada | Bloqueio em D das 10:00 às 11:00, motivo "Reunião"; depois a recepcionista abre o formulário de agendamento da Dra. Ana em D. Em seguida, tenta agendar às 10:00 pela API (Postman) |
| Resultado esperado | Mensagem "Horário bloqueado com sucesso." e bloqueio visível no calendário. Na interface, 10:00 e 10:30 deixam de aparecer entre os horários disponíveis. Pela API, o agendamento das 10:00 é recusado com a mensagem do CT-AGE-08 |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-22 |
| Requisito | UC_010, FA_01 |
| Objetivo | Verificar o alerta de agendamentos existentes no período bloqueado |
| Técnica / prioridade | Fluxo alternativo / Média |
| Pré-condições | Dra. Ana logada, com 2 agendamentos em D, às 08:00 e às 08:30 |
| Dados de entrada | Bloqueio em D das 08:00 às 09:00, motivo "Curso"; confirmar o alerta |
| Resultado esperado | Lista com os 2 agendamentos e o alerta "Existem 2 agendamento(s) neste período. Os agendamentos existentes serão mantidos, mas novos agendamentos serão impedidos." Após confirmar, os 2 agendamentos continuam ativos e o bloqueio é registrado |

| Campo | Especificação |
|---|---|
| ID | CT-AGE-23 |
| Requisito | UC_010 e RG_05 |
| Objetivo | Verificar a validação das datas do bloqueio |
| Técnica / prioridade | Classe inválida / Média |
| Pré-condições | Dra. Ana logada |
| Dados de entrada | (a) início D 11:00 e fim D 10:00; (b) motivo vazio |
| Resultado esperado | (a) Bloqueio não registrado, com o campo de data destacado e mensagem de erro. (b) O UC_010 não diz se o motivo é obrigatório; registrar o comportamento obtido e confirmar com o PO |

### 6.3.3 Controle de acesso (RG_01, RG_02, RG_03 e UC_025)

| Campo | Especificação |
|---|---|
| ID | CT-SEG-01 |
| Requisito | RG_03, UC_009 (ver D4) |
| Objetivo | Verificar que a Recepcionista não altera a grade de horários |
| Técnica / prioridade | Segurança / Alta |
| Pré-condições | Recepcionista logada |
| Dados de entrada | (a) acessar a tela de grade de horários pelo menu ou pela URL; (b) enviar pelo Postman uma alteração da grade da Dra. Ana com o token da recepcionista |
| Resultado esperado | (a) Opção de editar indisponível ou mensagem "Acesso negado". (b) Resposta 403. A grade não muda |

| Campo | Especificação |
|---|---|
| ID | CT-SEG-02 |
| Requisito | RG_03, UC_010 |
| Objetivo | Verificar que a Recepcionista não cria bloqueios |
| Técnica / prioridade | Segurança / Alta |
| Pré-condições | Recepcionista logada |
| Dados de entrada | Tentar criar bloqueio para a Dra. Ana em D das 10:00 às 11:00, pela interface e pelo Postman |
| Resultado esperado | Opção indisponível na interface. Resposta 403 na API. Nenhum bloqueio criado |

| Campo | Especificação |
|---|---|
| ID | CT-SEG-03 |
| Requisito | RG_03 e ADR 007 (ver D3) |
| Objetivo | Verificar que o dentista só altera os próprios agendamentos |
| Técnica / prioridade | Segurança / Alta |
| Pré-condições | Agendamento do Dr. Bruno em D às 14:00. Dra. Ana logada |
| Dados de entrada | Tentar cancelar o agendamento do Dr. Bruno pela API, com o token da Dra. Ana |
| Resultado esperado | Resposta 403 ou 404. O agendamento continua com status Agendado |

| Campo | Especificação |
|---|---|
| ID | CT-SEG-04 |
| Requisito | RG_02 |
| Objetivo | Verificar o isolamento entre clínicas |
| Técnica / prioridade | Segurança / Alta |
| Pré-condições | Agendamento da Clínica A com identificador conhecido. Recepcionista da Clínica B logada |
| Dados de entrada | GET, PUT e cancelamento desse agendamento pela API, com o token da recepcionista da Clínica B |
| Resultado esperado | Resposta 404 ou 403 nas três chamadas, sem nenhum dado da Clínica A no corpo da resposta. O agendamento não muda |

| Campo | Especificação |
|---|---|
| ID | CT-SEG-05 |
| Requisito | RG_01 |
| Objetivo | Verificar que a API exige token válido |
| Técnica / prioridade | Segurança / Alta |
| Pré-condições | Token expirado obtido de uma sessão anterior ou com validade reduzida no ambiente de teste |
| Dados de entrada | GET na listagem de agendamentos (a) sem token; (b) com token alterado manualmente (um caractere da assinatura trocado); (c) com token expirado |
| Resultado esperado | Resposta 401 nos três casos, sem dados de agendamento |

| Campo | Especificação |
|---|---|
| ID | CT-SEG-06 |
| Requisito | UC_025, fluxo principal (ver D7) |
| Objetivo | Verificar que a alteração da matriz de permissões vale nos próximos acessos |
| Técnica / prioridade | Fluxo principal / Alta |
| Pré-condições | Administrador logado. Recepcionista com acesso ao módulo Agenda |
| Dados de entrada | Desmarcar o acesso de RECEPTIONIST ao módulo Agenda e confirmar; a recepcionista sai e entra de novo, e tenta abrir a Agenda |
| Resultado esperado | Mensagem "Permissões atualizadas com sucesso." No novo acesso, a recepcionista recebe "Acesso negado" na Agenda. Ao final, restaurar a permissão |

| Campo | Especificação |
|---|---|
| ID | CT-SEG-07 |
| Requisito | UC_025, FE_01 (ver D7) |
| Objetivo | Verificar que o Administrador não perde o acesso ao módulo de Permissões |
| Técnica / prioridade | Classe inválida / Alta |
| Pré-condições | Administrador logado na matriz de permissões |
| Dados de entrada | Desmarcar o acesso de ADMIN ao módulo Permissões e confirmar |
| Resultado esperado | Mensagem "O papel Administrador deve manter acesso ao módulo de Permissões." Nenhuma permissão é alterada |

| Campo | Especificação |
|---|---|
| ID | CT-SEG-08 |
| Requisito | UC_025 e RG_03 (ver D7) |
| Objetivo | Verificar que só o Administrador acessa a configuração de permissões |
| Técnica / prioridade | Segurança / Alta |
| Pré-condições | Dra. Ana e a recepcionista logadas, em sessões separadas |
| Dados de entrada | Cada uma tenta abrir a tela de permissões pela URL e enviar uma alteração pela API |
| Resultado esperado | "Acesso negado" na interface e resposta 403 na API. A matriz não muda |

### 6.3.4 Interface e usabilidade

| Campo | Especificação |
|---|---|
| ID | CT-USA-01 |
| Requisito | UC_001 e UC_003, interface |
| Objetivo | Verificar a clareza das mensagens de erro |
| Técnica / prioridade | Checklist de interface / Média |
| Pré-condições | Execução dos casos CT-AUT-02, CT-AUT-04 e CT-AUT-15 |
| Dados de entrada | Observar cada mensagem exibida |
| Resultado esperado | Mensagens em português, sem termos técnicos (códigos HTTP, nomes de campos do banco), exibidas perto do campo ou do botão, legíveis e sem cobrir outros elementos |

| Campo | Especificação |
|---|---|
| ID | CT-USA-02 |
| Requisito | UC_001 e UC_007, acessibilidade |
| Objetivo | Verificar o uso só com teclado |
| Técnica / prioridade | Inspeção / Média |
| Pré-condições | Navegador sem mouse conectado |
| Dados de entrada | Fazer login e criar o agendamento do CT-AGE-01 usando só Tab, Shift+Tab, Enter, Espaço e setas |
| Resultado esperado | Tarefa concluída sem mouse. A ordem do foco segue a ordem visual e o foco é sempre visível |

| Campo | Especificação |
|---|---|
| ID | CT-USA-03 |
| Requisito | UC_007 e UC_008, responsividade |
| Objetivo | Verificar a agenda em diferentes larguras de tela |
| Técnica / prioridade | Inspeção / Média |
| Pré-condições | Os mesmos agendamentos das pré-condições do CT-AGE-15, inseridos pelo script |
| Dados de entrada | Abrir a lista de agendamentos e o calendário, navegando até D, em 360 px, 768 px e 1366 px de largura (DevTools e celulares da seção 4.2) |
| Resultado esperado | Sem rolagem horizontal da página. Botões e campos com área de toque adequada. Textos sem corte. O formulário de agendamento pode ser preenchido no celular |

| Campo | Especificação |
|---|---|
| ID | CT-USA-04 |
| Requisito | UC_007, retorno das ações |
| Objetivo | Verificar o retorno visual ao salvar e a proteção contra duplo clique |
| Técnica / prioridade | Interface / Média |
| Pré-condições | Formulário de agendamento preenchido como no CT-AGE-01 |
| Dados de entrada | Clicar em confirmar duas vezes seguidas, rapidamente |
| Resultado esperado | Indicação de processamento e botão desabilitado durante o envio. Só um agendamento criado. Mensagem de sucesso exibida |

| Campo | Especificação |
|---|---|
| ID | CT-USA-05 |
| Requisito | UC_008, cores por status |
| Objetivo | Verificar contraste e distinção das cores de status |
| Técnica / prioridade | Inspeção automatizada / Baixa |
| Pré-condições | Calendário na semana anterior a D, com os agendamentos nos quatro status da massa M1 |
| Dados de entrada | Rodar axe DevTools e Lighthouse no login e no calendário; ver o calendário com o simulador de daltonismo do Chrome |
| Resultado esperado | Nenhuma falha de contraste (mínimo de 4,5:1). Os status podem ser distinguidos sem depender só da cor (legenda, texto ou ícone) |

| Campo | Especificação |
|---|---|
| ID | CT-USA-06 |
| Requisito | Usabilidade geral da agenda |
| Objetivo | Medir a facilidade de uso com pessoas de fora do grupo |
| Técnica / prioridade | Teste com usuários e SUS / Média |
| Pré-condições | 5 participantes que não desenvolveram o sistema, preferencialmente com experiência de recepção. Massa M1 restaurada antes de cada participante |
| Dados de entrada | Tarefas: (1) entrar no sistema; (2) agendar o Paciente Teste 03 com a Dra. Ana em D às 11:00; (3) reagendar para 11:30; (4) cancelar com motivo. Sem ajuda do observador. Ao final, questionário SUS |
| Resultado esperado | Taxa de conclusão das tarefas de pelo menos 80% e nota SUS média de pelo menos 68. Os problemas observados viram incidentes de usabilidade (S3 ou S4) |

### 6.3.5 Desempenho

| Campo | Especificação |
|---|---|
| ID | CT-DES-01 |
| Requisito | Desempenho do login (meta da seção 2.3) |
| Objetivo | Medir o tempo de resposta do login sob carga |
| Técnica / prioridade | Teste de carga / Média |
| Pré-condições | 50 usuários fictícios ativos. JMeter numa máquina separada da aplicação |
| Dados de entrada | 50 usuários virtuais fazendo login em ciclo durante 10 minutos, com subida gradual em 1 minuto |
| Resultado esperado | p95 de até 1 segundo e nenhum erro além das respostas esperadas |

| Campo | Especificação |
|---|---|
| ID | CT-DES-02 |
| Requisito | Desempenho da agenda (meta da seção 2.3) |
| Objetivo | Medir o tempo de resposta da listagem mensal da agenda |
| Técnica / prioridade | Teste de carga / Média |
| Pré-condições | 1.000 agendamentos fictícios no mês, inseridos por script e distribuídos entre seis dentistas de teste com grade das 08:00 às 18:00, criados só para este caso |
| Dados de entrada | 20 usuários virtuais consultando a listagem do mês e o calendário mensal durante 10 minutos |
| Resultado esperado | p95 de até 2 segundos e nenhum erro |

| Campo | Especificação |
|---|---|
| ID | CT-DES-03 |
| Requisito | UC_007, FA_01, sob concorrência |
| Objetivo | Verificar que agendamentos simultâneos no mesmo horário não passam sem alerta de conflito |
| Técnica / prioridade | Teste de concorrência / Alta |
| Pré-condições | Dra. Ana livre em D às 11:00 |
| Dados de entrada | 10 requisições simultâneas de criação para a Dra. Ana em D às 11:00, sem a confirmação de conflito, cada uma com um paciente diferente |
| Resultado esperado | Exatamente 1 agendamento criado. As outras 9 recebem o alerta de conflito |

## 6.4 Modelo de relatório de incidente

Quadro: Modelo de relatório de incidente
| Campo | Conteúdo |
|---|---|
| Identificador | Número gerado pelo GitHub Issues |
| Título | O que falha e onde. Exemplo: "Agenda aceita horário 09:15 fora do intervalo da grade de 30 minutos" |
| Caso de teste | ID do CT que revelou a falha |
| Versão testada | Commit ou tag da versão em teste |
| Ambiente | Navegador, sistema operacional, dispositivo |
| Passos para reproduzir | Lista numerada, com os dados usados |
| Resultado esperado | Conforme o caso de teste |
| Resultado obtido | O que aconteceu, com a mensagem exibida |
| Evidência | Print, vídeo ou log (obrigatório) |
| Severidade e prioridade | S1 a S5 e P1 a P5, conforme a seção 3.5 |
| Autor e data | Quem registrou e quando |
| Situação | Novo, Aberto, Em análise, Em correção, Em verificação, Fechado ou Rejeitado |
Fonte: Adaptado de IEEE 829 e do material da disciplina sobre gerenciamento de incidentes.
