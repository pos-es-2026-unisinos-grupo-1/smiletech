# SmileTech — Estrutura Analítica do Projeto (EAP) e Dicionário

**Projeto:** SmileTech — Sistema de Gestão para Clínicas Odontológicas
**Tipo de EAP:** organizada pelas **entregas principais** (PMBOK, Figura 5-13)
**Escopo:** MVP (escopo ativo do PRD)
**Artefatos associados:** [Dicionário da EAP](./Dicionario_EAP_SmileTech.xlsx) · [Diagrama visual](./eap-diagrama.html)

---

## 1. Escopo do projeto

O SmileTech é um sistema SaaS multi-tenant para **pequenas clínicas odontológicas**. O projeto entrega o **MVP**: painel web para a equipe clínica (recepcionista, dentista e administrador), API backend e aplicativo móvel do paciente.

A EAP decompõe o **trabalho total do projeto** (regra dos 100%): produto de software, gerenciamento do projeto, engenharia, testes, implantação e capacitação. O que não está na EAP **não faz parte do escopo**.

### 1.1 Incluído no MVP

| Entrega | Conteúdo |
|---|---|
| Autenticação e administração | Login JWT, recuperação de senha, usuários, clínicas e troca de contexto |
| Pacientes | Cadastro, anamnese em PDF e documentos/exames |
| Agenda e atendimento | Grade, agendamentos, calendário, bloqueios, fila, check-in e notas de sessão |
| Financeiro e indicadores | Cobranças, pagamentos, despesas e dashboard |
| App do paciente | OTP/biometria, agenda, check-in (GPS/QR), documentos, cobranças e chamada in-app |
| Trabalho de projeto | Gestão, especificação, plataforma, testes, implantação e treinamento |

### 1.2 Fora do escopo (Fases 2 e 3)

Não integram esta EAP: odontograma digital e planos de tratamento (`UC_011` a `UC_013`), histórico clínico unificado SOAP (`UC_015`), termos de consentimento (`UC_016`, `UC_017`), comissões (`UC_021`), relatórios financeiros exportáveis (`UC_023`), matriz RBAC configurável (`UC_025`), estoque, prótese, WhatsApp, BI, prescrições digitais e automações de marketing.

A configuração de papéis no MVP é **fixa** (`ADMIN`, `DENTIST`, `RECEPTIONIST`, `PATIENT`); a autorização está na plataforma e nos módulos, não em uma tela de permissões.

### 1.3 Premissas e restrições

- Isolamento por clínica (`clinicId` no JWT) em todas as operações autenticadas.
- Autenticação local (JWT + PBKDF2); sem provedor de identidade externo.
- Pix e boleto no MVP são **demonstração visual**, sem gateway de pagamento real.
- Redis e RabbitMQ existem na infraestrutura, mas **não há integração** no código do MVP.

---

## 2. EAP — entregas principais (Figura 5-13)

Nível 1: produto/projeto. Nível 2: entregas principais. Nível 3: pacotes de trabalho (estimáveis e verificáveis).

```mermaid
flowchart TB
  ROOT["SmileTech<br/>Sistema de Gestão para Clínicas Odontológicas"]

  ROOT --> E1["1. Gerenciamento do Projeto"]
  ROOT --> E2["2. Engenharia de Requisitos e Arquitetura"]
  ROOT --> E3["3. Plataforma Base"]
  ROOT --> E4["4. Autenticação, Segurança e Administração"]
  ROOT --> E5["5. Gestão de Pacientes"]
  ROOT --> E6["6. Agenda Inteligente e Atendimento"]
  ROOT --> E7["7. Financeiro e Indicadores"]
  ROOT --> E8["8. Aplicativo Móvel do Paciente"]
  ROOT --> E9["9. Qualidade e Testes"]
  ROOT --> E10["10. Implantação e Capacitação"]

  E1 --> E11["1.1 Plano de Gerenciamento do Projeto"]
  E1 --> E12["1.2 Linha de Base do Escopo"]
  E1 --> E13["1.3 Relatórios de Acompanhamento"]
  E1 --> E14["1.4 Encerramento do Projeto"]

  E2 --> E21["2.1 Documento de Requisitos do Produto"]
  E2 --> E22["2.2 Catálogo de Casos de Uso"]
  E2 --> E23["2.3 Arquitetura de Software e ADRs"]
  E2 --> E24["2.4 Modelo de Dados"]

  E3 --> E31["3.1 Ambiente de Desenvolvimento"]
  E3 --> E32["3.2 API Backend"]
  E3 --> E33["3.3 Painel Web Base"]
  E3 --> E34["3.4 Persistência e Armazenamento"]

  E4 --> E41["4.1 Autenticação da Equipe Clínica"]
  E4 --> E42["4.2 Recuperação de Senha"]
  E4 --> E43["4.3 Gestão de Usuários"]
  E4 --> E44["4.4 Gestão de Clínicas e Multi-tenant"]

  E5 --> E51["5.1 Cadastro e Ficha de Pacientes"]
  E5 --> E52["5.2 Anamnese"]
  E5 --> E53["5.3 Documentos e Exames"]

  E6 --> E61["6.1 Grade de Horários"]
  E6 --> E62["6.2 Agendamentos"]
  E6 --> E63["6.3 Calendário Visual"]
  E6 --> E64["6.4 Bloqueios de Agenda"]
  E6 --> E65["6.5 Fila e Check-in Presencial"]
  E6 --> E66["6.6 Notas de Sessão"]

  E7 --> E71["7.1 Cobranças"]
  E7 --> E72["7.2 Pagamentos"]
  E7 --> E73["7.3 Despesas Operacionais"]
  E7 --> E74["7.4 Dashboard Executivo"]

  E8 --> E81["8.1 Autenticação do Paciente"]
  E8 --> E82["8.2 Agenda do Paciente"]
  E8 --> E83["8.3 Check-in do Paciente"]
  E8 --> E84["8.4 Perfil, Documentos e Financeiro"]
  E8 --> E85["8.5 Notificações In-App"]

  E9 --> E91["9.1 Testes Automatizados"]
  E9 --> E92["9.2 Testes de Aceitação"]
  E9 --> E93["9.3 Relatório de Qualidade"]

  E10 --> E101["10.1 Pacote de Implantação"]
  E10 --> E102["10.2 Documentação de Operação"]
  E10 --> E103["10.3 Material de Treinamento"]
```

O diagrama no formato de organograma da Figura 5-13 está em [`eap-diagrama.html`](./eap-diagrama.html) (abrir no navegador para imprimir ou capturar).

---

## 3. Dicionário da EAP

O dicionário completo, no **modelo da disciplina**, está em [`Dicionario_EAP_SmileTech.xlsx`](./Dicionario_EAP_SmileTech.xlsx).

Colunas: **Código** · **Pacote de Trabalho (EAP)** · **Descrição** (1 a 3 linhas) · **Requisitos**.

Os códigos `UC_xxx` referem-se a [`docs/use-cases.md`](../use-cases.md). Um mesmo requisito pode ser atendido por mais de um pacote (ex.: `UC_037` na fila web **6.5** e nas notificações do app **8.5**). Entregas de gestão, plataforma, testes e implantação sem requisito funcional usam **—**.

---

## 4. Mandamentos da EAP aplicados

| # | Mandamento | Como foi atendido |
|---|---|---|
| I | Cobiçar a WBS do próximo | Estrutura alinhada à Figura 5-13 (entregas) e ao modelo de dicionário da disciplina (gestão + módulos de software). |
| II | Explicitar todos os subprodutos, inclusive de gerenciamento | Entregas 1, 9 e 10 cobrem gestão, testes, implantação e treinamento — não só o código. |
| III | Não usar nomes em vão | Pacotes nomeados por **substantivos** (resultado), não por verbos de processo: *Anamnese*, *Testes de Aceitação*, *Material de Treinamento*. |
| IV | Guardar a descrição no dicionário | Cada elemento tem descrição e requisitos no XLSX. |
| V / VI | Decompor o suficiente, sem excesso | Três níveis; pacotes estimáveis (módulo/entrega), não tarefas de horas. |
| VII | Honrar o pai | Filhos são **componentes** do pai (ex.: Anamnese é parte de Gestão de Pacientes, não de Treinamento). |
| VIII | Regra dos 100% | A soma dos filhos equivale ao pai; o trabalho de projeto entra na entrega 1. |
| IX | Não decompor em um único filho | Toda entrega de nível 2 tem pelo menos três pacotes. |
| X | Não repetir o mesmo elemento em dois pais | Check-in da recepção (**6.5**) e check-in do paciente (**8.3**) são entregas distintas; compartilham requisitos, não o pacote. |

---

## 5. Rastreabilidade resumida (requisito → pacotes)

| Requisitos | Pacotes da EAP |
|---|---|
| UC_001, UC_002 | 4.1 (também 3.3 no encerramento de sessão web) |
| UC_003 | 4.2 |
| UC_004 | 5.1 |
| UC_005 | 5.2 (persistência em 3.4) |
| UC_006 | 5.3 (persistência em 3.4) |
| UC_007 | 6.2 |
| UC_008 | 6.3 |
| UC_009 | 6.1 |
| UC_010 | 6.4 |
| UC_014 | 6.6 |
| UC_018 | 7.1 |
| UC_019 | 7.2 |
| UC_020 | 7.3 |
| UC_022 | 7.4 |
| UC_024 | 4.3 |
| UC_026, UC_027 | 4.4 (shell web em 3.3) |
| UC_028, UC_029 | 8.1 |
| UC_030, UC_032, UC_033 | 8.4 |
| UC_031 | 8.2 |
| UC_034, UC_035 | 8.3 |
| UC_036, UC_038 | 6.5 |
| UC_037 | 6.5 e 8.5 |
| RG_01 a RG_05 | 2.3, 3.2 e demais módulos de negócio |
| UAT do MVP | 9.2 |
