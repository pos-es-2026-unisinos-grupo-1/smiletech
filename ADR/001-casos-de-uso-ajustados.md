# ADR 001: Levantamento e Especificação de Casos de Uso (Foco em Pequenas Clínicas - MVP)

## Status
**Aceito** (Alinhado com a estratégia de go-to-market focada em consultórios e pequenas clínicas)

## Contexto
Com o objetivo de iniciar o produto atendendo **pequenos consultórios e clínicas odontológicas** (visando validação rápida e facilidade de adoção) para posteriormente expandir para grandes redes, a arquitetura e o escopo funcional devem priorizar a simplicidade operacional, facilidade de uso e conformidade clínica básica (CFO/LGPD). 

Isso exige focar no núcleo indispensável para o pequeno negócio (agenda, ficha do paciente com anamnese, prontuário simples com assinatura digital e contas a pagar/receber básico) e adiar complexidades corporativas (multiunidades, controle complexo de laboratório de prótese e controle avançado de estoque).

## Decisão
Fica estabelecido o catálogo oficial de casos de uso estruturado para o **MVP (Pequenas Clínicas)**, contendo também a listagem das **Futuras Expansões** mapeadas para o roadmap de crescimento.

---

## 1. Casos de Uso do MVP (Escopo Ativo)

### Módulo 1: Autenticação e Segurança
* **UC001 - Realizar Login**: Autenticação segura com emissão de tokens JWT.
* **UC002 - Realizar Logout**: Encerramento da sessão ativa.
* **UC003 - Renovar Sessão**: Atualização automática de token de acesso.
* **UC004 - Recuperar Senha**: Redefinição de acesso segura via e-mail.

### Módulo 2: Gestão de Pacientes e Anamnese
* **UC005 - Cadastrar Paciente**: Registro inicial dos dados pessoais, convênio e contatos.
* **UC006 - Editar Paciente**: Atualização de dados cadastrais.
* **UC007 - Consultar Ficha Clínica**: Tela unificada contendo dados do paciente, histórico de consultas e tratamentos.
* **UC008 - Anexar Ficha de Anamnese (PDF)**: Associação do documento de anamnese (digitalizado em PDF e assinado fisicamente pelo paciente) ao seu cadastro. **(Essencial para segurança clínica e exigência legal do CFO)**.
* **UC009 - Listar Pacientes**: Painel de busca e paginação de clientes da clínica.
* **UC010 - Anexar Documento**: Upload de exames, radiografias e PDFs complementares na ficha do paciente.
* **UC011 - Inativar / Anonimizar Paciente**: Exclusão lógica com anonimização de dados pessoais sensíveis para conformidade com a LGPD (mantendo o prontuário sob custódia inativa da clínica).

### Módulo 3: Agenda e Lembretes
* **UC012 - Agendar Consulta**: Reserva de horários por dentista/cadeira.
* **UC013 - Reagendar Consulta**: Alteração de data/hora com validação de conflitos.
* **UC014 - Cancelar Consulta**: Desmarcação de consulta com registro de justificativa.
* **UC015 - Confirmar Consulta**: Atualização manual ou automática do status da consulta (ex: confirmado pelo paciente).
* **UC016 - Visualizar Agenda**: Exibição da grade de horários diária/semanal por profissional.
* **UC017 - Gerenciar Bloqueios de Agenda**: Bloqueio de horários (reuniões, intervalos, ausências médicas).
* **UC018 - Configurar Lembretes**: Configuração de envio automático de avisos de consulta via WhatsApp/SMS/E-mail.

### Módulo 4: Tratamentos e Odontograma
* **UC019 - Criar Plano de Tratamento**: Elaboração do orçamento e etapas de procedimentos sugeridos para o paciente.
* **UC020 - Aprovar Plano de Tratamento**: Registro (pela equipe da clínica) do aceite/aprovação do paciente na proposta de tratamento.
* **UC021 - Registrar Execução de Procedimento**: Baixa no plano de tratamento que atualiza automaticamente o histórico do paciente, o odontograma e gera o respectivo lançamento financeiro.
* **UC022 - Consultar Odontograma**: Visualização do mapa gráfico de dentes do paciente.
* **UC023 - Atualizar Odontograma**: Anotação visual e manual do estado de cada dente (ausente, canal, obturação, etc.).

### Módulo 5: Prontuário Clínico (PEP)
* **UC024 - Registrar Evolução Clínica**: Registro das ações realizadas na consulta usando o padrão estruturado SOAP, finalizado com assinatura do profissional para garantia de imutabilidade.
* **UC025 - Consultar Histórico Clínico**: Linha do tempo integrada de evoluções, exames e diagnósticos do paciente.
* **UC026 - Utilizar Template Clínico**: Uso de textos padronizados pré-cadastrados para agilizar o preenchimento da evolução.

### Módulo 6: Prescrições e Receitas
* **UC027 - Emitir e Assinar Receita Digitalmente**: Emissão de receitas integradas com assinatura e-CPF/ICP-Brasil para medicamentos controlados.
* **UC028 - Consultar Receitas Emitidas**: Histórico de receitas vinculadas ao paciente.
* **UC029 - Enviar Receita ao Paciente**: Envio prático do link da receita digital via WhatsApp/SMS.

### Módulo 7: Termos de Consentimento
* **UC030 - Criar Termo de Consentimento**: Cadastro de modelos legais de consentimento livre e esclarecido (TCLE).
* **UC031 - Anexar Termo Assinado (PDF)**: Upload e associação do termo de consentimento (assinado fisicamente pelo paciente) ao seu cadastro.
* **UC032 - Consultar Termos Assinados**: Arquivo de termos aceitos para fins legais de proteção da clínica.

### Módulo 8: Gestão Financeira Básica
* **UC033 - Gerar Cobrança**: Faturamento de planos de tratamento gerando boletos, Pix ou links de pagamento.
* **UC034 - Registrar Pagamento**: Baixa manual ou automática (via integração bancária) dos recebimentos.
* **UC035 - Consultar Histórico Financeiro**: Extrato de movimentação e saldo pendente do paciente.
* **UC036 - Registrar Despesa**: Lançamento de custos operacionais básicos da clínica (água, luz, materiais odontológicos).
* **UC037 - Gerenciar Repasse Simples**: Cadastro de percentual fixo de comissão para os dentistas associados à clínica.

### Módulo 9: Relatórios e Indicadores Simplificados
* **UC038 - Consultar Indicadores Financeiros**: Dashboard simples de faturamento, recebimentos futuros e inadimplência.
* **UC039 - Consultar Indicadores de Agenda**: Taxa de absenteísmo (faltas) e ocupação de horários.
* **UC040 - Gerar Relatórios Exportáveis**: Exportação básica de dados de pacientes, consultas e movimentações financeiras para Excel/CSV ou PDF.

### Módulo 10: Administração Geral (Single-Tenant e Perfilagem)
* **UC041 - Cadastrar Usuário**: Criação de perfis para Dentistas, Secretárias e Administradores da clínica.
* **UC042 - Gerenciar Permissões**: Atribuição de permissões básicas de acesso (RBAC).
* **UC043 - Gerenciar Configurações da Clínica**: Dados cadastrais da clínica (Tenant Master único).
* **UC044 - Consultar Logs de Auditoria**: Registro básico de quem acessou prontuários e movimentou dados financeiros.

---

## 2. Futuras Expansões (Planejado para as Fases 2 e 3)

Os seguintes recursos foram identificados como necessidades de expansão empresarial e serão implementados após a validação do MVP com os pequenos consultórios:
* **UC045 - Gerenciar Multiunidades**: Suporte para múltiplas filiais sob a mesma marca (exigido para franquias).
* **UC046 - Gerenciar Estoque de Insumos**: Controle fino de estoque mínimo, fornecedores, lotes de materiais e vencimentos.
* **UC047 - Gerenciar Pedidos de Prótese (Controle Protético)**: Integração e acompanhamento de ordens de serviço enviadas a laboratórios de prótese parceiros.
* **UC048 - Painel de Sala de Espera (Fila de Atendimento)**: Fluxo visual em tempo real do check-in do paciente até a chamada para a sala de atendimento.
* **UC049 - Gerenciar Regras de Repasse Avançadas**: Comissões escalonadas, deduções de custos de próteses ou insumos e pagamentos automáticos de parceiros.
* **UC050 - Exportação para Portabilidade Completa (LGPD)**: Rotina automatizada para exportar toda a base de dados do cliente em formato estruturado (JSON/SQL).

---

## Consequências
* **Prisma Schema Simplificado**: As tabelas de banco de dados serão mais enxutas. Não teremos tabelas de relacionamento de estoque ou pedidos de prótese na versão 1.
* **UX Direta**: O frontend focará na rapidez que o pequeno consultório (muitas vezes gerido pelo próprio dentista ou por uma única secretária) exige.
* **Agilidade no Time to Market**: Redução no tempo de desenvolvimento de semanas para dias focando apenas no core funcional.
* **RBAC Multi-Papel (Controle de Acesso)**: Para viabilizar pequenas clínicas onde o dentista acumula funções de recepcionista e administrador, o controle de acesso (RBAC) será baseado em papéis associativos/acumulativos (Roles). Um usuário pode acumular múltiplos perfis (ex: Dentista + Administrador + Recepcionista), herdando todas as permissões associadas a cada papel de forma transparente.

