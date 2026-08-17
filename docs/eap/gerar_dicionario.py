#!/usr/bin/env python3
"""Preenche o Dicionário da EAP no modelo da disciplina (M4_Modelo_DicionarioEAP.xlsx)."""

from copy import copy
from pathlib import Path

import openpyxl
from openpyxl.styles import Alignment, Border, Side
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parent
TEMPLATE = Path("/Users/luizgallas/Downloads/M4_Modelo_DicionarioEAP.xlsx")
OUTPUT = ROOT / "Dicionario_EAP_SmileTech.xlsx"

# (código, é_entrega_nível_2, pacote, descrição, requisitos)
# Descrições: 1 a 3 linhas. Requisitos: UC do catálogo docs/use-cases.md; "—" se N/A.
ENTRIES = [
    (
        "1",
        True,
        "Gerenciamento do Projeto",
        "Artefatos e serviços de gestão necessários para planejar, controlar o escopo e encerrar o projeto SmileTech. Inclui a linha de base do escopo e o acompanhamento da execução.",
        "—",
    ),
    (
        "1.1",
        False,
        "Plano de Gerenciamento do Projeto",
        "Documento integrador com a abordagem de escopo, cronograma, qualidade, riscos, comunicação e controle de mudanças do MVP.",
        "—",
    ),
    (
        "1.2",
        False,
        "Linha de Base do Escopo",
        "Declaração de escopo, EAP e Dicionário da EAP aprovados, usados como referência para verificação e controle de alterações.",
        "—",
    ),
    (
        "1.3",
        False,
        "Relatórios de Acompanhamento",
        "Relatórios periódicos de status, atas de reunião e registro formal de mudanças durante a execução do projeto.",
        "—",
    ),
    (
        "1.4",
        False,
        "Encerramento do Projeto",
        "Termo de aceite do MVP, lições aprendidas e arquivamento da documentação do projeto após a entrega.",
        "—",
    ),
    (
        "2",
        True,
        "Engenharia de Requisitos e Arquitetura",
        "Conjunto de especificações que definem o produto (PRD e casos de uso), a arquitetura de software e o modelo de dados do MVP.",
        "UC_001 a UC_038",
    ),
    (
        "2.1",
        False,
        "Documento de Requisitos do Produto",
        "PRD com regras de negócio, roteiros de aceitação (UAT) e recorte do MVP em relação às fases futuras.",
        "PRD (escopo MVP)",
    ),
    (
        "2.2",
        False,
        "Catálogo de Casos de Uso",
        "Especificação dos casos de uso do MVP com fluxos principal, alternativo e de exceção, e matriz ator × UC.",
        "UC_001 a UC_038",
    ),
    (
        "2.3",
        False,
        "Arquitetura de Software e ADRs",
        "Visão C4, ADRs e decisões de stack (monorepo, JWT local, multi-tenant e RBAC) que orientam a construção.",
        "RG_01; RG_02; RG_03; RG_04; RG_05",
    ),
    (
        "2.4",
        False,
        "Modelo de Dados",
        "Schema PostgreSQL/Prisma das entidades do MVP (clínica, usuário, paciente, agenda, financeiro e arquivos).",
        "RG_02; RG_04",
    ),
    (
        "3",
        True,
        "Plataforma Base",
        "Fundação técnica compartilhada: ambiente de desenvolvimento, API NestJS, painel web e persistência. Não inclui os módulos de negócio, que são entregas 4 a 8.",
        "RG_01; RG_02; RG_03",
    ),
    (
        "3.1",
        False,
        "Ambiente de Desenvolvimento",
        "Monorepo NPM Workspaces, Docker Compose (PostgreSQL e Mailpit), Dev Container e scripts unificados de execução.",
        "—",
    ),
    (
        "3.2",
        False,
        "API Backend",
        "Monólito modular NestJS 11 com autenticação JWT, guards de RBAC, isolamento por clínica e módulos de domínio.",
        "RG_01; RG_02; RG_03; RG_04",
    ),
    (
        "3.3",
        False,
        "Painel Web Base",
        "Aplicação React 19 com layout, roteamento autenticado e sessão da equipe clínica, que hospeda os módulos web.",
        "UC_002; UC_027",
    ),
    (
        "3.4",
        False,
        "Persistência e Armazenamento",
        "Banco PostgreSQL, migrations Prisma e armazenamento de arquivos de anamnese e exames.",
        "RG_02; UC_005; UC_006",
    ),
    (
        "4",
        True,
        "Módulo Autenticação, Segurança e Administração",
        "Acesso da equipe clínica, gestão de usuários e clínicas, com RBAC e isolamento multi-tenant.",
        "UC_001; UC_002; UC_003; UC_024; UC_026; UC_027",
    ),
    (
        "4.1",
        False,
        "Autenticação da Equipe Clínica",
        "Login e logout com JWT, bloqueio temporário após tentativas falhas e registro de auditoria de acesso.",
        "UC_001; UC_002",
    ),
    (
        "4.2",
        False,
        "Recuperação de Senha",
        "Redefinição de senha por e-mail com token de uso único, expiração e critérios mínimos de complexidade.",
        "UC_003",
    ),
    (
        "4.3",
        False,
        "Gestão de Usuários",
        "Cadastro, edição, ativação e desativação de contas ADMIN, DENTIST e RECEPTIONIST, com convite por e-mail.",
        "UC_024",
    ),
    (
        "4.4",
        False,
        "Gestão de Clínicas e Multi-tenant",
        "Cadastro de clínicas, hierarquia administrativa, associação usuário–clínica e troca de contexto (switch clinic).",
        "UC_026; UC_027",
    ),
    (
        "5",
        True,
        "Módulo Gestão de Pacientes",
        "Cadastro e ficha do paciente, anamnese em PDF e anexos de exames, sempre isolados pela clínica ativa.",
        "UC_004; UC_005; UC_006",
    ),
    (
        "5.1",
        False,
        "Cadastro e Ficha de Pacientes",
        "Listagem, busca, inclusão, edição e inativação lógica de pacientes, com validação e unicidade de CPF ativo.",
        "UC_004",
    ),
    (
        "5.2",
        False,
        "Anamnese",
        "Upload de PDF, versionamento (versão ativa e histórico) e restrição de envio a Dentista e Administrador.",
        "UC_005",
    ),
    (
        "5.3",
        False,
        "Documentos e Exames",
        "Anexos tipados (exame, radiografia, documento pessoal ou outro), com download e exclusão do arquivo físico.",
        "UC_006",
    ),
    (
        "6",
        True,
        "Módulo Agenda Inteligente e Atendimento",
        "Grade de horários, agendamentos, calendário, bloqueios, fila de atendimento, check-in presencial e notas de sessão.",
        "UC_007; UC_008; UC_009; UC_010; UC_014; UC_036; UC_037; UC_038",
    ),
    (
        "6.1",
        False,
        "Grade de Horários",
        "Configuração semanal de atendimento por dentista, com horário de início, fim e intervalo entre consultas.",
        "UC_009",
    ),
    (
        "6.2",
        False,
        "Agendamentos",
        "Criação, reagendamento e cancelamento com validação de grade, conflitos de horário e bloqueios.",
        "UC_007",
    ),
    (
        "6.3",
        False,
        "Calendário Visual",
        "Visões de dia, semana e mês, com código de cores por status e filtro por dentista.",
        "UC_008",
    ),
    (
        "6.4",
        False,
        "Bloqueios de Agenda",
        "Bloqueio de períodos (folga, ausência ou feriado) que impede novos agendamentos no intervalo.",
        "UC_010",
    ),
    (
        "6.5",
        False,
        "Fila de Atendimento e Check-in Presencial",
        "Fila do dia, registro de presença pela recepção, chamada do paciente e QR Code da clínica para check-in.",
        "UC_036; UC_037; UC_038",
    ),
    (
        "6.6",
        False,
        "Notas de Sessão",
        "Registro de observações clínicas ao concluir o atendimento (prontuário básico do MVP, campo sessionNotes).",
        "UC_014",
    ),
    (
        "7",
        True,
        "Módulo Financeiro e Indicadores",
        "Cobranças, pagamentos, despesas operacionais e dashboard executivo da clínica ativa.",
        "UC_018; UC_019; UC_020; UC_022",
    ),
    (
        "7.1",
        False,
        "Cobranças",
        "Inclusão, consulta, alteração e cancelamento de cobranças (Pix, boleto, cartão ou dinheiro), com e-mail ao paciente.",
        "UC_018",
    ),
    (
        "7.2",
        False,
        "Pagamentos",
        "Baixa de pagamento e atualização do status da cobrança (pendente ou paga).",
        "UC_019",
    ),
    (
        "7.3",
        False,
        "Despesas Operacionais",
        "Lançamento e listagem de despesas por categoria e período, com totais para a clínica.",
        "UC_020",
    ),
    (
        "7.4",
        False,
        "Dashboard Executivo",
        "Painel de indicadores por papel (receita, agenda e ocupação) no contexto da clínica ativa.",
        "UC_022",
    ),
    (
        "8",
        True,
        "Aplicativo Móvel do Paciente",
        "Aplicativo Ionic/Capacitor para o paciente autenticar, consultar agenda, fazer check-in e acessar documentos e cobranças.",
        "UC_028; UC_029; UC_030; UC_031; UC_032; UC_033; UC_034; UC_035; UC_037",
    ),
    (
        "8.1",
        False,
        "Autenticação do Paciente",
        "Login por OTP enviado ao e-mail cadastrado, JWT de paciente e login biométrico opcional (ECDSA).",
        "UC_028; UC_029",
    ),
    (
        "8.2",
        False,
        "Agenda do Paciente",
        "Consulta das consultas do paciente e solicitação de novo agendamento por meio da API BFF.",
        "UC_031",
    ),
    (
        "8.3",
        False,
        "Check-in do Paciente",
        "Check-in por geolocalização (até 100 m da clínica) ou pela leitura do QR Code da recepção.",
        "UC_034; UC_035",
    ),
    (
        "8.4",
        False,
        "Perfil, Documentos e Financeiro",
        "Consulta de dados pessoais, anamneses, exames e cobranças, com Pix copia-e-cola ou boleto quando houver.",
        "UC_030; UC_032; UC_033",
    ),
    (
        "8.5",
        False,
        "Notificações In-App",
        "Alerta de chamada ao consultório quando o atendimento passa ao status em andamento.",
        "UC_037",
    ),
    (
        "9",
        True,
        "Qualidade e Testes",
        "Evidências de que o produto atende aos requisitos do MVP: testes automatizados, UAT e relatório de qualidade.",
        "—",
    ),
    (
        "9.1",
        False,
        "Testes Automatizados",
        "Suítes unitárias e de integração do backend, frontend e aplicativo móvel.",
        "—",
    ),
    (
        "9.2",
        False,
        "Testes de Aceitação",
        "Execução do roteiro UAT do PRD e registro de evidências de aceite dos casos de uso do MVP.",
        "UAT do MVP",
    ),
    (
        "9.3",
        False,
        "Relatório de Qualidade",
        "Consolidação dos resultados de teste, defeitos encontrados e critérios de aceite do MVP.",
        "—",
    ),
    (
        "10",
        True,
        "Implantação e Capacitação",
        "Pacote de implantação do sistema, documentação operacional e material de treinamento dos usuários.",
        "—",
    ),
    (
        "10.1",
        False,
        "Pacote de Implantação",
        "Build de produção da API, do painel web e do APK, com configuração de ambiente e checklist de entrada em operação.",
        "—",
    ),
    (
        "10.2",
        False,
        "Documentação de Operação",
        "Guias de ambiente, variáveis, procedimentos de migrate/deploy e operação do monorepo.",
        "—",
    ),
    (
        "10.3",
        False,
        "Material de Treinamento",
        "Material de capacitação para recepcionista, dentista, administrador e paciente (aplicativo móvel).",
        "—",
    ),
]


def copy_style(src, dst):
    dst.font = copy(src.font)
    dst.fill = copy(src.fill)
    dst.alignment = copy(src.alignment)
    dst.border = copy(src.border)
    dst.number_format = src.number_format
    dst.protection = copy(src.protection)


def main():
    wb = openpyxl.load_workbook(TEMPLATE)
    ws = wb.active

    parent_src = {col: ws[f"{col}5"] for col in "BCDE"}
    child_src = {col: ws[f"{col}6"] for col in "BCDE"}

    # Remove placeholder "..." and unused preformatted rows beyond the header.
    for row in range(5, ws.max_row + 1):
        for col in range(2, 6):
            ws.cell(row=row, column=col).value = None

    medium = Side(style="medium", color="000000")
    hair = Side(style="hair", color="000000")

    start = 5
    last = start + len(ENTRIES) - 1
    for i, (code, is_parent, name, desc, reqs) in enumerate(ENTRIES):
        row = start + i
        src = parent_src if is_parent else child_src
        values = {"B": code if "." in str(code) else int(code), "C": name, "D": desc, "E": reqs}
        for col, value in values.items():
            cell = ws[f"{col}{row}"]
            copy_style(src[col], cell)
            cell.value = value
            if col == "C" and is_parent:
                cell.font = copy(parent_src["C"].font)
            if col == "E":
                cell.alignment = Alignment(horizontal="center", vertical="top", wrap_text=True)
            if col == "D":
                cell.alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)

        is_last = row == last
        bottom = medium if is_last else hair
        for col in "BCDE":
            cell = ws[f"{col}{row}"]
            left = medium if col == "B" else cell.border.left
            right = medium if col == "E" else cell.border.right
            cell.border = Border(left=left, right=right, top=hair, bottom=bottom)

        # Parent rows a bit taller for wrap; children based on description length.
        ws.row_dimensions[row].height = 36 if is_parent else 32

    ws["B2"] = "SmileTech"
    ws.column_dimensions["E"].width = 28
    ws.column_dimensions["D"].width = 72
    ws.page_setup.orientation = "landscape"
    ws.page_setup.paperSize = ws.PAPERSIZE_A4
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.print_title_rows = "2:4"

    # Clear leftover empty styled rows so the used range ends at the last entry.
    if ws.max_row > last:
        ws.delete_rows(last + 1, ws.max_row - last)

    wb.save(OUTPUT)
    print(f"Wrote {OUTPUT} ({len(ENTRIES)} linhas)")


if __name__ == "__main__":
    main()
