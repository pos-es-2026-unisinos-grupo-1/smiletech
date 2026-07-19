# Casos de Uso – SmileTech (MVP)

> Especificação completa dos casos de uso do sistema **SmileTech** para gestão de clínicas odontológicas.
> **Escopo:** MVP (Escopo Ativo) · **Total:** 37 casos de uso · **12 módulos**

---

## Sumário

1. [Atores do Sistema](#1-atores-do-sistema)
2. [Regras Globais](#2-regras-globais)
3. [Diagrama Geral de Casos de Uso](#3-diagrama-geral-de-casos-de-uso)
4. [Autenticação e Segurança](#4-autenticação-e-segurança)
   - [UC_001 – Realizar Login](#uc_001--realizar-login)
   - [UC_002 – Realizar Logout](#uc_002--realizar-logout)
   - [UC_003 – Recuperar Senha](#uc_003--recuperar-senha)
5. [Gestão de Pacientes](#5-gestão-de-pacientes)
   - [UC_004 – «L-CRUD» Gerenciar Pacientes](#uc_004--l-crud-gerenciar-pacientes)
   - [UC_005 – Registrar Anamnese](#uc_005--registrar-anamnese)
   - [UC_006 – Anexar Documentos/Exames](#uc_006--anexar-documentosexames)
6. [Agenda Inteligente](#6-agenda-inteligente)
   - [UC_007 – «L-CRUD» Gerenciar Agendamentos](#uc_007--l-crud-gerenciar-agendamentos)
   - [UC_008 – Visualizar Calendário](#uc_008--visualizar-calendário)
   - [UC_009 – Configurar Grade de Horários](#uc_009--configurar-grade-de-horários)
   - [UC_010 – Bloquear Horário na Agenda](#uc_010--bloquear-horário-na-agenda)
7. [Tratamentos e Odontograma](#7-tratamentos-e-odontograma)
   - [UC_011 – «L-CRUD» Gerenciar Planos de Tratamento](#uc_011--l-crud-gerenciar-planos-de-tratamento)
   - [UC_012 – Aprovar Plano de Tratamento](#uc_012--aprovar-plano-de-tratamento)
   - [UC_013 – Registrar Procedimento no Odontograma](#uc_013--registrar-procedimento-no-odontograma)
8. [Prontuário Clínico (PEP)](#8-prontuário-clínico-pep)
   - [UC_014 – Registrar Evolução Clínica (SOAP)](#uc_014--registrar-evolução-clínica-soap)
   - [UC_015 – Consultar Histórico Clínico](#uc_015--consultar-histórico-clínico)
9. [Termos de Consentimento](#9-termos-de-consentimento)
   - [UC_016 – «L-CRUD» Gerenciar Modelos de Termos](#uc_016--l-crud-gerenciar-modelos-de-termos)
   - [UC_017 – Registrar Aceite de Termo](#uc_017--registrar-aceite-de-termo)
10. [Financeiro Básico](#10-financeiro-básico)
    - [UC_018 – «L-CRUD» Gerenciar Cobranças](#uc_018--l-crud-gerenciar-cobranças)
    - [UC_019 – Registrar Pagamento](#uc_019--registrar-pagamento)
    - [UC_020 – «L-CRUD» Gerenciar Despesas](#uc_020--l-crud-gerenciar-despesas)
    - [UC_021 – Configurar Regras de Comissão](#uc_021--configurar-regras-de-comissão)
11. [Relatórios e Administração](#11-relatórios-e-administração)
    - [UC_022 – Visualizar Dashboard](#uc_022--visualizar-dashboard)
    - [UC_023 – Gerar Relatório Financeiro](#uc_023--gerar-relatório-financeiro)
    - [UC_024 – «L-CRUD» Gerenciar Usuários](#uc_024--l-crud-gerenciar-usuários)
    - [UC_025 – Configurar Permissões (RBAC)](#uc_025--configurar-permissões-rbac)
    - [UC_026 – «L-CRUD» Gerenciar Clínicas](#uc_026--l-crud-gerenciar-clínicas)
    - [UC_027 – Alternar Contexto de Clínica](#uc_027--alternar-contexto-de-clínica)
12. [Aplicativo Móvel do Paciente](#12-aplicativo-móvel-do-paciente)
    - [UC_028 – Solicitar Código de Login (OTP)](#uc_028--solicitar-código-de-login-otp)
    - [UC_029 – Realizar Login no App (OTP)](#uc_029--realizar-login-no-app-otp)
    - [UC_030 – Consultar Perfil e Dados Pessoais (BFF)](#uc_030--consultar-perfil-e-dados-pessoais-bff)
    - [UC_031 – Consultar Agenda de Consultas (BFF)](#uc_031--consultar-agenda-de-consultas-bff)
    - [UC_032 – Consultar Financeiro do Paciente (BFF)](#uc_032--consultar-financeiro-do-paciente-bff)
    - [UC_033 – Consultar Documentos e Anamneses (BFF)](#uc_033--consultar-documentos-e-anamneses-bff)
    - [UC_034 – Realizar Check-in por Aproximação (Geofencing)](#uc_034--realizar-check-in-por-aproximação-geofencing)
    - [UC_035 – Realizar Check-in por Leitura de QR Code](#uc_035--realizar-check-in-por-leitura-de-qr-code)
    - [UC_036 – Realizar Check-in de Paciente Presencial (Agenda)](#uc_036--realizar-check-in-de-paciente-presencial-agenda)
    - [UC_037 – Receber Notificação de Chamada In-App](#uc_037--receber-notificação-de-chamada-in-app)

---

## 1. Atores do Sistema

| Ator | Descrição | Herança |
|---|---|---|
| **Recepcionista** | Responsável pelo atendimento ao público, gestão da agenda e cadastro de pacientes. | — |
| **Dentista** | Profissional clínico responsável por atendimentos, prontuário, odontograma e planos de tratamento. | — |
| **Administrador** | Proprietário ou gestor da clínica com acesso total ao sistema, incluindo financeiro, relatórios e configurações. | Herda de **Dentista** e **Recepcionista** |
| **Paciente** | Cliente da clínica que utiliza o aplicativo móvel para acessar seu histórico, dados cadastrais e realizar check-in de consultas. | — |
| **Sistema** | Ator secundário que executa ações automatizadas (geração de cobranças, registros de auditoria). | — |

---

## 2. Regras Globais

As seguintes regras se aplicam a **todos** os casos de uso, salvo indicação contrária:

| # | Regra | Descrição |
|---|---|---|
| RG_01 | **Autenticação obrigatória** | O usuário deve estar autenticado no sistema (exceções: UC_001 e UC_003). |
| RG_02 | **Isolamento multi-tenant** | Toda operação é restrita ao contexto da clínica (`clinicId`) do usuário logado. Dados de outras clínicas são inacessíveis. |
| RG_03 | **Autorização por perfil (RBAC)** | O sistema verifica se o ator possui o papel (`role`) necessário para executar a ação. Caso contrário, exibe "Acesso negado". |
| RG_04 | **Auditoria automática** | Toda operação de criação, alteração e exclusão registra automaticamente data/hora e usuário responsável. |
| RG_05 | **Validação de dados** | Campos obrigatórios são validados antes de qualquer persistência. Campos inválidos são destacados com mensagem de erro. |

---

## 3. Diagrama Geral de Casos de Uso

```mermaid
graph LR
  %% ===== ATORES =====
  Recepcionista((Recepcionista))
  Dentista((Dentista))
  Administrador((Administrador))
  SistemaAtor((Sistema))

  %% Herança
  Administrador -- "herda" --> Dentista
  Administrador -- "herda" --> Recepcionista

  %% ===== AUTENTICAÇÃO =====
  subgraph "Autenticação e Segurança"
    UC001(["UC_001 – Realizar Login"])
    UC002(["UC_002 – Realizar Logout"])
    UC003(["UC_003 – Recuperar Senha"])
  end

  Recepcionista --> UC001
  Recepcionista --> UC002
  Recepcionista --> UC003
  Dentista --> UC001
  Dentista --> UC002
  Dentista --> UC003

  %% ===== PACIENTES =====
  subgraph "Gestão de Pacientes"
    UC004(["≪L-CRUD≫ UC_004 – Gerenciar Pacientes"])
    UC005(["UC_005 – Registrar Anamnese"])
    UC006(["UC_006 – Anexar Documentos"])
  end

  Recepcionista --> UC004
  Recepcionista --> UC006
  Dentista --> UC004
  Dentista --> UC005
  Dentista --> UC006

  %% ===== AGENDA =====
  subgraph "Agenda Inteligente"
    UC007(["≪L-CRUD≫ UC_007 – Gerenciar Agendamentos"])
    UC008(["UC_008 – Visualizar Calendário"])
    UC009(["UC_009 – Configurar Grade de Horários"])
    UC010(["UC_010 – Bloquear Horário"])
  end

  Recepcionista --> UC007
  Recepcionista --> UC008
  Dentista --> UC008
  Dentista --> UC010
  Administrador --> UC009

  %% ===== TRATAMENTOS =====
  subgraph "Tratamentos e Odontograma"
    UC011(["≪L-CRUD≫ UC_011 – Gerenciar Planos de Tratamento"])
    UC012(["UC_012 – Aprovar Plano de Tratamento"])
    UC013(["UC_013 – Registrar Procedimento no Odontograma"])
  end

  Dentista --> UC011
  Dentista --> UC012
  Dentista --> UC013

  %% ===== PRONTUÁRIO =====
  subgraph "Prontuário Clínico - PEP"
    UC014(["UC_014 – Registrar Evolução Clínica SOAP"])
    UC015(["UC_015 – Consultar Histórico Clínico"])
  end

  Dentista --> UC014
  Dentista --> UC015

  %% ===== TERMOS =====
  subgraph "Termos de Consentimento"
    UC016(["≪L-CRUD≫ UC_016 – Gerenciar Modelos de Termos"])
    UC017(["UC_017 – Registrar Aceite de Termo"])
  end

  Administrador --> UC016
  Recepcionista --> UC017
  Dentista --> UC017

  %% ===== FINANCEIRO =====
  subgraph "Financeiro Básico"
    UC018(["≪L-CRUD≫ UC_018 – Gerenciar Cobranças"])
    UC019(["UC_019 – Registrar Pagamento"])
    UC020(["≪L-CRUD≫ UC_020 – Gerenciar Despesas"])
    UC021(["UC_021 – Configurar Regras de Comissão"])
  end

  Administrador --> UC018
  Administrador --> UC020
  Administrador --> UC021
  Recepcionista --> UC019

  %% Ator Sistema
  SistemaAtor -. "gera cobrança automática" .-> UC018

  %% ===== RELATÓRIOS =====
  subgraph "Relatórios e Administração"
    UC022(["UC_022 – Visualizar Dashboard"])
    UC023(["UC_023 – Gerar Relatório Financeiro"])
    UC024(["≪L-CRUD≫ UC_024 – Gerenciar Usuários"])
    UC025(["UC_025 – Configurar Permissões RBAC"])
  end

  Administrador --> UC022
  Administrador --> UC023
  Administrador --> UC024
  Administrador --> UC025
```

---

## 4. Autenticação e Segurança

### UC_001 – Realizar Login

| Campo | Descrição |
|---|---|
| **Atores** | Recepcionista, Dentista, Administrador |
| **Pré-condições** | Usuário possui cadastro ativo no sistema. |
| **Pós-condições** | Usuário é autenticado e redirecionado para a página principal. |

#### Fluxo Principal

1. Usuário acessa a página de login do sistema.
2. Sistema apresenta formulário de autenticação (e-mail e senha).
3. Usuário informa e-mail e senha.
4. Usuário solicita autenticação.
5. Sistema valida as credenciais localmente (e-mail + senha com hash PBKDF2).
6. Sistema verifica que a conta do usuário está ativa e não bloqueada.
7. Sistema emite um JWT assinado com `JWT_SECRET` e retorna ao frontend.
8. Sistema redireciona o usuário para a página principal (Dashboard).

Fim do caso de uso.

#### Fluxos de Exceção

**FE_01 – Dados inválidos (Inicia no passo 5)**
5.a.1) Sistema verifica que as credenciais estão incorretas.
5.a.2) Sistema registra a data, hora e e-mail da tentativa fracassada de login.
5.a.3) Sistema verifica que foram realizadas menos de 5 tentativas fracassadas nos últimos 30 minutos para este e-mail.
5.a.4) Sistema apresenta mensagem "E-mail ou senha incorretos."

Fim do caso de uso.

**FE_02 – Bloquear conta (Inicia no passo 5.a.3)**
5.a.3.a.1) Sistema verifica que foram realizadas 5 ou mais tentativas fracassadas nos últimos 30 minutos.
5.a.3.a.2) Sistema bloqueia a conta do usuário.
5.a.3.a.3) Sistema apresenta mensagem "Conta bloqueada por excesso de tentativas. Contate o administrador da clínica."

Fim do caso de uso.

**FE_03 – Conta bloqueada (Inicia no passo 6)**
6.a.1) Sistema verifica que a conta está bloqueada.
6.a.2) Sistema apresenta mensagem "Conta bloqueada. Contate o administrador da clínica."

Fim do caso de uso.

**FE_04 – Usuário inativo (Inicia no passo 6)**
6.b.1) Sistema verifica que o usuário está desativado.
6.b.2) Sistema apresenta mensagem "Conta desativada. Contate o administrador da clínica."

Fim do caso de uso.

---

### UC_002 – Realizar Logout

| Campo | Descrição |
|---|---|
| **Atores** | Recepcionista, Dentista, Administrador |
| **Pré-condições** | Usuário está autenticado no sistema. |
| **Pós-condições** | Sessão do usuário é encerrada. |

#### Fluxo Principal

1. Usuário indica que deseja sair do sistema.
2. Sistema invalida o token de autenticação (JWT).
3. Sistema registra data e hora do logout.
4. Sistema redireciona o usuário para a página de login.

Fim do caso de uso.

---

### UC_003 – Recuperar Senha

| Campo | Descrição |
|---|---|
| **Atores** | Recepcionista, Dentista, Administrador |
| **Pré-condições** | Usuário possui cadastro no sistema. |
| **Pós-condições** | Usuário redefine sua senha com sucesso. |

#### Fluxo Principal

1. Usuário acessa a página de login.
2. Usuário indica que deseja recuperar a senha.
3. Sistema apresenta formulário para informar o e-mail.
4. Usuário informa o e-mail cadastrado.
5. Usuário solicita a recuperação de senha.
6. Sistema verifica que o e-mail está cadastrado.
7. Sistema gera um token de recuperação de senha de uso único (expirado após 15 minutos) e envia o link de redefinição para o e-mail via SMTP (Nodemailer / Mailpit em dev).
8. Sistema apresenta mensagem "Se o e-mail estiver cadastrado, um link de redefinição foi enviado."
9. Usuário acessa o link recebido por e-mail.
10. Sistema apresenta formulário para nova senha.
11. Usuário informa a nova senha e a confirmação.
12. Sistema valida que as senhas coincidem e atendem aos critérios de segurança.
13. Sistema atualiza a senha do usuário.
14. Sistema apresenta mensagem "Senha redefinida com sucesso."
15. Sistema redireciona o usuário para a página de login.

Fim do caso de uso.

#### Fluxos Alternativos

**FA_01 – E-mail não cadastrado (Inicia no passo 6)**
6.a.1) Sistema verifica que o e-mail não está cadastrado.
6.a.2) Sistema apresenta a mesma mensagem genérica: "Se o e-mail estiver cadastrado, um link de redefinição foi enviado." (por segurança, não revela se o e-mail existe).

Fim do caso de uso.

#### Fluxos de Exceção

**FE_01 – Link expirado (Inicia no passo 9)**
9.a.1) Sistema verifica que o link de redefinição expirou.
9.a.2) Sistema apresenta mensagem "Link expirado. Solicite uma nova recuperação de senha."

Fim do caso de uso.

**FE_02 – Senha não atende critérios (Inicia no passo 12)**
12.a.1) Sistema verifica que a senha não atende os critérios mínimos de segurança (mínimo 8 caracteres, letras e números).
12.a.2) Sistema apresenta mensagem com os requisitos de senha.

Retorna ao passo 11 do fluxo principal.

---

## 5. Gestão de Pacientes

### UC_004 – «L-CRUD» Gerenciar Pacientes

| Campo | Descrição |
|---|---|
| **Atores** | Recepcionista, Dentista |
| **Pré-condições** | Usuário autenticado com perfil de Recepcionista, Dentista ou Administrador. |
| **Pós-condições** | **Variante 1 (Listar):** Os pacientes ativos da clínica são listados.<br>**Variante 2 (Inserir):** Um novo paciente é cadastrado no sistema vinculado à clínica do usuário.<br>**Variante 3 (Consultar):** Os dados completos de um paciente são exibidos.<br>**Variante 4 (Alterar):** Os dados de um paciente são atualizados.<br>**Variante 5 (Excluir):** Um paciente é desativado no sistema (soft delete). |

#### Fluxo Principal

1. Usuário acessa o módulo de Gestão de Pacientes.
2. Usuário escolhe a operação:
   - Variante "listar"
   - Variante "inserir"
   - Variante "consultar"
   - Variante "alterar"
   - Variante "excluir"

#### Variantes

**1) Variante "listar"**
1.1) Sistema apresenta lista paginada de pacientes ativos da clínica.
1.2) Usuário pode filtrar por nome, CPF ou telefone.
1.3) Sistema retorna os resultados filtrados.

Fim da variante.

**2) Variante "inserir"**
2.1) Usuário solicita a criação de um novo paciente (através de um Modal na tela de listagem).
2.2) Sistema apresenta formulário de cadastro contendo dados pessoais (nome*, e-mail, telefone, CPF, data de nascimento) e dados de endereço (CEP, logradouro, número, complemento, bairro, cidade, estado).
2.3) Usuário preenche os dados obrigatórios e opcionais.
2.3a) Ao preencher o campo de CEP com 8 dígitos, o sistema realiza uma consulta assíncrona ao serviço OpenCEP e preenche automaticamente os campos de Logradouro, Bairro, Cidade e Estado. O usuário insere apenas o Número e o Complemento.
2.3b) Usuário confirma o cadastro.
2.4) Sistema valida os dados (formato de CPF, e-mail, etc.).
2.5) Sistema verifica que não existe paciente ativo com o mesmo CPF na clínica.
2.6) Sistema persiste o paciente com endereço completo e vinculado à clínica do usuário.
2.7) Sistema apresenta mensagem "Paciente cadastrado com sucesso." e fecha o modal.

Fim da variante.

**3) Variante "consultar"**
3.1) Usuário seleciona um paciente da lista.
3.2) Sistema exibe ficha completa do paciente (dados pessoais, anamnese, documentos, histórico clínico).

Fim da variante.

**4) Variante "alterar"**
4.1) Usuário seleciona um paciente da lista.
4.2) Sistema exibe os dados atuais do paciente em modo de edição.
4.3) Usuário altera as informações desejadas e confirma.
4.4) Sistema valida os dados alterados.
4.5) Sistema atualiza o registro do paciente.
4.6) Sistema apresenta mensagem "Dados do paciente atualizados com sucesso."

Fim da variante.

**5) Variante "excluir" (desativar)**
5.1) Usuário seleciona um paciente da lista.
5.2) Usuário solicita a desativação do paciente.
5.3) Sistema solicita confirmação: "Deseja desativar este paciente? O histórico clínico será preservado."
5.4) Usuário confirma a desativação.
5.5) Sistema marca o paciente como inativo (`active = false`).
5.6) Sistema apresenta mensagem "Paciente desativado com sucesso."

Fim da variante.

#### Fluxos de Exceção

**FE_01 – CPF já cadastrado (Inicia no passo 2.5)**
2.5.a.1) Sistema verifica que já existe um paciente ativo com o mesmo CPF na clínica.
2.5.a.2) Sistema apresenta mensagem "Já existe um paciente cadastrado com este CPF."

Retorna ao passo 2.2 da variante "inserir".

**FE_02 – Dados inválidos (Inicia nos passos 2.4 ou 4.4)**
X.a.1) Sistema identifica dados inválidos (formato de CPF, e-mail malformado, etc.).
X.a.2) Sistema destaca os campos com erro e apresenta mensagens de validação específicas.

Retorna ao formulário.

---

### UC_005 – Registrar Anamnese

| Campo | Descrição |
|---|---|
| **Atores** | Dentista |
| **Pré-condições** | Paciente cadastrado e ativo. Usuário autenticado como Dentista ou Administrador. |
| **Pós-condições** | Anamnese (PDF) é registrada e vinculada ao paciente. |

#### Fluxo Principal

1. Dentista acessa a ficha do paciente.
2. Dentista seleciona a opção "Registrar Anamnese".
3. Sistema apresenta formulário para upload de arquivo (PDF).
4. Dentista seleciona o arquivo PDF da anamnese preenchida.
5. Sistema valida o arquivo (formato PDF, tamanho máximo).
6. Sistema armazena o arquivo e vincula ao paciente.
7. Sistema registra data, hora e responsável pelo upload.
8. Sistema apresenta mensagem "Anamnese registrada com sucesso."

Fim do caso de uso.

#### Fluxos Alternativos

**FA_01 – Substituir anamnese existente (Inicia no passo 2)**
2.a.1) Sistema identifica que o paciente já possui anamnese cadastrada.
2.a.2) Sistema apresenta a anamnese atual e opção "Substituir".
2.a.3) Dentista confirma que deseja substituir a anamnese.
2.a.4) Sistema mantém a versão anterior no histórico do paciente.

Retorna ao passo 3 do fluxo principal.

#### Fluxos de Exceção

**FE_01 – Arquivo inválido (Inicia no passo 5)**
5.a.1) Sistema verifica que o arquivo não é PDF ou excede o tamanho máximo permitido (10 MB).
5.a.2) Sistema apresenta mensagem "Arquivo inválido. Envie um arquivo PDF de até 10 MB."

Retorna ao passo 3 do fluxo principal.

---

### UC_006 – Anexar Documentos/Exames

| Campo | Descrição |
|---|---|
| **Atores** | Recepcionista, Dentista |
| **Pré-condições** | Paciente cadastrado e ativo. Usuário autenticado. |
| **Pós-condições** | Documento(s) ou exame(s) anexado(s) ao prontuário do paciente. |

#### Fluxo Principal

1. Usuário acessa a ficha do paciente.
2. Usuário seleciona a opção "Anexar Documento".
3. Sistema apresenta formulário de upload (arquivo, tipo de documento, descrição).
4. Usuário seleciona o(s) arquivo(s) e preenche os metadados (tipo: exame, radiografia, documento pessoal, outro).
5. Sistema valida os arquivos (formatos aceitos: PDF, JPG, PNG; tamanho máximo por arquivo: 10 MB).
6. Sistema armazena os arquivos e vincula ao paciente.
7. Sistema registra data, hora e responsável pelo upload.
8. Sistema apresenta mensagem "Documento(s) anexado(s) com sucesso."

Fim do caso de uso.

#### Fluxos de Exceção

**FE_01 – Arquivo inválido (Inicia no passo 5)**
5.a.1) Sistema verifica que algum arquivo não está em formato aceito ou excede o tamanho máximo.
5.a.2) Sistema apresenta mensagem "Formato de arquivo não suportado ou tamanho excedido. Formatos aceitos: PDF, JPG, PNG (máx. 10 MB)."

Retorna ao passo 3 do fluxo principal.

---

## 6. Agenda Inteligente

### UC_007 – «L-CRUD» Gerenciar Agendamentos

| Campo | Descrição |
|---|---|
| **Atores** | Recepcionista |
| **Pré-condições** | Usuário autenticado. Paciente e dentista cadastrados na clínica. Grade de horários do dentista configurada. |
| **Pós-condições** | **Variante 1 (Listar):** Agendamentos são exibidos conforme filtros.<br>**Variante 2 (Inserir):** Novo agendamento é criado com status "Agendado".<br>**Variante 3 (Alterar):** Agendamento é reagendado.<br>**Variante 4 (Cancelar):** Agendamento é cancelado com registro de motivo. |

#### Fluxo Principal

1. Usuário acessa o módulo de Agenda.
2. Usuário escolhe a operação:
   - Variante "listar"
   - Variante "inserir"
   - Variante "alterar"
   - Variante "cancelar"

#### Variantes

**1) Variante "listar"**
1.1) Sistema apresenta lista de agendamentos com filtros disponíveis (período, dentista, status).
1.2) Usuário pode refinar os filtros.
1.3) Sistema atualiza a listagem conforme filtros selecionados.

Fim da variante.

**2) Variante "inserir"**
2.1) Usuário solicita novo agendamento.
2.2) Sistema apresenta formulário (paciente, dentista, data, horário, tipo de procedimento, observações).
2.3) Usuário preenche os dados e confirma.
2.4) Sistema verifica que o horário está dentro da grade de atendimento do dentista selecionado.
2.5) Sistema verifica que não há conflitos de horário para o dentista.
2.6) Sistema cria o agendamento com status "Agendado".
2.7) Sistema apresenta mensagem "Agendamento criado com sucesso."

Fim da variante.

**3) Variante "alterar" (reagendar)**
3.1) Usuário seleciona um agendamento existente.
3.2) Sistema exibe os dados atuais do agendamento.
3.3) Usuário altera data, horário ou dentista e confirma.
3.4) Sistema valida a disponibilidade do novo horário (passos 2.4 e 2.5).
3.5) Sistema atualiza o agendamento.
3.6) Sistema apresenta mensagem "Agendamento reagendado com sucesso."

Fim da variante.

**4) Variante "cancelar"**
4.1) Usuário seleciona um agendamento existente.
4.2) Usuário solicita o cancelamento.
4.3) Sistema solicita confirmação e motivo do cancelamento.
4.4) Usuário confirma e informa o motivo.
4.5) Sistema altera o status do agendamento para "Cancelado" e registra o motivo.
4.6) Sistema apresenta mensagem "Agendamento cancelado."

Fim da variante.

#### Fluxos Alternativos

**FA_01 – Conflito de horário detectado (Inicia no passo 2.5)**
2.5.a.1) Sistema detecta conflito de horário com outro agendamento do dentista.
2.5.a.2) Sistema apresenta alerta: "Conflito detectado: o dentista já possui agendamento neste horário. Deseja agendar mesmo assim?"
2.5.a.3) Usuário confirma que deseja forçar o agendamento.

Retorna ao passo 2.6 da variante "inserir".

#### Fluxos de Exceção

**FE_01 – Horário fora da grade (Inicia no passo 2.4)**
2.4.a.1) Sistema verifica que o horário solicitado está fora da grade de atendimento do dentista.
2.4.a.2) Sistema apresenta mensagem "Horário fora da grade de atendimento do dentista selecionado."

Retorna ao passo 2.2 da variante "inserir".

**FE_02 – Usuário recusa forçar agendamento (Inicia no passo 2.5.a.3)**
2.5.a.3.a.1) Usuário decide não forçar o agendamento conflitante.

Retorna ao passo 2.2 da variante "inserir".

**FE_03 – Horário bloqueado (Inicia no passo 2.5)**
2.5.b.1) Sistema verifica que o horário está bloqueado pelo dentista (UC_010).
2.5.b.2) Sistema apresenta mensagem "Horário bloqueado pelo dentista. Escolha outro horário."

Retorna ao passo 2.2 da variante "inserir".

---

### UC_008 – Visualizar Calendário

| Campo | Descrição |
|---|---|
| **Atores** | Recepcionista, Dentista |
| **Pré-condições** | Usuário autenticado. |
| **Pós-condições** | Calendário visual é exibido com os agendamentos do período selecionado. |

#### Fluxo Principal

1. Usuário acessa a visualização de calendário.
2. Sistema apresenta o calendário visual com agendamentos do dia atual.
3. Usuário pode alternar entre visualizações: dia, semana ou mês.
4. Usuário pode navegar entre períodos (anterior/próximo).
5. Usuário pode filtrar por dentista específico.
6. Sistema atualiza a visualização conforme os filtros e período selecionados.
7. Agendamentos são exibidos com código de cores por status (Agendado, Confirmado, Atendido, Cancelado).

Fim do caso de uso.

#### Fluxos Alternativos

**FA_01 – Acesso por dentista (Inicia no passo 1)**
1.a.1) Dentista acessa o calendário.
1.a.2) Sistema filtra automaticamente e exibe apenas os agendamentos do dentista logado.
1.a.3) Dentista pode optar por visualizar a agenda de toda a clínica.

Retorna ao passo 2 do fluxo principal.

---

### UC_009 – Configurar Grade de Horários

| Campo | Descrição |
|---|---|
| **Atores** | Administrador |
| **Pré-condições** | Dentista cadastrado na clínica. Usuário autenticado como Administrador. |
| **Pós-condições** | Grade de horários de atendimento do dentista é configurada. |

#### Fluxo Principal

1. Administrador acessa a configuração de grade de horários.
2. Sistema apresenta lista de dentistas da clínica.
3. Administrador seleciona o dentista.
4. Sistema exibe a grade de horários atual do dentista (se houver).
5. Administrador define para cada dia da semana: horário de início, horário de fim e intervalo entre consultas (em minutos).
6. Administrador confirma a configuração.
7. Sistema valida a consistência dos dados (horário de fim > horário de início).
8. Sistema persiste a grade de horários.
9. Sistema apresenta mensagem "Grade de horários configurada com sucesso."

Fim do caso de uso.

#### Fluxos de Exceção

**FE_01 – Horários inconsistentes (Inicia no passo 7)**
7.a.1) Sistema detecta inconsistência (ex: horário de fim anterior ao de início, intervalo inválido).
7.a.2) Sistema apresenta mensagem com o erro detectado.

Retorna ao passo 5 do fluxo principal.

---

### UC_010 – Bloquear Horário na Agenda

| Campo | Descrição |
|---|---|
| **Atores** | Dentista |
| **Pré-condições** | Dentista com grade de horários configurada. Usuário autenticado como Dentista ou Administrador. |
| **Pós-condições** | Horário bloqueado na agenda, impedindo novos agendamentos naquele período. |

#### Fluxo Principal

1. Dentista acessa sua agenda (calendário).
2. Dentista seleciona o horário ou período que deseja bloquear.
3. Sistema apresenta formulário de bloqueio (data/hora início, data/hora fim, motivo).
4. Dentista preenche os dados e confirma.
5. Sistema verifica se existem agendamentos no período selecionado.
6. Sistema registra o bloqueio na agenda.
7. Sistema apresenta mensagem "Horário bloqueado com sucesso."

Fim do caso de uso.

#### Fluxos Alternativos

**FA_01 – Agendamentos existentes no período (Inicia no passo 5)**
5.a.1) Sistema detecta que existem agendamentos no período selecionado para bloqueio.
5.a.2) Sistema apresenta lista dos agendamentos afetados e alerta: "Existem N agendamento(s) neste período. Os agendamentos existentes serão mantidos, mas novos agendamentos serão impedidos."
5.a.3) Dentista confirma o bloqueio.

Retorna ao passo 6 do fluxo principal.

---

## 7. Tratamentos e Odontograma

### UC_011 – «L-CRUD» Gerenciar Planos de Tratamento

| Campo | Descrição |
|---|---|
| **Atores** | Dentista |
| **Pré-condições** | Paciente cadastrado e ativo. Usuário autenticado como Dentista ou Administrador. |
| **Pós-condições** | **Variante 1 (Listar):** Planos de tratamento do paciente são listados.<br>**Variante 2 (Inserir):** Novo plano é criado com status "Rascunho".<br>**Variante 3 (Consultar):** Detalhes do plano são exibidos.<br>**Variante 4 (Alterar):** Plano em "Rascunho" é atualizado.<br>**Variante 5 (Excluir):** Plano em "Rascunho" é removido. |

#### Fluxo Principal

1. Dentista acessa a ficha do paciente.
2. Dentista navega para a seção "Planos de Tratamento".
3. Dentista escolhe a operação:
   - Variante "listar"
   - Variante "inserir"
   - Variante "consultar"
   - Variante "alterar"
   - Variante "excluir"

#### Variantes

**1) Variante "listar"**
1.1) Sistema apresenta lista de planos de tratamento do paciente com status (Rascunho, Aprovado, Em Andamento, Concluído).

Fim da variante.

**2) Variante "inserir"**
2.1) Dentista solicita a criação de um novo plano de tratamento.
2.2) Sistema apresenta formulário (descrição geral, lista de procedimentos).
2.3) Dentista adiciona procedimentos ao plano (dente, procedimento, valor unitário).
2.4) Dentista preenche observações e confirma.
2.5) Sistema calcula o valor total do plano.
2.6) Sistema persiste o plano com status "Rascunho".
2.7) Sistema apresenta mensagem "Plano de tratamento criado com sucesso."

Fim da variante.

**3) Variante "consultar"**
3.1) Dentista seleciona um plano da lista.
3.2) Sistema exibe detalhes completos: procedimentos, valores unitários, valor total, status, histórico de aprovação e cobrança vinculada (se houver).

Fim da variante.

**4) Variante "alterar"**
4.1) Dentista seleciona um plano com status "Rascunho".
4.2) Sistema exibe o plano em modo de edição.
4.3) Dentista altera procedimentos, valores ou descrição e confirma.
4.4) Sistema recalcula o valor total e atualiza o plano.
4.5) Sistema apresenta mensagem "Plano atualizado com sucesso."

Fim da variante.

**5) Variante "excluir"**
5.1) Dentista seleciona um plano com status "Rascunho".
5.2) Dentista solicita a exclusão.
5.3) Sistema solicita confirmação: "Deseja excluir este plano de tratamento?"
5.4) Dentista confirma.
5.5) Sistema remove o plano.
5.6) Sistema apresenta mensagem "Plano removido com sucesso."

Fim da variante.

#### Fluxos de Exceção

**FE_01 – Tentar alterar ou excluir plano não-rascunho (Inicia nos passos 4.1 ou 5.1)**
X.a.1) Sistema verifica que o plano não possui status "Rascunho".
X.a.2) Sistema apresenta mensagem "Não é possível alterar/excluir um plano que já foi aprovado ou está em andamento."

Fim do caso de uso.

---

### UC_012 – Aprovar Plano de Tratamento

| Campo | Descrição |
|---|---|
| **Atores** | Dentista, Administrador |
| **Pré-condições** | Plano de tratamento existente com status "Rascunho". Plano com ao menos um procedimento cadastrado. Usuário autenticado como Dentista ou Administrador. |
| **Pós-condições** | Plano alterado para status "Aprovado". Cobrança gerada automaticamente pelo Sistema (UC_018). |

#### Fluxo Principal

1. Dentista ou Administrador acessa o plano de tratamento do paciente.
2. Sistema exibe os detalhes do plano com status "Rascunho".
3. Usuário revisa os procedimentos e valores.
4. Usuário solicita a aprovação do plano.
5. Sistema verifica que o plano possui ao menos um procedimento cadastrado.
6. Sistema solicita confirmação: "Ao aprovar, uma cobrança será gerada automaticamente. Confirma a aprovação?"
7. Usuário confirma a aprovação.
8. Sistema altera o status do plano para "Aprovado".
9. Sistema registra data, hora e responsável pela aprovação.
10. **Sistema** (ator secundário) gera cobrança automaticamente vinculada ao plano de tratamento (UC_018).
11. Sistema apresenta mensagem "Plano aprovado e cobrança gerada com sucesso."

Fim do caso de uso.

#### Fluxos de Exceção

**FE_01 – Plano sem procedimentos (Inicia no passo 5)**
5.a.1) Sistema verifica que o plano não possui procedimentos cadastrados.
5.a.2) Sistema apresenta mensagem "O plano precisa ter ao menos um procedimento para ser aprovado."

Fim do caso de uso.

---

### UC_013 – Registrar Procedimento no Odontograma

| Campo | Descrição |
|---|---|
| **Atores** | Dentista |
| **Pré-condições** | Paciente cadastrado e ativo. Usuário autenticado como Dentista ou Administrador. |
| **Pós-condições** | Procedimento registrado no odontograma do paciente com atualização visual. |

#### Fluxo Principal

1. Dentista acessa a ficha do paciente.
2. Dentista navega para o Odontograma.
3. Sistema exibe o mapa interativo dos dentes com o estado atual de cada dente.
4. Dentista seleciona o dente desejado no mapa.
5. Sistema exibe opções de procedimentos/condições e o histórico do dente selecionado.
6. Dentista seleciona o procedimento realizado ou condição diagnosticada.
7. Dentista adiciona observações (opcional) e confirma.
8. Sistema registra o procedimento com data, hora e dentista responsável.
9. Sistema atualiza a visualização do odontograma (notação e cor do dente).
10. Sistema apresenta mensagem "Procedimento registrado com sucesso."

Fim do caso de uso.

#### Fluxos Alternativos

**FA_01 – Selecionar múltiplos dentes (Inicia no passo 4)**
4.a.1) Dentista seleciona múltiplos dentes no mapa (ex: todos os molares superiores).
4.a.2) Sistema apresenta os dentes selecionados.

Retorna ao passo 6 do fluxo principal (o procedimento é aplicado a todos os dentes selecionados).

---

## 8. Prontuário Clínico (PEP)

### UC_014 – Registrar Evolução Clínica (SOAP)

| Campo | Descrição |
|---|---|
| **Atores** | Dentista |
| **Pré-condições** | Paciente cadastrado e ativo. Usuário autenticado como Dentista ou Administrador. |
| **Pós-condições** | Evolução clínica registrada no prontuário eletrônico do paciente. |

#### Fluxo Principal

1. Dentista acessa a ficha do paciente.
2. Dentista navega para o Prontuário Clínico.
3. Dentista seleciona "Nova Evolução".
4. Sistema apresenta formulário no padrão SOAP:
   - **S** (Subjetivo): Queixa principal e relato do paciente.
   - **O** (Objetivo): Achados clínicos e resultados de exames.
   - **A** (Avaliação): Diagnóstico e hipóteses diagnósticas.
   - **P** (Plano): Conduta adotada, procedimentos realizados e orientações.
5. Dentista preenche os campos desejados.
6. Dentista pode anexar imagens ao registro (fotos intraorais, radiografias).
7. Dentista confirma a evolução.
8. Sistema persiste a evolução vinculada ao paciente, com data, hora e dentista responsável.
9. Sistema apresenta mensagem "Evolução clínica registrada com sucesso."

Fim do caso de uso.

#### Fluxos Alternativos

**FA_01 – Utilizar template rápido (Inicia no passo 4)**
4.a.1) Dentista seleciona um template rápido pré-configurado (ex: "Profilaxia", "Restauração", "Exodontia").
4.a.2) Sistema preenche automaticamente os campos do SOAP com o conteúdo do template.
4.a.3) Dentista ajusta os dados conforme o atendimento específico.

Retorna ao passo 7 do fluxo principal.

---

### UC_015 – Consultar Histórico Clínico

| Campo | Descrição |
|---|---|
| **Atores** | Dentista |
| **Pré-condições** | Paciente cadastrado. Usuário autenticado como Dentista ou Administrador. |
| **Pós-condições** | Histórico clínico completo do paciente é exibido. |

#### Fluxo Principal

1. Dentista acessa a ficha do paciente.
2. Dentista navega para o Histórico Clínico.
3. Sistema apresenta linha do tempo cronológica com todos os registros do paciente:
   - Evoluções clínicas (SOAP)
   - Procedimentos do odontograma
   - Documentos e exames anexados
   - Anamneses
   - Termos de consentimento aceitos
4. Dentista pode filtrar por tipo de registro e período.
5. Sistema atualiza a visualização conforme os filtros.
6. Dentista seleciona um registro para ver detalhes completos.
7. Sistema exibe os detalhes do registro selecionado.

Fim do caso de uso.

---

## 9. Termos de Consentimento

### UC_016 – «L-CRUD» Gerenciar Modelos de Termos

| Campo | Descrição |
|---|---|
| **Atores** | Administrador |
| **Pré-condições** | Usuário autenticado como Administrador. |
| **Pós-condições** | **Variante 1 (Listar):** Modelos de termos ativos são listados.<br>**Variante 2 (Inserir):** Novo modelo de termo é criado na versão 1.0.<br>**Variante 3 (Alterar):** Modelo é atualizado com nova versão.<br>**Variante 4 (Excluir):** Modelo é desativado. |

#### Fluxo Principal

1. Administrador acessa a configuração de Termos de Consentimento.
2. Administrador escolhe a operação:
   - Variante "listar"
   - Variante "inserir"
   - Variante "alterar"
   - Variante "excluir"

#### Variantes

**1) Variante "listar"**
1.1) Sistema apresenta lista de modelos de termos ativos da clínica (nome, tipo de procedimento associado, versão atual).

Fim da variante.

**2) Variante "inserir"**
2.1) Administrador solicita a criação de um novo modelo de termo.
2.2) Sistema apresenta formulário (nome do termo, tipo de procedimento associado, conteúdo/texto do termo).
2.3) Administrador preenche os dados e confirma.
2.4) Sistema persiste o modelo com versão "1.0".
2.5) Sistema apresenta mensagem "Modelo de termo criado com sucesso."

Fim da variante.

**3) Variante "alterar"**
3.1) Administrador seleciona um modelo existente.
3.2) Sistema exibe o conteúdo atual em modo de edição.
3.3) Administrador altera o conteúdo e confirma.
3.4) Sistema cria nova versão do modelo, preservando versões anteriores para histórico.
3.5) Sistema apresenta mensagem "Modelo atualizado. Nova versão criada."

Fim da variante.

**4) Variante "excluir" (desativar)**
4.1) Administrador seleciona um modelo de termo.
4.2) Administrador solicita a desativação.
4.3) Sistema solicita confirmação: "Deseja desativar este modelo? Termos já aceitos por pacientes permanecerão no histórico."
4.4) Administrador confirma.
4.5) Sistema desativa o modelo (não aparecerá mais como opção para novos aceites).
4.6) Sistema apresenta mensagem "Modelo desativado com sucesso."

Fim da variante.

---

### UC_017 – Registrar Aceite de Termo

| Campo | Descrição |
|---|---|
| **Atores** | Recepcionista, Dentista |
| **Pré-condições** | Paciente cadastrado e ativo. Ao menos um modelo de termo ativo na clínica. Usuário autenticado. |
| **Pós-condições** | Aceite do termo de consentimento registrado com arquivo assinado vinculado ao paciente. |

#### Fluxo Principal

1. Usuário acessa a ficha do paciente.
2. Usuário seleciona "Registrar Aceite de Termo".
3. Sistema apresenta lista de modelos de termos ativos da clínica.
4. Usuário seleciona o modelo de termo aplicável ao procedimento.
5. Sistema apresenta formulário para upload do termo assinado pelo paciente (PDF ou imagem).
6. Usuário faz upload do arquivo com a assinatura do paciente.
7. Sistema valida o arquivo (formatos aceitos: PDF, JPG, PNG; tamanho máximo: 10 MB).
8. Sistema registra o aceite com: modelo do termo (incluindo versão), arquivo assinado, data/hora e responsável pelo registro.
9. Sistema apresenta mensagem "Aceite de termo registrado com sucesso."

Fim do caso de uso.

#### Fluxos de Exceção

**FE_01 – Arquivo inválido (Inicia no passo 7)**
7.a.1) Sistema verifica que o arquivo não está em formato aceito ou excede o tamanho máximo.
7.a.2) Sistema apresenta mensagem "Arquivo inválido. Formatos aceitos: PDF, JPG, PNG (máx. 10 MB)."

Retorna ao passo 5 do fluxo principal.

---

## 10. Financeiro Básico

### UC_018 – «L-CRUD» Gerenciar Cobranças

| Campo | Descrição |
|---|---|
| **Atores** | Administrador, Sistema (geração automática via UC_012) |
| **Pré-condições** | Usuário autenticado como Administrador (operação manual) ou ação disparada automaticamente pelo Sistema ao aprovar plano de tratamento. Paciente cadastrado. |
| **Pós-condições** | **Variante 1 (Listar):** Cobranças são listadas com filtros e totais.<br>**Variante 2 (Inserir):** Nova cobrança é criada com status "Pendente" e integração Stripe.<br>**Variante 3 (Consultar):** Detalhes da cobrança são exibidos.<br>**Variante 4 (Alterar):** Cobrança pendente é atualizada.<br>**Variante 5 (Cancelar):** Cobrança é cancelada com registro de motivo. |

#### Fluxo Principal

1. Administrador acessa o módulo Financeiro.
2. Administrador navega para a seção "Cobranças".
3. Administrador escolhe a operação:
   - Variante "listar"
   - Variante "inserir"
   - Variante "consultar"
   - Variante "alterar"
   - Variante "cancelar"

#### Variantes

**1) Variante "listar"**
1.1) Sistema apresenta lista de cobranças com filtros disponíveis (status, paciente, período, forma de pagamento).
1.2) Sistema exibe totais agregados: valor pendente, valor pago, valor cancelado.

Fim da variante.

**2) Variante "inserir"**
2.1) Administrador solicita nova cobrança.
2.2) Sistema apresenta formulário (paciente, descrição, valor total, forma de pagamento: Boleto/Pix/Link, número de parcelas, data de vencimento).
2.3) Administrador preenche os dados e confirma.
2.4) Sistema valida os dados (valor > 0, vencimento futuro).
2.5) Sistema cria a cobrança com status "Pendente".
2.6) Sistema integra com Stripe para gerar o meio de pagamento selecionado (boleto, Pix ou link de pagamento).
2.7) Sistema apresenta mensagem "Cobrança criada com sucesso."

Fim da variante.

**3) Variante "consultar"**
3.1) Administrador seleciona uma cobrança da lista.
3.2) Sistema exibe detalhes completos: paciente, valor, parcelas, status, link de pagamento Stripe, plano de tratamento vinculado (se houver), histórico de pagamentos.

Fim da variante.

**4) Variante "alterar"**
4.1) Administrador seleciona uma cobrança com status "Pendente".
4.2) Sistema exibe os dados em modo de edição.
4.3) Administrador altera valor, vencimento, descrição ou forma de pagamento e confirma.
4.4) Sistema atualiza a cobrança e reprocessa a integração Stripe se necessário.
4.5) Sistema apresenta mensagem "Cobrança atualizada."

Fim da variante.

**5) Variante "cancelar"**
5.1) Administrador seleciona uma cobrança.
5.2) Administrador solicita o cancelamento.
5.3) Sistema solicita confirmação e motivo do cancelamento.
5.4) Administrador confirma e informa o motivo.
5.5) Sistema cancela a cobrança, registra o motivo e cancela o meio de pagamento no Stripe.
5.6) Sistema apresenta mensagem "Cobrança cancelada."

Fim da variante.

#### Fluxos Alternativos

**FA_01 – Geração automática pelo Sistema (Substituição do fluxo principal)**
A.1) Sistema (ator secundário) recebe evento de aprovação de plano de tratamento (UC_012).
A.2) Sistema cria cobrança automaticamente com os dados do plano: paciente, valor total, descrição baseada nos procedimentos.
A.3) Sistema vincula a cobrança ao plano de tratamento.
A.4) Cobrança é criada com status "Pendente" aguardando definição de forma de pagamento pelo Administrador.

Fim do fluxo alternativo.

#### Fluxos de Exceção

**FE_01 – Tentar alterar cobrança paga (Inicia no passo 4.1)**
4.1.a.1) Sistema verifica que a cobrança possui status "Paga" ou "Parcialmente Paga".
4.1.a.2) Sistema apresenta mensagem "Não é possível alterar uma cobrança com pagamentos registrados."

Fim do caso de uso.

**FE_02 – Falha na integração Stripe (Inicia no passo 2.6)**
2.6.a.1) Sistema não consegue se comunicar com a API do Stripe.
2.6.a.2) Sistema cria a cobrança com status "Pendente" sem link de pagamento.
2.6.a.3) Sistema apresenta mensagem "Cobrança criada, porém o link de pagamento não pôde ser gerado. Tente novamente mais tarde."

Fim do caso de uso.

---

### UC_019 – Registrar Pagamento

| Campo | Descrição |
|---|---|
| **Atores** | Administrador, Recepcionista |
| **Pré-condições** | Cobrança existente com status "Pendente" ou "Parcialmente Paga". Usuário autenticado. |
| **Pós-condições** | Pagamento registrado. Status da cobrança atualizado conforme valor pago. |

#### Fluxo Principal

1. Usuário acessa o módulo Financeiro.
2. Usuário navega para Cobranças e seleciona uma cobrança com status "Pendente" ou "Parcialmente Paga".
3. Sistema exibe detalhes da cobrança (valor total, valor já pago, saldo restante).
4. Usuário seleciona "Registrar Pagamento".
5. Sistema apresenta formulário (forma de pagamento: Boleto/Pix/Link, valor pago, data do pagamento, observações).
6. Usuário preenche os dados e confirma.
7. Sistema valida o valor (deve ser maior que zero e não exceder o saldo restante).
8. Sistema registra o pagamento.
9. Sistema atualiza o status da cobrança:
   - Se valor total pago ≥ valor da cobrança → status "Paga"
   - Se valor total pago < valor da cobrança → status "Parcialmente Paga"
10. Sistema apresenta mensagem "Pagamento registrado com sucesso."

Fim do caso de uso.

#### Fluxos Alternativos

**FA_01 – Pagamento parcial (Inicia no passo 7)**
7.a.1) Sistema identifica que o valor pago é menor que o saldo restante.
7.a.2) Sistema calcula e exibe o novo saldo remanescente.
7.a.3) Sistema informa: "Pagamento parcial. Saldo restante: R$ X,XX."

Retorna ao passo 8 do fluxo principal.

#### Fluxos de Exceção

**FE_01 – Valor excede saldo (Inicia no passo 7)**
7.b.1) Sistema verifica que o valor informado excede o saldo restante da cobrança.
7.b.2) Sistema apresenta mensagem "O valor informado excede o saldo restante (R$ X,XX)."

Retorna ao passo 5 do fluxo principal.

---

### UC_020 – «L-CRUD» Gerenciar Despesas

| Campo | Descrição |
|---|---|
| **Atores** | Administrador |
| **Pré-condições** | Usuário autenticado como Administrador. |
| **Pós-condições** | **Variante 1 (Listar):** Despesas são listadas com totais por período.<br>**Variante 2 (Inserir):** Nova despesa é registrada.<br>**Variante 3 (Alterar):** Despesa é atualizada.<br>**Variante 4 (Excluir):** Despesa é removida. |

#### Fluxo Principal

1. Administrador acessa o módulo Financeiro.
2. Administrador navega para a seção "Despesas".
3. Administrador escolhe a operação:
   - Variante "listar"
   - Variante "inserir"
   - Variante "alterar"
   - Variante "excluir"

#### Variantes

**1) Variante "listar"**
1.1) Sistema apresenta lista de despesas com filtros disponíveis (categoria, período).
1.2) Sistema exibe totais por período e por categoria.

Fim da variante.

**2) Variante "inserir"**
2.1) Administrador solicita novo registro de despesa.
2.2) Sistema apresenta formulário (descrição, categoria, valor, data, recorrência: única/mensal).
2.3) Administrador preenche os dados e confirma.
2.4) Sistema valida os dados (valor > 0, data válida).
2.5) Sistema persiste a despesa vinculada à clínica.
2.6) Sistema apresenta mensagem "Despesa registrada com sucesso."

Fim da variante.

**3) Variante "alterar"**
3.1) Administrador seleciona uma despesa da lista.
3.2) Sistema exibe os dados em modo de edição.
3.3) Administrador altera os dados desejados e confirma.
3.4) Sistema valida e atualiza a despesa.
3.5) Sistema apresenta mensagem "Despesa atualizada."

Fim da variante.

**4) Variante "excluir"**
4.1) Administrador seleciona uma despesa da lista.
4.2) Administrador solicita a exclusão.
4.3) Sistema solicita confirmação: "Deseja excluir esta despesa?"
4.4) Administrador confirma.
4.5) Sistema remove a despesa.
4.6) Sistema apresenta mensagem "Despesa removida."

Fim da variante.

---

### UC_021 – Configurar Regras de Comissão

| Campo | Descrição |
|---|---|
| **Atores** | Administrador |
| **Pré-condições** | Dentistas cadastrados na clínica. Usuário autenticado como Administrador. |
| **Pós-condições** | Regras de comissão (repasse) configuradas para o dentista selecionado. |

#### Fluxo Principal

1. Administrador acessa a configuração de Comissões.
2. Sistema apresenta lista de dentistas da clínica com suas regras atuais de comissão (ou "Não configurado").
3. Administrador seleciona um dentista.
4. Sistema exibe a configuração atual de comissão do dentista.
5. Administrador define o percentual de comissão (repasse) sobre procedimentos realizados.
6. Administrador confirma a configuração.
7. Sistema valida o percentual (entre 0% e 100%).
8. Sistema persiste a regra de comissão.
9. Sistema apresenta mensagem "Regra de comissão configurada com sucesso."

Fim do caso de uso.

#### Fluxos de Exceção

**FE_01 – Percentual inválido (Inicia no passo 7)**
7.a.1) Sistema verifica que o percentual informado é inválido (negativo ou superior a 100%).
7.a.2) Sistema apresenta mensagem "Percentual de comissão deve estar entre 0% e 100%."

Retorna ao passo 5 do fluxo principal.

---

## 11. Relatórios e Administração

### UC_022 – Visualizar Dashboard

| Campo | Descrição |
|---|---|
| **Atores** | Administrador |
| **Pré-condições** | Usuário autenticado como Administrador. |
| **Pós-condições** | Dashboard executivo é exibido com indicadores atualizados. |

#### Fluxo Principal

1. Administrador acessa o Dashboard Executivo (página principal do Administrador).
2. Sistema calcula e apresenta os indicadores do período atual (mês corrente):
   - **Receita do período:** valor total de pagamentos recebidos.
   - **Taxa de conversão de orçamentos:** planos aprovados ÷ planos criados.
   - **Indicadores de comparecimento:** agendamentos atendidos ÷ agendamentos totais.
   - **Ticket médio:** receita ÷ número de atendimentos.
   - **Evolução de faturamento:** gráfico comparativo com períodos anteriores.
3. Administrador pode alterar o período de análise (dia, semana, mês, ano, intervalo personalizado).
4. Sistema recalcula e atualiza os indicadores conforme o período selecionado.

Fim do caso de uso.

---

### UC_023 – Gerar Relatório Financeiro

| Campo | Descrição |
|---|---|
| **Atores** | Administrador |
| **Pré-condições** | Usuário autenticado como Administrador. Dados financeiros existentes no período. |
| **Pós-condições** | Relatório financeiro gerado e disponível para visualização e/ou download. |

#### Fluxo Principal

1. Administrador acessa o módulo de Relatórios.
2. Sistema apresenta os tipos de relatório disponíveis:
   - Fluxo de Caixa
   - Receitas × Despesas
   - Relatório Mensal Consolidado
   - Relatório Anual
3. Administrador seleciona o tipo de relatório.
4. Administrador define o período do relatório (data início e data fim).
5. Administrador solicita a geração.
6. Sistema processa os dados financeiros do período selecionado.
7. Sistema apresenta o relatório em tela com gráficos e tabelas.

Fim do caso de uso.

#### Fluxos Alternativos

**FA_01 – Exportar relatório (Inicia no passo 7)**
7.a.1) Administrador seleciona a opção de exportação.
7.a.2) Administrador escolhe o formato: PDF ou Excel (.xlsx).
7.a.3) Sistema gera o arquivo no formato selecionado.
7.a.4) Sistema disponibiliza o download do arquivo.

Fim do caso de uso.

#### Fluxos de Exceção

**FE_01 – Sem dados no período (Inicia no passo 6)**
6.a.1) Sistema verifica que não existem dados financeiros no período selecionado.
6.a.2) Sistema apresenta mensagem "Nenhum dado financeiro encontrado para o período selecionado."

Fim do caso de uso.

---

### UC_024 – «L-CRUD» Gerenciar Usuários

| Campo | Descrição |
|---|---|
| **Atores** | Administrador |
| **Pré-condições** | Usuário autenticado como Administrador. |
| **Pós-condições** | **Variante 1 (Listar):** Usuários da clínica são listados.<br>**Variante 2 (Inserir):** Novo usuário é criado no banco local com senha temporária e boas-vindas por e-mail.<br>**Variante 3 (Alterar):** Dados do usuário são atualizados.<br>**Variante 4 (Desativar):** Usuário é desativado e impedido de fazer login. |

#### Fluxo Principal

1. Administrador acessa o módulo de Administração.
2. Administrador navega para "Gestão de Usuários".
3. Administrador escolhe a operação:
   - Variante "listar"
   - Variante "inserir"
   - Variante "alterar"
   - Variante "desativar"

#### Variantes

**1) Variante "listar"**
1.1) Sistema apresenta lista de usuários da clínica (nome, e-mail, papel, status: ativo/inativo).

Fim da variante.

**2) Variante "inserir"**
2.1) Administrador solicita a criação de um novo usuário.
2.2) Sistema apresenta formulário (nome, e-mail, papel: ADMIN / DENTIST / RECEPTIONIST e lista de clínicas ativas).
2.3) Administrador preenche os dados, seleciona uma ou mais clínicas ativas e confirma.
2.4) Sistema verifica que o e-mail não está em uso por outro usuário.
2.5) Sistema cria o usuário no banco de dados local com hash PBKDF2 da senha temporária, associado às clínicas selecionadas.
2.6) Sistema envia e-mail de boas-vindas ao novo usuário via SMTP (Nodemailer) com link para definir sua senha.
2.7) Sistema apresenta mensagem "Usuário criado com sucesso. Um e-mail foi enviado para definição de senha."

Fim da variante.

**3) Variante "alterar"**
3.1) Administrador seleciona um usuário da lista.
3.2) Sistema exibe os dados em modo de edição (nome, papel, clínicas associadas).
3.3) Administrador altera os dados desejados, modifica a associação de clínicas (garantindo pelo menos uma clínica ativa selecionada) e confirma.
3.4) Sistema atualiza o registro do usuário e suas associações de clínicas.
3.5) Sistema apresenta mensagem "Usuário atualizado."

Fim da variante.

**4) Variante "desativar"**
4.1) Administrador seleciona um usuário da lista.
4.2) Administrador solicita a desativação.
4.3) Sistema verifica que o usuário selecionado não é o próprio Administrador logado.
4.4) Sistema solicita confirmação: "Deseja desativar este usuário? Ele não poderá mais acessar o sistema."
4.5) Administrador confirma.
4.6) Sistema desativa o usuário (impede login).
4.7) Sistema apresenta mensagem "Usuário desativado."

Fim da variante.

#### Fluxos de Exceção

**FE_01 – E-mail já em uso (Inicia no passo 2.4)**
2.4.a.1) Sistema verifica que o e-mail já está cadastrado para outro usuário.
2.4.a.2) Sistema apresenta mensagem "E-mail já está em uso por outro usuário."

Retorna ao passo 2.2 da variante "inserir".

**FE_02 – Tentativa de autodesativação (Inicia no passo 4.3)**
4.3.a.1) Sistema verifica que o Administrador está tentando desativar sua própria conta.
4.3.a.2) Sistema apresenta mensagem "Não é possível desativar sua própria conta."

**FE_03 – Salvar sem clínica selecionada (Inicia no passo 2.3 ou 3.3)**
2.3.a.1) / 3.3.a.1) Sistema verifica que nenhuma clínica ativa foi selecionada para o usuário.
2.3.a.2) / 3.3.a.2) Sistema impede a ação e apresenta mensagem "O usuário deve estar associado a pelo menos uma clínica ativa."

Fim do caso de uso.

---

### UC_025 – Configurar Permissões (RBAC)

| Campo | Descrição |
|---|---|
| **Atores** | Administrador |
| **Pré-condições** | Usuário autenticado como Administrador. |
| **Pós-condições** | Permissões de acesso dos papéis são atualizadas. Novos acessos refletem a configuração atualizada. |

#### Fluxo Principal

1. Administrador acessa a configuração de Permissões.
2. Sistema apresenta a matriz de permissões: papéis (linhas: ADMIN, DENTIST, RECEPTIONIST) × módulos e ações (colunas).
3. Administrador ajusta as permissões marcando ou desmarcando acessos para cada combinação papel-módulo.
4. Administrador confirma as alterações.
5. Sistema valida que o papel ADMIN mantém acesso ao módulo de Permissões.
6. Sistema persiste as novas permissões.
7. Sistema apresenta mensagem "Permissões atualizadas com sucesso."
8. As novas permissões passam a valer para os próximos acessos dos usuários com os papéis alterados.

Fim do caso de uso.

#### Fluxos de Exceção

**FE_01 – Remoção de acesso crítico (Inicia no passo 5)**
5.a.1) Sistema verifica que a alteração removeria o acesso do papel ADMIN ao módulo de Permissões ou a outros módulos essenciais.
5.a.2) Sistema apresenta mensagem "O papel Administrador deve manter acesso ao módulo de Permissões."

Retorna ao passo 3 do fluxo principal.

---

### UC_026 – «L-CRUD» Gerenciar Clínicas

| Campo | Descrição |
|---|---|
| **Atores** | Administrador |
| **Pré-condições** | Usuário autenticado como Administrador. |
| **Pós-condições** | Clínica é listada, criada, atualizada ou inativada logicamente. |

#### Fluxo Principal

1. Administrador acessa a tela de Gestão de Clínicas.
2. Sistema apresenta a lista de clínicas sob seu escopo hierárquico.
3. Administrador seleciona uma ação:
   - **Variante A (listar):** O sistema atualiza a listagem exibindo dados de Razão Social, CNPJ, Contatos, Endereço e Status.
   - **Variante B (inserir):** Administrador fornece Razão Social, CNPJ (único), Telefone, E-mail, Endereço e confirma. Sistema cria a clínica com status ativo e associa o criador.
   - **Variante C (alterar):** Administrador seleciona a clínica, atualiza os dados permitidos (Razão Social, Contatos, Endereço) e confirma.
   - **Variante D (inativar/ativar):** Administrador seleciona desativar/ativar. Sistema atualiza o status ativo logicamente.

Fim do caso de uso.

#### Fluxos de Exceção

**FE_01 – CNPJ Duplicado Ativo (Inicia no passo 3, Variante B)**
3.b.1) Sistema verifica que já existe clínica cadastrada e ativa com o mesmo CNPJ.
3.b.2) Sistema impede o cadastro e apresenta mensagem "Já existe uma clínica ativa cadastrada com este CNPJ."

**FE_02 – Desativação da última clínica ativa (Inicia no passo 3, Variante D)**
3.d.1) Administrador solicita desativar clínica.
3.d.2) Sistema verifica que esta é a única clínica ativa cadastrada no banco.
3.d.3) Sistema impede a ação e apresenta mensagem "Não é possível desativar a única clínica ativa do sistema."

**FE_03 – Tentativa de alterar CNPJ (Inicia no passo 3, Variante C)**
3.c.1) Sistema verifica que a alteração tenta modificar o CNPJ da clínica.
3.c.2) Sistema impede a ação e apresenta mensagem "O CNPJ de uma clínica não pode ser alterado."

---

### UC_027 – Alternar Contexto de Clínica

| Campo | Descrição |
|---|---|
| **Atores** | Recepcionista, Dentista, Administrador |
| **Pré-condições** | Usuário autenticado e associado a mais de uma clínica ativa (ou ADMIN com clínicas na hierarquia). |
| **Pós-condições** | Sessão ativa é transferida para o novo tenant (clínica selecionada). |

#### Fluxo Principal

1. Usuário seleciona outra clínica no seletor do cabeçalho da aplicação.
2. Sistema envia a solicitação de troca com o ID da nova clínica.
3. Sistema valida se o usuário possui permissão de acesso à clínica informada.
4. Sistema gera um novo token JWT com a `clinicId` correspondente ao novo contexto e retorna ao cliente.
5. Cliente armazena o novo token e força o recarregamento da página para atualizar o contexto do inquilino (tenant).

Fim do caso de uso.

#### Fluxos de Exceção

**FE_01 – Acesso negado (Inicia no passo 3)**
3.1) Sistema detecta que o usuário não está associado à clínica solicitada e que ela não pertence à sua hierarquia de criação de administrador.
3.2) Sistema nega a troca e apresenta mensagem "Acesso negado para a clínica especificada."

---

## 12. Aplicativo Móvel do Paciente

### UC_028 – Solicitar Código de Login (OTP)

| Campo | Descrição |
|---|---|
| **Atores** | Paciente |
| **Pré-condições** | O paciente possui um e-mail previamente cadastrado na clínica (via UC_004). |
| **Pós-condições** | Um código OTP de 6 dígitos é enviado por e-mail e persistido temporariamente com validade de 10 minutos. |

#### Fluxo Principal

1. Paciente abre o aplicativo móvel do SmileTech.
2. Sistema apresenta a tela inicial solicitando o e-mail do paciente.
3. Paciente digita seu e-mail e solicita o código de login.
4. Sistema valida se o e-mail informado pertence a algum paciente ativo cadastrado no banco de dados.
5. Sistema gera um código numérico aleatório de 6 dígitos (OTP).
6. Sistema persiste o código OTP associado ao paciente com expiração definida para 10 minutos no futuro.
7. Sistema envia o código para o e-mail do paciente (processado pelo módulo `mail`).
8. Sistema exibe a tela de digitação do código OTP com cronômetro regressivo.

Fim do caso de uso.

#### Fluxos de Exceção

**FE_01 – E-mail não cadastrado (Inicia no passo 4)**
4.a.1) Sistema detecta que o e-mail informado não consta no banco de dados.
4.a.2) Sistema, por motivos de privacidade e segurança (evitar enumeração de usuários), exibe a mesma mensagem de sucesso de envio do e-mail.
4.a.3) Sistema não envia e-mail e encerra o fluxo.

Fim do caso de uso.

**FE_02 – Paciente inativo (Inicia no passo 4)**
4.b.1) Sistema detecta que o paciente está com status inativo no sistema.
4.b.2) Sistema exibe a mesma mensagem de sucesso de envio do e-mail, mas não dispara o código OTP, impedindo o login de cadastros desativados.

Fim do caso de uso.

---

### UC_029 – Realizar Login no App (OTP)

| Campo | Descrição |
|---|---|
| **Atores** | Paciente |
| **Pré-condições** | Código OTP solicitado e enviado para o e-mail do paciente (UC_028). |
| **Pós-condições** | JWT de paciente (com expiração de 2 dias) gerado e armazenado de forma segura no dispositivo. |

#### Fluxo Principal

1. Paciente recebe o e-mail contendo o código de 6 dígitos.
2. Paciente insere o código no aplicativo móvel e confirma.
3. Sistema valida se o código confere com o valor persistido na tabela `PatientOtp` para o e-mail do paciente.
4. Sistema valida se a tentativa ocorre dentro do prazo de validade de 10 minutos.
5. Sistema emite um token JWT contendo `userId`, `email`, papel (`role: 'PATIENT'`) e `clinicId`.
6. Sistema invalida (remove) o código OTP utilizado no banco de dados.
7. Sistema retorna o JWT para o aplicativo, que o armazena no dispositivo de forma persistente e criptografada utilizando o Capacitor Secure Storage.
8. Sistema redireciona o paciente para a tela inicial (Agenda/Home) do aplicativo móvel.

Fim do caso de uso.

#### Fluxos de Exceção

**FE_01 – Código incorreto (Inicia no passo 3)**
3.a.1) Sistema detecta que o código digitado é incorreto.
3.a.2) Sistema incrementa o contador de tentativas para o código OTP ativo.
3.a.3) Se o contador for menor que 5 tentativas, o sistema apresenta a mensagem "Código incorreto. Tente novamente." e mantém a tela de entrada.

Fim do caso de uso.

**FE_02 – Código expirado (Inicia no passo 4)**
4.a.1) Sistema detecta que o código foi enviado há mais de 10 minutos.
4.a.2) Sistema invalida o código OTP.
4.a.3) Sistema apresenta mensagem "Código expirado. Por favor, solicite um novo código de acesso."

Fim do caso de uso.

**FE_03 – Excesso de tentativas (Inicia no passo 3.a.3)**
3.a.3.a.1) Sistema detecta que o contador de tentativas incorretas atingiu o limite de 5 erros consecutivos.
3.a.3.a.2) Sistema exclui o registro do código OTP, invalidando-o permanentemente.
3.a.3.a.3) Sistema apresenta mensagem "Excesso de tentativas incorretas. Por favor, solicite um novo código de acesso." e redireciona o paciente para a tela inicial de inserção de e-mail.

Fim do caso de uso.

---

### UC_030 – Consultar Perfil e Dados Pessoais (BFF)

| Campo | Descrição |
|---|---|
| **Atores** | Paciente |
| **Pré-condições** | Paciente autenticado no aplicativo móvel. |
| **Pós-condições** | Dados do paciente (pessoais, convênio e contatos) são exibidos no perfil. |

#### Fluxo Principal

1. Paciente acessa a tela de Perfil no aplicativo móvel.
2. Aplicativo envia uma requisição `GET /api/v1/bff/profile` com o token JWT de paciente.
3. Sistema valida o token JWT usando a estratégia de segurança autorizada para pacientes (`@AllowPatient`).
4. Sistema busca os dados cadastrais (nome, e-mail, telefone, CPF, convênio) do paciente no banco de dados.
5. Sistema retorna os dados formatados em JSON.
6. Aplicativo exibe as informações estruturadas na tela de Perfil do paciente.

Fim do caso de uso.

---

### UC_031 – Consultar Agenda de Consultas (BFF)

| Campo | Descrição |
|---|---|
| **Atores** | Paciente |
| **Pré-condições** | Paciente autenticado no aplicativo móvel. |
| **Pós-condições** | Agenda do paciente (consultas passadas e futuras) é exibida cronologicamente. |

#### Fluxo Principal

1. Paciente acessa a tela de Agenda ou Home no aplicativo móvel.
2. Aplicativo envia uma requisição `GET /api/v1/bff/agenda` com o token JWT do paciente.
3. Sistema valida o token JWT e busca todos os agendamentos cadastrados para o ID do paciente na clínica.
4. Sistema retorna a lista de agendamentos contendo data, horário, status, profissional atribuído e nome da clínica.
5. Aplicativo exibe os agendamentos de forma estruturada (próximas consultas no topo e histórico de consultas passadas abaixo).

Fim do caso de uso.

---

### UC_032 – Consultar Financeiro do Paciente (BFF)

| Campo | Descrição |
|---|---|
| **Atores** | Paciente |
| **Pré-condições** | Paciente autenticado no aplicativo móvel. |
| **Pós-condições** | Histórico financeiro, faturamentos e links de pagamento são apresentados na tela. |

#### Fluxo Principal

1. Paciente acessa a tela Financeira no aplicativo móvel.
2. Aplicativo envia uma requisição `GET /api/v1/bff/financeiro` com o token JWT.
3. Sistema valida o token JWT e busca as cobranças pendentes e pagas associadas ao paciente no banco de dados.
4. Sistema retorna os lançamentos contendo valores, datas de vencimento, status (Pago, Pendente, Vencido) e, se aplicável, as chaves Pix Copia e Cola ou links de boletos integrados.
5. Aplicativo exibe o extrato financeiro e disponibiliza as opções de cópia de chave Pix ou visualização de boletos.

Fim do caso de uso.

---

### UC_033 – Consultar Documentos e Anamneses (BFF)

| Campo | Descrição |
|---|---|
| **Atores** | Paciente |
| **Pré-condições** | Paciente autenticado no aplicativo móvel. |
| **Pós-condições** | Documentos médicos anexados e fichas de anamnese do paciente são exibidos para consulta. |

#### Fluxo Principal

1. Paciente accesses a tela de Documentos no aplicativo móvel.
2. Aplicativo envia uma requisição `GET /api/v1/bff/documentos` com o token JWT.
3. Sistema valida o token JWT e busca os registros de anamneses preenchidas e os arquivos de exames carregados no prontuário do paciente.
4. Sistema retorna um payload contendo a lista de documentos e o status das anamneses.
5. Aplicativo exibe a lista, oferecendo opções para baixar ou abrir os documentos em formato PDF.

Fim do caso de uso.

---

### UC_034 – Realizar Check-in por Aproximação (Geofencing)

| Campo | Descrição |
|---|---|
| **Atores** | Paciente |
| **Pré-condições** | Paciente possui uma consulta agendada para o dia atual com status "Agendada" ou "Confirmada"; está localizado a até 100 metros da clínica. |
| **Pós-condições** | Status do agendamento atualizado para `WAITING` e o paciente posicionado na fila de atendimento da clínica. |

#### Fluxo Principal

1. Paciente abre a tela de Agenda do app móvel no dia de sua consulta.
2. Aplicativo exibe o botão "Fazer Check-in" para a consulta agendada de hoje.
3. Paciente clica em "Fazer Check-in por Aproximação".
4. Aplicativo solicita permissão e obtém a geolocalização do dispositivo (latitude e longitude) usando a Geolocation API nativa.
5. Aplicativo envia as coordenadas em uma requisição `POST /api/v1/bff/checkin`.
6. Sistema valida o token JWT e busca a latitude e longitude cadastradas para a clínica correspondente à consulta.
7. Sistema calcula a distância em linha reta entre as coordenadas do paciente e as da clínica (usando a fórmula de Haversine).
8. Sistema valida que a distância calculada é inferior ou igual a 100 metros.
9. Sistema atualiza o status do agendamento para `WAITING` (Aguardando atendimento) e define o timestamp de entrada na fila.
10. Sistema retorna sucesso e o aplicativo exibe a confirmação de entrada na fila de espera da clínica.

Fim do caso de uso.

#### Fluxos de Exceção

**FE_01 – Distância excedida (Inicia no passo 8)**
8.a.1) Sistema detecta que a distância do paciente até a clínica é superior a 100 metros.
8.a.2) Sistema nega o check-in e retorna erro HTTP 400.
8.a.3) Aplicativo apresenta a mensagem "Você está muito distante da clínica para realizar o check-in por aproximação. Aproxime-se do local ou faça a leitura do QR Code na recepção."

Fim do caso de uso.

**FE_02 – Permissão de geolocalização negada (Inicia no passo 4)**
4.a.1) Aplicativo detecta que o paciente negou as permissões de acesso à localização do dispositivo ou que o GPS está inoperante.
4.a.2) Aplicativo apresenta a mensagem "Não foi possível obter sua localização. Por favor, ative o GPS do celular ou faça o check-in através da leitura de QR Code."

Fim do caso de uso.

---

### UC_035 – Realizar Check-in por Leitura de QR Code (Fallback)

| Campo | Descrição |
|---|---|
| **Atores** | Paciente |
| **Pré-condições** | Paciente possui uma consulta agendada para o dia atual com status "Agendada" ou "Confirmada"; está presente na recepção onde o QR Code está impresso. |
| **Pós-condições** | Status do agendamento atualizado para `WAITING` e o paciente posicionado na fila de atendimento da clínica. |

#### Fluxo Principal

1. Paciente abre o aplicativo móvel no dia da consulta, localiza o agendamento de hoje e seleciona a opção "Fazer Check-in por QR Code".
2. Aplicativo solicita permissão de câmera e exibe a tela de escaneamento.
3. Paciente aponta o scanner de câmera para a imagem do QR Code exposto na clínica.
4. Aplicativo realiza a leitura, validando o formato da string: `smiletech-checkin:{clinicId}`.
5. Aplicativo extrai o `clinicId` e envia os dados no payload do `POST /api/v1/bff/checkin`.
6. Sistema valida o token JWT e verifica se o `clinicId` lido corresponde à clínica da consulta do paciente.
7. Sistema atualiza o status do agendamento para `WAITING` e grava a hora do check-in.
8. Sistema retorna sucesso e o aplicativo apresenta a confirmação de entrada na fila.

Fim do caso de uso.

#### Fluxos de Exceção

**FE_01 – QR Code inválido ou incorreto (Inicia no passo 4 ou 6)**
4/6.a.1) Aplicativo ou backend detecta que a string lida não corresponde ao padrão esperado ou é de outra clínica.
4/6.a.2) Sistema apresenta a mensagem "QR Code inválido para esta clínica ou consulta. Por favor, tente novamente ou fale com a recepcionista."

Fim do caso de uso.

**FE_02 – Permissão de câmera negada ou inoperante (Inicia no passo 2)**
2.a.1) Aplicativo detecta que o paciente negou a permissão de acesso à câmera do celular ou que o hardware da câmera está indisponível/inoperante.
2.a.2) Aplicativo apresenta a mensagem "Não foi possível acessar a câmera do dispositivo. Por favor, verifique as permissões da câmera ou dirija-se à recepção da clínica para realizar o check-in."
2.a.3) Paciente é orientado a solicitar o registro presencial de presença na recepção da clínica.

Fim do caso de uso.

---

### UC_036 – Realizar Check-in de Paciente Presencial (Agenda)

| Campo | Descrição |
|---|---|
| **Atores** | Recepcionista, Administrador |
| **Pré-condições** | Paciente com agendamento marcado para o dia atual está fisicamente presente na recepção e solicita registro manual de chegada. |
| **Pós-condições** | Status do agendamento atualizado para `WAITING` e paciente integrado à fila de atendimento física e digital. |

#### Fluxo Principal

1. Recepcionista acessa a aba Agenda ou Fila de Atendimento no painel administrativo web do SmileTech.
2. Recepcionista localiza o agendamento correspondente ao paciente que acaba de chegar presencialmente.
3. Recepcionista aciona o comando "Realizar Check-in" ou "Registrar Presença".
4. Sistema valida se a consulta é do dia atual.
5. Sistema atualiza o status da consulta para `WAITING` (Aguardando atendimento).
6. Sistema registra a hora do check-in manual e atualiza a fila de atendimento em tempo real por ordem de chegada.
7. Sistema atualiza a tela do painel web exibindo o paciente na fila de espera.

Fim do caso de uso.

---

### UC_037 – Receber Notificação de Chamada In-App

| Campo | Descrição |
|---|---|
| **Atores** | Paciente, Sistema |
| **Pré-condições** | Paciente com check-in realizado e consulta no status `WAITING` (Aguardando atendimento). O aplicativo do paciente está aberto (em primeiro plano). |
| **Pós-condições** | O paciente é alertado visualmente na tela de que foi chamado e deve ir ao consultório. |

#### Fluxo Principal

1. O dentista ou recepcionista altera o status do agendamento para `IN_PROGRESS` (Em atendimento) no painel web (UC_014).
2. Sistema detecta a mudança de status e envia um evento em tempo real (via WebSocket ou Server-Sent Events / polling de curta duração) para a conexão ativa do aplicativo móvel do paciente.
3. O aplicativo móvel do paciente (em primeiro plano) recebe o evento de chamada.
4. O aplicativo exibe um alerta de chamada destacado cobrindo a tela: "Você foi chamado! Dirija-se ao consultório do(a) Dr(a) [Nome do Dentista]." com feedback de vibração no celular.
5. Paciente visualiza o alerta e clica em "Entendi".
6. O aplicativo remove o alerta e atualiza a exibição visual da consulta na tela para o status "Em atendimento".

Fim do caso de uso.

---

### UC_038 – Exibir QR Code de Check-in na Fila de Atendimento

| Campo | Descrição |
|---|---|
| **Atores** | Recepcionista, Administrador, Dentista |
| **Pré-condições** | Usuário administrativo autenticado no painel web; na tela Fila de Atendimento. |
| **Pós-condições** | O QR Code correspondente à clínica ativa é renderizado e exibido na tela para escaneamento. |

#### Fluxo Principal

1. O usuário acessa a tela de Fila de Atendimento no painel web.
2. O sistema carrega as informações do usuário e da clínica ativa (`clinicId`).
3. O usuário clica no botão "QR Code de Check-in" posicionado no canto superior direito do cabeçalho da Fila.
4. O sistema abre um Modal de exibição na tela.
5. O sistema obtém o `clinicId` e gera em tempo real a string de check-in: `smiletech-checkin:{clinicId}`.
6. O sistema renderiza o QR Code correspondente e o exibe no centro do Modal com instruções claras para o paciente.
7. O paciente aponta a câmera do celular para a tela e realiza o escaneamento para fazer o check-in (UC_035).
8. Opcionalmente, o usuário clica no botão "Imprimir" para gerar uma versão impressa do QR Code (FA_01).
9. O usuário clica no botão "Fechar" ou fora do Modal para encerrar a visualização.
10. O sistema fecha o Modal.

Fim do caso de uso.

#### Fluxos Alternativos

**FA_01 – Imprimir QR Code (Inicia no passo 8)**
1. O usuário seleciona a opção "Imprimir".
2. O sistema abre uma nova janela do navegador formatada especificamente para impressão.
3. O sistema renderiza o QR Code, o nome da clínica e as instruções de check-in na nova janela.
4. O sistema dispara a janela de impressão nativa do navegador (`window.print`).
5. O usuário confirma a impressão e o sistema fecha a janela temporária.

Fim do caso de uso.

---

## Apêndice – Mapeamento Ator × Caso de Uso

| Caso de Uso | Recepcionista | Dentista | Administrador | Paciente | Sistema |
|---|:---:|:---:|:---:|:---:|:---:|
| UC_001 – Realizar Login | ✅ | ✅ | ✅ (herda) | — | — |
| UC_002 – Realizar Logout | ✅ | ✅ | ✅ (herda) | — | — |
| UC_003 – Recuperar Senha | ✅ | ✅ | ✅ (herda) | — | — |
| UC_004 – Gerenciar Pacientes | ✅ | ✅ | ✅ (herda) | — | — |
| UC_005 – Registrar Anamnese | — | ✅ | ✅ (herda) | — | — |
| UC_006 – Anexar Documentos | ✅ | ✅ | ✅ (herda) | — | — |
| UC_007 – Gerenciar Agendamentos | ✅ | — | ✅ (herda) | — | — |
| UC_008 – Visualizar Calendário | ✅ | ✅ | ✅ (herda) | — | — |
| UC_009 – Configurar Grade de Horários | — | — | ✅ | — | — |
| UC_010 – Bloquear Horário | — | ✅ | ✅ (herda) | — | — |
| UC_011 – Gerenciar Planos de Tratamento | — | ✅ | ✅ (herda) | — | — |
| UC_012 – Aprovar Plano de Tratamento | — | ✅ | ✅ (herda) | — | ✅ (gera cobrança) |
| UC_013 – Registrar Procedimento no Odontograma | — | ✅ | ✅ (herda) | — | — |
| UC_014 – Registrar Evolução Clínica (SOAP) | — | ✅ | ✅ (herda) | — | — |
| UC_015 – Consultar Histórico Clínico | — | ✅ | ✅ (herda) | — | — |
| UC_016 – Gerenciar Modelos de Termos | — | — | ✅ | — | — |
| UC_017 – Registrar Aceite de Termo | ✅ | ✅ | ✅ (herda) | — | — |
| UC_018 – Gerenciar Cobranças | — | — | ✅ | — | ✅ (auto) |
| UC_019 – Registrar Pagamento | ✅ | — | ✅ (herda) | — | — |
| UC_020 – Gerenciar Despesas | — | — | ✅ | — | — |
| UC_021 – Configurar Regras de Comissão | — | — | ✅ | — | — |
| UC_022 – Visualizar Dashboard | — | — | ✅ | — | — |
| UC_023 – Gerar Relatório Financeiro | — | — | ✅ | — | — |
| UC_024 – Gerenciar Usuários | — | — | ✅ | — | — |
| UC_025 – Configurar Permissões (RBAC) | — | — | ✅ | — | — |
| UC_026 – Gerenciar Clínicas | — | — | ✅ | — | — |
| UC_027 – Alternar Contexto de Clínica | ✅ | ✅ | ✅ (herda) | — | — |
| UC_028 – Solicitar Código de Login (OTP) | — | — | — | ✅ | ✅ (envia e-mail) |
| UC_029 – Realizar Login no App (OTP) | — | — | — | ✅ | — |
| UC_030 – Consultar Perfil e Dados Pessoais (BFF) | — | — | — | ✅ | — |
| UC_031 – Consultar Agenda de Consultas (BFF) | — | — | — | ✅ | — |
| UC_032 – Consultar Financeiro do Paciente (BFF) | — | — | — | ✅ | — |
| UC_033 – Consultar Documentos e Anamneses (BFF) | — | — | — | ✅ | — |
| UC_034 – Realizar Check-in por Aproximação (Geofencing) | — | — | — | ✅ | — |
| UC_035 – Realizar Check-in por Leitura de QR Code | — | — | — | ✅ | — |
| UC_036 – Realizar Check-in de Paciente Presencial (Agenda) | ✅ | — | ✅ (herda) | — | — |
| UC_037 – Receber Notificação de Chamada In-App | — | — | — | ✅ | ✅ (envia sinal) |
| UC_038 – Exibir QR Code de Check-in na Fila de Atendimento | ✅ | ✅ | ✅ (herda) | — | — |

