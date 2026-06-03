# Diagrama de Casos de Uso do MVP - SmileTech

Este diagrama de casos de uso UML foi gerado utilizando o **Mermaid** e ilustra a relação entre os diferentes atores da clínica odontológica e os casos de uso ativos no escopo do MVP.

---

```mermaid
flowchart LR
 subgraph subGraph0["Módulo 1: Autenticação & Segurança"]
        UC001(["UC001: Realizar Login"])
        UC002(["UC002: Realizar Logout"])
        UC003(["UC003: Renovar Sessão"])
        UC004(["UC004: Recuperar Senha"])
  end
 subgraph subGraph1["Módulo 2: Gestão de Pacientes & Anamnese"]
        UC005(["UC005: Cadastrar Paciente"])
        UC006(["UC006: Editar Paciente"])
        UC007(["UC007: Consultar Ficha Clínica"])
        UC008(["UC008: Anexar Ficha de Anamnese (PDF)"])
        UC009(["UC009: Listar Pacientes"])
        UC010(["UC010: Anexar Documento"])
        UC011(["UC011: Inativar / Anonimizar Paciente"])
  end
 subgraph subGraph2["Módulo 3: Agenda & Lembretes"]
        UC012(["UC012: Agendar Consulta"])
        UC013(["UC013: Reagendar Consulta"])
        UC014(["UC014: Cancelar Consulta"])
        UC015(["UC015: Confirmar Consulta"])
        UC016(["UC016: Visualizar Agenda"])
        UC017(["UC017: Gerenciar Bloqueios"])
        UC018(["UC018: Configurar Lembretes"])
  end
 subgraph subGraph3["Módulo 4: Tratamentos & Odontograma"]
        UC019(["UC019: Criar Plano de Tratamento"])
        UC020(["UC020: Aprovar Plano de Tratamento"])
        UC021(["UC021: Registrar Execução de Procedimento"])
        UC022(["UC022: Consultar Odontograma"])
        UC023(["UC023: Atualizar Odontograma"])
  end
 subgraph subGraph4["Módulo 5: Prontuário Clínico (PEP)"]
        UC024(["UC024: Registrar Evolução Clínica SOAP"])
        UC025(["UC025: Consultar Histórico Clínico"])
        UC026(["UC026: Utilizar Template Clínico"])
  end
 subgraph subGraph5["Módulo 6: Prescrições & Receitas"]
        UC027(["UC027: Emitir e Assinar Receita Digitalmente"])
        UC028(["UC028: Consultar Receitas Emitidas"])
        UC029(["UC029: Enviar Receita ao Paciente"])
  end
 subgraph subGraph6["Módulo 7: Termos de Consentimento"]
        UC030(["UC030: Criar Termo de Consentimento"])
        UC031(["UC031: Anexar Termo Assinado (PDF)"])
        UC032(["UC032: Consultar Termos Assinados"])
  end
 subgraph subGraph7["Módulo 8: Gestão Financeira Básica"]
        UC033(["UC033: Gerar Cobrança"])
        UC034(["UC034: Registrar Pagamento"])
        UC035(["UC035: Consultar Histórico Financeiro"])
        UC036(["UC036: Registrar Despesa"])
        UC037(["UC037: Gerenciar Repasse Simples"])
  end
 subgraph subGraph8["Módulo 9: Relatórios & Indicadores"]
        UC038(["UC038: Consultar Indicadores Financeiros"])
        UC039(["UC039: Consultar Indicadores de Agenda"])
        UC040(["UC040: Gerar Relatórios Exportáveis"])
  end
 subgraph subGraph9["Módulo 10: Administração Geral"]
        UC041(["UC041: Cadastrar Usuário"])
        UC042(["UC042: Gerenciar Permissões"])
        UC043(["UC043: Gerenciar Configurações da Clínica"])
        UC044(["UC044: Consultar Logs de Auditoria"])
  end
    Rec["Recepcionista / Secretária"] --> Den["Dentista"]
    Den --> Adm["Administrador da Clínica"]
    Rec --- UC001 & UC002 & UC003 & UC004 & UC005 & UC006 & UC008 & UC009 & UC010 & UC011 & UC012 & UC013 & UC014 & UC015 & UC016 & UC020 & UC031 & UC033 & UC034 & UC035
    Den --- UC007 & UC008 & UC017 & UC019 & UC020 & UC021 & UC022 & UC023 & UC024 & UC025 & UC026 & UC027 & UC028 & UC029 & UC030 & UC031 & UC032
    Adm --- UC036 & UC037 & UC038 & UC039 & UC040 & UC041 & UC042 & UC043 & UC044 & UC018

     Rec:::actor
     Den:::actor
     Adm:::actor
    classDef actor fill:#ececff,stroke:#9370db,stroke-width:2px,rx:10px,ry:10px
```

---

### Notas Legenda de Atores:
* **Recepcionista**: Possui herança operacional direta para facilitar o fluxo. Trata de cadastros, agendamentos, anexação de termos/anamneses e recepção financeira.
* **Dentista**: Focado na parte clínica, evolução do paciente, orçamentos e prescrições.
* **Administrador**: Gerencia regras financeiras, parametrização do sistema, auditoria e cadastros de usuários.
* **Acúmulo de Papéis (RBAC)**: O modelo de permissões permite que um único usuário acumule múltiplos papéis (ex: Dentista + Recepcionista + Administrador). Isso é essencial para pequenos consultórios onde o profissional realiza o atendimento clínico, a recepção e a gestão administrativa no mesmo painel.

