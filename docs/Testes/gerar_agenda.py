from pathlib import Path
import csv
import shutil
import zipfile
from xml.sax.saxutils import escape

from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.pagesizes import A4

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent / 'Agenda'
OUT.mkdir(parents=True, exist_ok=True)
pages = []

def page(title, subtitle=None):
    blocks = [('h1', title)]
    if subtitle:
        blocks.append(('sub', subtitle))
    pages.append(blocks)
    return blocks

def p(blocks, text):
    blocks.append(('p', text))

def h(blocks, text):
    blocks.append(('h2', text))

def table(blocks, headers, rows, widths=None):
    blocks.append(('table', headers, rows, widths))

b = page('Plano de teste — Módulo de Agenda', 'SmileTech | Unisinos | Pós-graduação em Engenharia de Software | Grupo 1')
p(b, 'Eduardo Souza Brochado • Marcelo Caurrinhos Jr. • Cássio Fiuza • Luiz Eduardo Gallas')
p(b, 'Versão 1.0 — 03/10/2026 | Planejamento da atividade de testes')
h(b, '1. Introdução e documentação existente')
p(b, 'O SmileTech é o sistema de gestão de clínicas odontológicas que estamos desenvolvendo na pós-graduação. Para esta atividade, escolhemos somente o módulo de Agenda, usado para organizar as consultas dos pacientes com os dentistas da clínica.')
p(b, 'O objetivo deste plano é definir os testes de criação, reagendamento, cancelamento e consulta da agenda, incluindo a interface dessas operações. O documento será usado pelos quatro integrantes para preparar e executar os testes e pelo professor para avaliar o planejamento.')
p(b, 'Usamos como documentação os casos de uso UC_007 — Gerenciar Agendamentos e UC_008 — Visualizar Calendário, do arquivo docs/use-cases.md, e o ADR 007 — Agenda e Gestão de Horários. O trecho da especificação referente à agenda e o ADR acompanham esta entrega. A seção 6 identifica os anexos.')
p(b, 'Grade e bloqueios serão preparados como dados de teste; verificaremos seu efeito sobre o agendamento. Login, cadastro de pacientes, usuários, clínicas, financeiro, prontuário, fila de atendimento e aplicativo móvel ficam fora deste plano. A conta da recepção e os cadastros necessários já deverão estar disponíveis.')
h(b, '2. Requisitos a serem testados')
table(b, ['ID', 'Requisito / cenário', 'Casos'], [
    ['R01', 'Criar consulta com dados obrigatórios e apresentar confirmação.', 'CT01–CT02'],
    ['R02', 'Respeitar grade, intervalos, bloqueios e horário futuro.', 'CT03–CT05'],
    ['R03', 'Avisar conflito e só permitir encaixe após confirmação.', 'CT06'],
    ['R04', 'Reagendar sem duplicar a consulta nem perder os dados anteriores em caso de erro.', 'CT07–CT08'],
    ['R05', 'Cancelar com motivo, manter o histórico e liberar o horário.', 'CT09–CT10'],
    ['R06', 'Apresentar corretamente os filtros, o calendário e os detalhes da consulta.', 'CT11'],
    ['R07', 'Permitir uso claro da agenda, com campos, mensagens e ações acessíveis.', 'CT12'],
], [0.09, 0.75, 0.16])
p(b, 'R01 e R03 a R06 vêm dos fluxos do UC_007 e UC_008. R02 considera também o detalhamento do ADR 007 e a atividade de TDD de agendamento já existente no projeto. R07 atende à validação de interface e usabilidade solicitada no enunciado.')
p(b, 'Adotamos a numeração atual dos casos de uso; o ADR 007 ainda usa números antigos. Um encaixe confirmado pode sobrepor uma consulta, mas não pode ignorar grade, bloqueio ou horário passado. O plano deverá ser atualizado se essas regras mudarem. Os casos estão planejados, ainda sem resultados de uma nova execução.')

b = page('2.1 Dados e cenários de aceitação', 'Preparação comum aos 12 casos de teste')
table(b, ['Item', 'Preparação'], [
    ['Usuário e pacientes', 'Recepcionista autenticada na clínica de teste. Ana Souza e Bruno Lima cadastrados e ativos, com dados fictícios.'],
    ['Dentistas e grade', 'Carla Mendes e Diego Alves, ativos na mesma clínica, com grade às segundas-feiras das 08:00 às 12:00, em intervalos de 30 minutos. Terça-feira sem expediente.'],
    ['Data e entrada padrão', 'Segunda-feira, 19/10/2026, às 09:00; paciente Ana; dentista Carla; procedimento Limpeza; observações vazias. Fuso: America/Sao_Paulo.'],
    ['Agenda inicial', 'Sem consultas e sem bloqueios, salvo indicação do caso. Cada variação começa com a base restaurada e somente os registros necessários.'],
], [0.24, 0.76])
p(b, 'Usar banco exclusivo de teste. Nos testes manuais, se a data-base já tiver passado, trocar pela próxima segunda-feira futura e ajustar os demais dias. Nos automatizados, fixar o relógio antes da data-base; CT05 define seu próprio relógio. A data não deve fazer um teste falhar apenas porque foi executado em outro dia.')
h(b, 'Cenário 1 — Consulta em horário livre (CT01)')
p(b, 'Dado que Ana está ativa e Carla tem 09:00 livre dentro da grade, quando a recepcionista confirma uma limpeza para esse horário, então a consulta deve ficar Agendada, com duração de 30 minutos, e aparecer na agenda.')
h(b, 'Cenário 2 — Conflito de horário (CT06)')
p(b, 'Dado que Bruno já tem consulta com Carla às 09:00, quando a recepcionista tenta marcar Ana no mesmo horário, então o sistema deve avisar o conflito. Se ela desistir, não deve criar outra consulta. Se confirmar o encaixe, deve manter Bruno e criar a consulta de Ana.')
h(b, 'Cenário 3 — Reagendamento (CT07 e CT08)')
p(b, 'Dado que Ana está agendada às 09:00, quando a recepcionista muda a consulta para 11:00 e esse horário está livre, então a mesma consulta deve passar para 11:00 e liberar 09:00. Se o novo horário for inválido, a consulta original deve permanecer às 09:00.')
h(b, 'Cenário 4 — Cancelamento (CT09 e CT10)')
p(b, 'Dado que Ana tem uma consulta agendada, quando a recepcionista informa “Paciente solicitou” e confirma o cancelamento, então a consulta deve ficar Cancelada, mantendo o motivo e liberando o horário. Se o motivo estiver vazio, o cancelamento não deve ser concluído.')
p(b, 'Esses cenários descrevem o comportamento em linguagem natural, no formato Dado / Quando / Então usado em BDD. Os casos a seguir trazem as entradas, os passos e os resultados esperados para verificar cada situação.')

cases = []
def case(title, req, priority, method, setup, steps, expected):
    cases.append(dict(id=f'CT{len(cases)+1:02}', title=title, req=req, priority=priority, method=method, setup=setup, steps=steps, expected=expected))

case('Agendar consulta em horário livre', 'R01', 'P1', 'Tela + API',
     'Base padrão: Ana, Carla, 19/10/2026 às 09:00, Limpeza.',
     'Abrir Agendamentos, solicitar novo agendamento, preencher os dados e confirmar. Recarregar a página e abrir a consulta.',
     'Criar uma única consulta, com status Agendado e duração de 30 minutos. Mostrar confirmação de sucesso. Paciente, profissional, data, horário e procedimento devem continuar corretos após recarregar.')
case('Validar campos obrigatórios', 'R01', 'P1', 'Tela + API',
     'Entrada padrão. Em tentativas separadas, deixar vazio paciente, dentista, data/horário ou procedimento; repetir procedimento com espaços.',
     'Tentar confirmar cada variação no formulário e enviar os mesmos dados inválidos à API de agendamento.',
     'Não criar consulta. A tela deve indicar o preenchimento necessário e permitir correção; a API deve recusar os dados inválidos. Observações são opcionais, como verificado no CT01.')
case('Respeitar limites e intervalos da grade', 'R02', 'P1', 'API + testes unitários',
     'Grade 08:00–12:00, intervalo de 30 minutos. Entradas: 07:30, 08:00, 09:15, 11:30 e 12:00 em 19/10; 09:00 em 20/10, terça-feira.',
     'Tentar criar uma consulta em cada horário, com os demais dados padrão e agenda restaurada entre tentativas.',
     'Aceitar 08:00 e 11:30, com duração de 30 minutos. Recusar 07:30 e 12:00 por estarem fora da grade, 09:15 por não respeitar o intervalo e terça-feira por não haver expediente. Não arredondar horários.')
case('Impedir agendamento em período bloqueado', 'R02', 'P1', 'API + testes unitários',
     'Bloqueio de Carla em 19/10, das 10:00 às 11:00. Entradas independentes: 09:30, 10:00, 10:30 e 11:00.',
     'Tentar cada horário e repetir 10:30 com forceConflict=true.',
     'Recusar 10:00 e 10:30, informando horário bloqueado; forçar conflito não deve liberar o bloqueio. Aceitar 09:30 e 11:00, pois essas consultas não invadem o período bloqueado.')
case('Impedir agendamento no passado', 'R02', 'P1', 'Teste automatizado no serviço',
     'Relógio do teste fixado em 19/10/2026 às 10:00. Agenda vazia e grade padrão.',
     'Tentar agendar às 09:00, 10:00 e 10:30 do mesmo dia, separadamente.',
     'Recusar 09:00 e 10:00 sem criar registro; aceitar 10:30. A nova consulta deve começar depois do horário atual. Usar o relógio injetável do teste, sem alterar o relógio do computador.')
case('Avisar conflito e confirmar ou desistir do encaixe', 'R03', 'P1', 'Tela + API',
     'Duas sessões da recepção. Na A, selecionar Ana/Carla às 09:00 enquanto está livre. Na B, salvar Bruno/Carla às 09:00 antes do envio da A.',
     'Na A, confirmar e depois selecionar Voltar no alerta. Restaurar a base, repetir o preparo e, desta vez, selecionar Forçar agendamento.',
     'Primeira tentativa retorna conflito (409, APPOINTMENT_CONFLICT), sem criar Ana. Desistir mantém somente Bruno. Confirmar o encaixe cria Ana como Agendada e preserva Bruno. A tela deve explicar o conflito antes da decisão.')
case('Reagendar para horário livre', 'R04', 'P1', 'Tela + API',
     'Ana agendada com Carla às 09:00; consulta com ID conhecido; 11:00 livre.',
     'Abrir a consulta, alterar o horário para 11:00 e confirmar. Recarregar lista e calendário.',
     'Atualizar o mesmo registro para 11:00, sem criar cópia. Preservar paciente e procedimento, liberar 09:00 e ocupar 11:00. Mostrar confirmação de reagendamento; lista e calendário devem concordar.')
case('Preservar consulta ao recusar reagendamento', 'R04', 'P1', 'API',
     'Ana agendada às 09:00. Variações independentes: tentar 14:00; tentar 10:30 com bloqueio 10:00–11:00; tentar 11:00 ocupado por Bruno, sem forçar.',
     'Enviar cada alteração à API, restaurando o cenário entre tentativas; consultar novamente a consulta de Ana.',
     'Recusar cada alteração, informando fora da grade, bloqueio ou conflito conforme a entrada. Ana continua às 09:00 com o mesmo ID e dados. Não liberar o horário original nem criar consulta adicional.')
case('Cancelar com motivo e liberar o horário', 'R05', 'P1', 'Tela + API',
     'Ana agendada às 09:00; motivo “Paciente solicitou”.',
     'Abrir cancelamento e desistir; conferir a consulta. Reabrir, preencher o motivo e confirmar. Filtrar Cancelado e tentar agendar Bruno às 09:00.',
     'Desistir mantém Agendado. Confirmar muda o mesmo registro para Cancelado, guarda o motivo e mostra confirmação. A consulta de Ana permanece no histórico; Bruno pode ocupar 09:00 sem alerta de conflito.')
case('Recusar cancelamento sem motivo', 'R05', 'P1', 'Tela + API',
     'Ana agendada às 09:00. Motivo vazio e, em nova tentativa, apenas espaços.',
     'Tentar confirmar cada variação no modal e enviar o cancelamento diretamente à API.',
     'Informar que o motivo é obrigatório. A consulta continua Agendada e mantém seus dados; o horário não é liberado.')
case('Conferir filtros e calendário', 'R06', 'P2', 'Tela',
     'Ana/Carla em 19/10 às 09:00, Agendada; Bruno/Diego em 19/10 às 10:00, Agendada; Ana/Carla em 26/10 às 11:00, Cancelada.',
     'Filtrar lista por 19/10, Carla e Agendado; limpar filtros. No calendário, navegar entre períodos, alternar dia/semana/mês, filtrar Carla e abrir os detalhes. Aplicar também um filtro sem resultados.',
     'Primeiro filtro mostra só Ana de 19/10; limpar recupera os três registros. Calendário respeita período e dentista, com data, hora e status corretos. Detalhes coincidem com a lista; filtros vazios têm mensagem clara.')
case('Validar interface e facilidade de uso da agenda', 'R07', 'P2', 'Tela + observação',
     'Base padrão. Chrome e Firefox; tela 1366×768 e viewport 390×844. Luiz executa; Eduardo observa sem orientar onde clicar.',
     'Agendar Ana, localizar no calendário, reagendar para 11:00 e cancelar com motivo. Repetir a navegação pelos campos e botões com teclado; conferir mensagens e seleção de horário nas duas dimensões.',
     'Concluir as quatro tarefas sem ajuda, em até 8 minutos por rodada. Campos, foco e horário escolhido identificáveis; botões acessíveis, sem cortes ou sobreposições que impeçam uso. Status compreensível além da cor. Registrar tempo, dúvidas, erros e pedidos de ajuda.')

for start in range(0, len(cases), 4):
    b = page(f'2.2 Casos de teste — CT{start+1:02} a CT{start+4:02}', 'Situação inicial: Não executado | P1: alta prioridade; P2: média prioridade')
    for c in cases[start:start+4]:
        h(b, f"{c['id']} — {c['title']}")
        p(b, f"{c['req']} | {c['priority']} | Execução: {c['method']}")
        p(b, 'Precondições e entradas: ' + c['setup'])
        p(b, 'Passos: ' + c['steps'])
        p(b, 'Resultado esperado: ' + c['expected'])

b = page('3. Estratégias e ferramentas de teste', 'Execução, acompanhamento e critérios de conclusão')
p(b, 'Vamos usar testes funcionais baseados nos casos de uso: entradas válidas e inválidas, valores nos limites da grade e verificação de mudanças de estado. Começaremos por CT01 a CT10, que cobrem as regras principais, e depois executaremos CT11 e CT12, de visualização e uso da agenda.')
table(b, ['Abordagem / ferramenta', 'Aplicação e conclusão'], [
    ['Unitários e aceitação — Jest', 'Reaproveitar as suítes da agenda para grade, bloqueio, horário futuro e conflito. Finalizar quando os testes selecionados passarem. Testes com Prisma simulado não comprovam persistência no banco real.'],
    ['Integração — Postman + banco de teste', 'Enviar criação, alteração e cancelamento à API; conferir respostas e consultar o registro depois. Finalizar quando cada resultado esperado dos casos API for atendido.'],
    ['Funcional e interface — navegadores', 'Executar os roteiros pela tela, recarregar dados e comparar lista e calendário. Usar DevTools para o tamanho menor. Finalizar conforme CT01–CT12 aplicáveis.'],
    ['Usabilidade — observação e cronômetro', 'CT12 avalia tarefas sem ajuda e registra dificuldades. A meta de 8 minutos é proposta pelo grupo; a avaliação com um colega familiarizado não representa pesquisa com usuários externos.'],
], [0.33, 0.67])
h(b, '3.1 Aplicação de TDD, BDD e ATDD')
p(b, 'BDD aparece nos cenários em Dado / Quando / Então, para descrever o comportamento esperado de forma compreensível. Em ATDD, o grupo revisará e combinará esses exemplos antes de corrigir ou complementar uma regra. Em TDD, primeiro criaremos um teste que reproduza o defeito ou a regra nova, depois faremos a alteração para ele passar e, por último, reorganizaremos o código mantendo os testes verdes.')
p(b, 'Como a agenda já possui implementação e testes, este plano também prevê regressão. Não precisamos adicionar Cucumber para a atividade: os cenários podem ser automatizados em Jest. A entrega é o planejamento, não um relatório de execução concluída.')
h(b, '3.2 Entrada, saída e tratamento de impedimentos')
p(b, 'Iniciar com aplicação e banco de teste disponíveis, dados preparados, conta da recepção funcionando e versão do código registrada. Concluir com os 12 casos aprovados, incluindo todas as variações, e testes automatizados selecionados sem falhas. Não encerrar com erro que permita horário inválido, encaixe sem confirmação ou perda de consulta.')
p(b, 'Se o ambiente ou a base falhar, marcar os casos dependentes como Bloqueados e continuar os independentes. Retomar após corrigir o ambiente e conferir um agendamento simples. Após corrigir um defeito, repetir o caso e os fluxos da agenda afetados; sempre que possível, outro colega fará o reteste.')
h(b, '3.3 Métricas e registro')
p(b, 'Usar registro-execucao.csv: caso, responsável, data, versão, resultado obtido, situação e evidência. Situações: Não executado, Aprovado, Reprovado e Bloqueado. Para casos com variações, registrar todas; basta uma falhar para o caso ficar Reprovado. Guardar capturas e respostas HTTP e relacionar os defeitos no registro-defeitos.csv.')
p(b, 'Ao fim de cada encontro, acompanhar: execução = (aprovados + reprovados) / 12 × 100; aprovação = aprovados / executados × 100; quantidade de bloqueados e de defeitos abertos. Sem execução, a taxa de aprovação fica não calculada. A cobertura planejada é 7 de 7 requisitos, conforme a matriz; isso não significa que os testes passaram.')

b = page('4. Equipe e infraestrutura', 'Planejamento para os quatro integrantes')
table(b, ['Integrante', 'Responsabilidade proposta', 'Esforço'], [
    ['Eduardo Souza Brochado', 'Revisar requisitos e plano, observar usabilidade e consolidar o acompanhamento.', '4 h'],
    ['Marcelo Caurrinhos Jr.', 'Executar chamadas de API e conferir criação, reagendamento e cancelamento.', '4 h'],
    ['Cássio Fiuza', 'Preparar ambiente e dados; executar testes automatizados e apoiar retestes.', '4 h'],
    ['Luiz Eduardo Gallas', 'Executar os roteiros na interface e conferir lista, calendário e usabilidade.', '4 h'],
], [0.29, 0.59, 0.12])
p(b, 'Usaremos os notebooks do grupo, com uma máquina de 16 GB de RAM para Docker, API e frontend. É uma configuração proposta para a atividade. Software: Node.js 22+, npm 10+, NestJS, React/Vite, PostgreSQL 16, Prisma, Jest, Postman, Chrome, Firefox, Git e editor de planilha. As versões efetivamente usadas serão registradas na execução.')
p(b, 'Preparar um banco exclusivo de teste conforme o README do projeto, aplicar as migrations e iniciar backend/frontend. Usar dados fictícios e contas previamente cadastradas. Não executar o seed geral em banco compartilhado, pois ele apaga registros. Não são necessários celular, aplicativo móvel ou serviços de outros módulos para este recorte.')
h(b, '5. Cronograma de atividades')
p(b, 'Proposta para 05 a 07/10/2026, ajustável ao prazo da disciplina. Capacidade: 16 horas-pessoa, somando o esforço dos integrantes, com 4 horas reservadas a correções e retestes.')
table(b, ['Atividade / marco', 'Início', 'Fim', 'Equipe', 'Horas-pessoa'], [
    ['Revisar cenários e preparar ambiente/base', '05/10', '05/10', 'Todos', '4'],
    ['Executar casos funcionais e automatizados', '06/10', '06/10', 'Marcelo e Cássio', '4'],
    ['Validar calendário, interface e usabilidade', '06/10', '06/10', 'Luiz e Eduardo', '2'],
    ['Corrigir e retestar; reserva de esforço', '07/10', '07/10', 'Conforme defeitos', '4'],
    ['Revisar registros e fechar a entrega', '07/10', '07/10', 'Todos', '2'],
], [0.40, 0.10, 0.10, 0.24, 0.16])
p(b, 'Marcos: base pronta em 05/10, primeira rodada em 06/10 e avaliação final em 07/10. Se houver impedimentos ou falhas abertas, registrar a pendência e ajustar o prazo; não declarar aprovação apenas para encerrar a atividade.')
h(b, '6. Documentação complementar')
p(b, 'A pasta documentacao-agenda contém: Casos_de_Uso_Agenda.txt, cópia do trecho “6. Agenda Inteligente” de docs/use-cases.md (UC_007 a UC_010), e ADR_007_Agenda.md, cópia integral do ADR da agenda. UC_009 e UC_010 servem de apoio à preparação da grade e dos bloqueios, sem ampliar o recorte de execução.')
p(b, 'Os testes já existentes em backend/src/modules/appointments e a atividade docs/TDD/TDD-Agendar-Consulta-SmileTech.pdf também orientam a regressão. Esta entrega inclui o plano em PDF e Word, os dois registros CSV para preenchimento e os anexos da agenda. O código de outros módulos não foi alterado.')

# Renderizar os mesmos blocos em Word e PDF.
doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Cm(21), Cm(29.7)
sec.top_margin = sec.bottom_margin = Cm(1.65)
sec.left_margin = sec.right_margin = Cm(1.8)
normal = doc.styles['Normal']
normal.font.name = 'Arial'
normal.font.size = Pt(10)
normal.paragraph_format.space_after = Pt(6)
normal.paragraph_format.line_spacing = 1.06
for name, size in [('Title', 21), ('Heading 1', 18), ('Heading 2', 11.5)]:
    doc.styles[name].font.name = 'Arial'
    doc.styles[name].font.size = Pt(size)
    doc.styles[name].font.color.rgb = RGBColor.from_string('20585C')
    doc.styles[name].paragraph_format.space_before = Pt(9)
    doc.styles[name].paragraph_format.space_after = Pt(5)
header = sec.header.paragraphs[0]
header.text = 'SMILETECH   |   PLANO DE TESTE'
header.style = doc.styles['Caption']
footer = sec.footer.paragraphs[0]
footer.text = 'Grupo 1 • 03/10/2026                                               '
field = OxmlElement('w:fldSimple')
field.set(qn('w:instr'), 'PAGE')
footer._p.append(field)
footer.runs[0].font.size = Pt(8)

fontroot = Path('C:/Windows/Fonts')
pdfmetrics.registerFont(TTFont('Arial', str(fontroot / 'arial.ttf')))
pdfmetrics.registerFont(TTFont('ArialBold', str(fontroot / 'arialbd.ttf')))
pdfmetrics.registerFontFamily('Arial', normal='Arial', bold='ArialBold', italic='Arial', boldItalic='ArialBold')
styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='BodyST', fontName='Arial', fontSize=9.6, leading=13.0, spaceAfter=6))
styles.add(ParagraphStyle(name='TitleST', fontName='ArialBold', fontSize=18, leading=22, textColor=colors.HexColor('#20585C'), spaceAfter=9))
styles.add(ParagraphStyle(name='HeadST', fontName='ArialBold', fontSize=11.1, leading=14, textColor=colors.HexColor('#20585C'), spaceBefore=9, spaceAfter=5, keepWithNext=True))
styles.add(ParagraphStyle(name='SubST', fontName='Arial', fontSize=9, leading=12, textColor=colors.HexColor('#52656A'), spaceAfter=10))
styles.add(ParagraphStyle(name='CellST', fontName='Arial', fontSize=8.7, leading=11.7))
styles.add(ParagraphStyle(name='CellHeadST', fontName='ArialBold', fontSize=8.7, leading=11.7, textColor=colors.white))
story = []
available_width = A4[0] - 2 * 51.02

for page_idx, blocks in enumerate(pages):
    if page_idx:
        doc.add_page_break()
        story.append(PageBreak())
    for block in blocks:
        kind = block[0]
        if kind in ('h1', 'h2', 'p', 'sub'):
            content = block[1]
            if kind == 'h1':
                doc.add_heading(content, level=1)
            elif kind == 'h2':
                doc.add_heading(content, level=2)
            else:
                para = doc.add_paragraph(content)
                if kind == 'sub':
                    for run in para.runs:
                        run.font.size = Pt(9)
                        run.font.color.rgb = RGBColor.from_string('52656A')
            pdfstyle = {'h1':'TitleST', 'h2':'HeadST', 'p':'BodyST', 'sub':'SubST'}[kind]
            story.append(Paragraph(escape(content), styles[pdfstyle]))
        elif kind == 'table':
            _, headers, rows, widths = block
            widths = widths or [1 / len(headers)] * len(headers)
            t = doc.add_table(rows=1, cols=len(headers))
            t.style = 'Table Grid'
            t.autofit = False
            for col, fraction in zip(t.columns, widths):
                col.width = Cm(17.4 * fraction)
            for idx, label in enumerate(headers):
                t.rows[0].cells[idx].text = label
            for row in rows:
                cells = t.add_row().cells
                for idx, text in enumerate(row):
                    cells[idx].text = text
            for ridx, row in enumerate(t.rows):
                for idx, cell in enumerate(row.cells):
                    cell.width = Cm(17.4 * widths[idx])
                    for para in cell.paragraphs:
                        para.paragraph_format.space_after = Pt(4)
                        para.paragraph_format.space_before = Pt(3)
                        para.paragraph_format.line_spacing = 1.0
                        for run in para.runs:
                            run.font.size = Pt(8.5)
                            if ridx == 0:
                                run.bold = True
                                run.font.color.rgb = RGBColor(255, 255, 255)
                    if ridx == 0:
                        shade = OxmlElement('w:shd')
                        shade.set(qn('w:fill'), '20585C')
                        cell._tc.get_or_add_tcPr().append(shade)
                trpr = row._tr.get_or_add_trPr()
                trpr.append(OxmlElement('w:cantSplit'))
            t.rows[0]._tr.get_or_add_trPr().append(OxmlElement('w:tblHeader'))
            doc.add_paragraph().paragraph_format.space_after = Pt(0)
            pdata = [[Paragraph(escape(x), styles['CellHeadST']) for x in headers]]
            pdata += [[Paragraph(escape(x), styles['CellST']) for x in row] for row in rows]
            pt = Table(pdata, colWidths=[available_width * w for w in widths], repeatRows=1, hAlign='LEFT')
            pt.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#20585C')),
                ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.HexColor('#F1F6F6'), colors.white]),
                ('GRID', (0,0), (-1,-1), 0.35, colors.HexColor('#B9CBCB')),
                ('VALIGN', (0,0), (-1,-1), 'TOP'),
                ('LEFTPADDING', (0,0), (-1,-1), 7), ('RIGHTPADDING', (0,0), (-1,-1), 7),
                ('TOPPADDING', (0,0), (-1,-1), 6), ('BOTTOMPADDING', (0,0), (-1,-1), 6),
            ]))
            story += [pt, Spacer(1, 8)]

doc.core_properties.title = 'Plano de teste — Módulo de Agenda — SmileTech'
doc.core_properties.author = 'Eduardo Souza Brochado; Marcelo Caurrinhos Jr.; Cássio Fiuza; Luiz Eduardo Gallas'
doc.core_properties.subject = 'Agenda de consultas — planejamento de testes'
doc.save(OUT / 'Plano_de_Teste_Agenda_SmileTech.docx')

def page_frame(canvas, document):
    canvas.saveState()
    canvas.setFont('Arial', 8)
    canvas.setFillColor(colors.HexColor('#52656A'))
    canvas.drawString(51, A4[1]-29, 'SMILETECH   |   PLANO DE TESTE')
    canvas.drawString(51, 26, 'Grupo 1 • 03/10/2026')
    canvas.drawRightString(A4[0]-51, 26, str(document.page))
    canvas.restoreState()

pdf = SimpleDocTemplate(str(OUT / 'Plano_de_Teste_Agenda_SmileTech.pdf'), pagesize=A4,
                        rightMargin=51.02, leftMargin=51.02, topMargin=47, bottomMargin=45,
                        title='Plano de teste — Módulo de Agenda — SmileTech', author=doc.core_properties.author)
pdf.build(story, onFirstPage=page_frame, onLaterPages=page_frame)

with (OUT / 'registro-execucao.csv').open('w', encoding='utf-8-sig', newline='') as f:
    writer = csv.writer(f, delimiter=';')
    writer.writerow(['Caso', 'Título', 'Requisito', 'Prioridade', 'Método', 'Situação', 'Responsável', 'Data', 'Commit', 'Ambiente', 'Variações executadas', 'Resultado obtido', 'Evidência', 'Defeito', 'Reteste'])
    for c in cases:
        writer.writerow([c['id'], c['title'], c['req'], c['priority'], c['method'], 'Não executado'] + ['']*9)
with (OUT / 'registro-defeitos.csv').open('w', encoding='utf-8-sig', newline='') as f:
    csv.writer(f, delimiter=';').writerow(['ID', 'Caso/variação', 'Título', 'Passos', 'Esperado', 'Obtido', 'Gravidade', 'Situação', 'Responsável', 'Data', 'Commit', 'Ambiente', 'Evidência', 'Correção', 'Reteste por', 'Resultado do reteste'])

annex = OUT / 'documentacao-agenda'
annex.mkdir(parents=True, exist_ok=True)
source = (ROOT / 'docs/use-cases.md').read_text(encoding='utf-8')
start = source.index('## 6. Agenda Inteligente')
end = source.index('## 7. Tratamentos e Odontograma', start)
(annex / 'Casos_de_Uso_Agenda.txt').write_text('SMILETECH — DOCUMENTAÇÃO EXISTENTE DO MÓDULO DE AGENDA\nOrigem: docs/use-cases.md, seção 6. Trecho copiado sem alteração.\n\n' + source[start:end], encoding='utf-8-sig')
shutil.copy2(ROOT / 'ADR/007-agenda-e-gestao-de-horarios.md', annex / 'ADR_007_Agenda.md')
(OUT / 'LEIA-ME.txt').write_text('SMILETECH — PLANO DE TESTE DO MÓDULO DE AGENDA\n\nPlano em PDF e Word editável.\n12 casos planejados; ainda não executados nesta rodada.\nregistro-execucao.csv e registro-defeitos.csv para preenchimento.\nOs CSVs usam ponto e vírgula e UTF-8.\ndocumentacao-agenda contém a especificação da agenda e seu ADR.\nCronograma e divisão de atividades são propostas para revisão pelo grupo.\n', encoding='utf-8')
archive = OUT / 'SmileTech_Agenda_Plano_de_Teste_Grupo_1.zip'
with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED) as z:
    for path in sorted(OUT.rglob('*')):
        if path.is_file() and path != archive:
            z.write(path, path.relative_to(OUT))
print(f'Gerados PDF, DOCX, 2 CSVs e ZIP com {len(cases)} casos em {len(pages)} páginas planejadas.')
