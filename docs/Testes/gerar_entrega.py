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
OUT = Path(__file__).resolve().parent / 'entrega'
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

b = page('Plano de teste — SmileTech', 'Unisinos | Pós-graduação em Engenharia de Software | Grupo 1')
p(b, 'Eduardo Souza Brochado • Marcelo Caurrinhos Jr. • Cássio Fiuza • Luiz Eduardo Gallas')
p(b, 'Versão 1.0 — 03/10/2026 | Situação: planejamento | Recorte: agenda de consultas na aplicação web')
h(b, '1. Introdução e documentação do projeto')
p(b, 'O SmileTech é o sistema de gestão de clínicas odontológicas que estamos desenvolvendo na pós-graduação. Ele reúne cadastro de pacientes, usuários e clínicas, agenda, acompanhamento do atendimento e financeiro, além de um aplicativo para o paciente. A aplicação web é usada pela recepção, pelos dentistas e pela administração.')
p(b, 'Para esta atividade, escolhemos a agenda. É uma parte do sistema usada todos os dias e um erro nela pode causar consulta em horário errado, encaixe sem aviso ou cancelamento indevido. O objetivo deste plano é organizar o que vamos testar, como vamos testar e quais condições precisam ser atendidas para considerar esse recorte aprovado.')
p(b, 'O documento se destina aos quatro integrantes do grupo e ao professor da disciplina. Os casos foram definidos a partir da especificação do projeto; o código foi consultado para identificar as telas, as rotas e os testes já disponíveis. Este documento não apresenta resultados de uma nova execução.')
h(b, '1.1 Recorte da atividade')
p(b, 'Entram no plano: criar, listar, reagendar e cancelar consultas (UC_007); visualizar o calendário por dia, semana e mês (UC_008); respeitar a grade e os bloqueios já cadastrados; validar permissões, isolamento entre clínicas, interface e usabilidade dessas operações.')
p(b, 'A configuração da grade (UC_009), o cadastro de bloqueios (UC_010), o login e os cadastros de pacientes e profissionais serão usados na preparação. Não avaliaremos seus fluxos completos. Também ficam fora: financeiro, prontuário, tratamentos, aplicativo móvel, check-in por QR Code ou localização, notificações e testes de carga de toda a plataforma.')
h(b, '1.2 Documentação existente incluída na entrega')
table(b, ['Documento do projeto', 'Uso neste plano'], [
    ['Casos de uso — docs/use-cases.md', 'Fluxos principais, alternativas e exceções dos UC_007 e UC_008.'],
    ['PRD — docs/prd.md', 'Escopo do produto, perfis e contexto das clínicas.'],
    ['ADR 006 e ADR 007', 'Acesso por perfil, separação entre clínicas e regras da agenda.'],
    ['TDD-Agendar-Consulta-SmileTech.pdf', 'Atividade anterior do grupo sobre regras e aceitação do agendamento.'],
    ['README.md e schema.prisma', 'Preparação do ambiente e estrutura atual do banco.'],
], [0.40, 0.60])
p(b, 'As cópias desses documentos acompanham o ZIP, na pasta documentacao-projeto. A seção 6 apresenta seus caminhos completos. O plano será revisado se uma regra, o escopo ou o ambiente mudar; cada revisão deverá registrar versão, data e motivo.')

b = page('2. Requisitos a serem testados', 'Relação entre requisitos, cenários e casos de teste')
p(b, 'Os códigos R01 a R11 servem apenas para organizar este plano. P1 indica prioridade alta, por envolver regra de negócio, acesso ou integridade da agenda; P2 indica prioridade média. Os 28 casos devem ser executados, começando pelos P1.')
table(b, ['ID', 'O que deve ser verificado', 'Origem / casos'], [
    ['R01', 'Criar uma consulta com paciente e dentista válidos, procedimento e status Agendado.', 'UC_007 inserir / CT01–CT03'],
    ['R02', 'Respeitar grade, intervalo, duração, dia de atendimento e horário futuro.', 'UC_007; ADR 007; TDD / CT04–CT07'],
    ['R03', 'Impedir agendamento em período bloqueado, inclusive ao tentar forçar.', 'UC_007 FE_03 / CT08'],
    ['R04', 'Avisar conflito, permitir encaixe confirmado e liberar horário de consulta cancelada.', 'UC_007 FA_01 e FE_02; TDD / CT09–CT11'],
    ['R05', 'Reagendar sem duplicar a consulta; preservar o registro se a alteração for recusada.', 'UC_007 alterar; ADR 007 / CT12–CT14'],
    ['R06', 'Cancelar com motivo, manter histórico e impedir cancelamento indevido.', 'UC_007 cancelar; ADR 007 / CT14–CT16'],
    ['R07', 'Listar e apresentar consultas conforme período, profissional e status.', 'UC_007 listar; UC_008 / CT17–CT18, CT25'],
    ['R08', 'Exigir autenticação e respeitar limites do dentista e da clínica ativa.', 'Regras globais; UC_008; ADR 006/007 / CT19–CT21'],
    ['R09', 'Atualizar horários ao trocar os dados; evitar envio repetido e orientar sobre falhas.', 'Fluxos da agenda + critérios do grupo / CT22–CT24'],
    ['R10', 'Permitir uso claro do formulário e calendário, inclusive por teclado e em tela menor.', 'Validação de interface solicitada na atividade / CT26–CT27'],
    ['R11', 'Apresentar a agenda e concluir um agendamento em tempo aceitável no ambiente de teste.', 'Meta proposta pelo grupo / CT28'],
], [0.08, 0.56, 0.36])
h(b, '2.1 Regras adotadas e pontos de atenção')
p(b, 'Usamos a numeração atual de docs/use-cases.md: UC_007 é Gerenciar Agendamentos e UC_008 é Visualizar Calendário. O ADR 007 ainda cita números antigos. Para acesso do dentista às próprias consultas, usamos o detalhamento do ADR 007, pois a tabela resumida do UC_007 lista somente a recepção.')
p(b, 'A atividade de TDD complementa o ADR antigo: consultas Agendadas, Confirmadas, Aguardando, Em atendimento e Atendidas ocupam o horário. Canceladas não ocupam. O encaixe confirmado permite sobreposição com consulta existente, mas não permite ignorar bloqueio, grade ou horário passado.')
p(b, 'Os critérios de tempo, teclado, apresentação e facilidade de uso são metas deste plano, não medições já realizadas nem requisitos de desempenho previamente registrados. Se houver divergência de regra, o grupo deve resolvê-la e atualizar o caso antes da execução; não basta alterar o resultado esperado para acompanhar um erro do sistema.')

b = page('2.2 Preparação e cenários de aceitação', 'Base comum para tornar os testes repetíveis')
table(b, ['Item', 'Dados de teste'], [
    ['Clínicas e contas', 'Clínica A e Clínica B, ambas ativas. Na A: administrador, recepcionista e dentistas Carla Mendes e Diego Alves. Na B: recepcionista e dentista próprios. Contas ativas; usuários da A sem vínculo com a B.'],
    ['Pacientes', 'Ana Souza e Bruno Lima ativos na A; Paula Teste inativa na A; Beatriz Teste ativa somente na B. São dados fictícios, sem prontuários reais.'],
    ['Grade padrão', 'Carla e Diego: segunda-feira, 08:00–12:00, intervalos de 30 minutos. Demais dias sem grade. Consultas de 30 minutos; sem bloqueios nem consultas, salvo indicação do caso.'],
    ['Data e fuso', 'Data-base: segunda-feira, 19/10/2026. Horários em America/Sao_Paulo. Para testes automatizados novos: relógio fixo em 03/10/2026 às 08:00, exceto CT07. API: exemplo 2026-10-19T09:00:00-03:00.'],
    ['Entrada padrão', 'Recepcionista da A; paciente Ana; dentista Carla; 19/10/2026 às 09:00; procedimento Limpeza; observações vazias. Identificadores usados na API são os IDs reais desses cadastros no banco de teste.'],
], [0.24, 0.76])
p(b, 'Antes de cada caso, restaurar a base padrão e aplicar somente as alterações indicadas. Executar cada variação separadamente. Para testes manuais após a data-base, usar a próxima segunda-feira futura e ajustar também as datas relacionadas. Não alterar o relógio do computador: o caso de horário exato usa o relógio injetável do teste. As suítes existentes mantêm suas próprias datas e seu relógio fixo.')
h(b, 'Cenário A — Agendamento em horário livre (CT01)')
p(b, 'Dado que Ana está ativa e Carla atende das 08:00 às 12:00, com 09:00 livre, quando a recepcionista confirma uma limpeza em 19/10/2026 às 09:00, então a consulta deve ser criada como Agendada, com duração de 30 minutos, e aparecer na agenda.')
h(b, 'Cenário B — Encaixe confirmado (CT09 e CT10)')
p(b, 'Dado que Bruno já tem consulta com Carla às 09:00, quando a recepcionista tenta marcar Ana no mesmo horário, então o sistema deve avisar o conflito e aguardar uma decisão. Se ela voltar, não cria a consulta de Ana. Se confirmar o encaixe, mantém a consulta de Bruno e cria a de Ana.')
h(b, 'Cenário C — Horário bloqueado (CT08)')
p(b, 'Dado que Carla bloqueou 10:00–11:00, quando a recepcionista tenta marcar uma consulta às 10:30, então o sistema deve informar o bloqueio e não criar a consulta, mesmo que a requisição tente forçar o agendamento.')
h(b, 'Cenário D — Cancelamento (CT15 e CT16)')
p(b, 'Dado que Ana tem consulta agendada, quando a recepcionista informa “Paciente solicitou” e confirma o cancelamento, então o sistema deve manter o registro como Cancelado, guardar o motivo e liberar o horário. Sem motivo, a consulta deve continuar Agendada.')
p(b, 'Esses cenários usam linguagem natural na forma Dado / Quando / Então, trabalhada em BDD. Os casos a seguir detalham como verificar esses comportamentos e suas exceções.')

cases = []
def case(title, req, priority, method, setup, steps, expected):
    cid = f'CT{len(cases)+1:02}'
    cases.append(dict(id=cid, title=title, req=req, priority=priority, method=method, setup=setup, steps=steps, expected=expected))

case('Criar consulta em horário livre', 'R01', 'P1', 'Web + API',
     'Base padrão, 09:00 livre.',
     'Abrir Agendamentos, solicitar novo agendamento, preencher a entrada padrão e confirmar. Recarregar a página e consultar o registro pela API.',
     'Uma única consulta de Ana com Carla às 09:00, duração de 30 minutos, status Agendado (SCHEDULED). Exibir confirmação de sucesso. Os dados continuam iguais após recarregar.')
case('Campos obrigatórios e data inválida', 'R01', 'P1', 'Web + API',
     'Entrada padrão; em cada tentativa omitir um campo: paciente, dentista, data/horário ou procedimento. Repetir procedimento com espaços e data “invalida” na API.',
     'Tentar confirmar no formulário e repetir cada entrada inválida diretamente no POST /appointments.',
     'Nenhuma consulta criada. Na tela, indicar o preenchimento necessário; na API, retornar erro de cliente, sem erro interno 500. Observações vazias são permitidas, conforme CT01.')
case('Paciente ou dentista indisponível', 'R01', 'P1', 'API',
     'Entrada padrão. Variações independentes: Paula inativa; ID de paciente inexistente; dentista inativo; ID de dentista inexistente.',
     'Enviar cada variação ao POST /appointments, com token válido da recepção.',
     'Recusar cada tentativa, informar paciente ou dentista não encontrado/inativo e não criar consulta. Não substituir silenciosamente o cadastro informado.')
case('Limites do expediente', 'R02', 'P1', 'API + unitário',
     'Grade 08:00–12:00, intervalo de 30 minutos. Variações: 07:30, 08:00, 11:30 e 12:00.',
     'Tentar agendar cada horário, restaurando a agenda antes de cada tentativa.',
     'Aceitar 08:00 e 11:30, com 30 minutos de duração; a última termina às 12:00. Recusar 07:30 e 12:00 como fora da grade. Somente as entradas válidas geram registro.')
case('Respeitar o intervalo da grade', 'R02', 'P1', 'API + unitário',
     'Grade padrão. Primeira entrada: 09:15. Segunda: 09:30.',
     'Enviar cada horário separadamente, mantendo os demais campos da entrada padrão.',
     'Recusar 09:15 por não coincidir com o início de um intervalo da grade; aceitar 09:30 com duração de 30 minutos. O sistema não arredonda o horário solicitado.')
case('Grade ausente ou dia sem expediente', 'R02', 'P1', 'API + web',
     'Variação A: remover toda a grade de Carla. Variação B: restaurar a grade de segunda e selecionar terça-feira, 20/10/2026 às 09:00.',
     'Consultar horários na tela e tentar criar pela API em cada variação.',
     'Não oferecer horários na tela e não criar pela API. Em A, informar grade não configurada; em B, informar horário fora da grade de atendimento.')
case('Horário passado ou igual ao atual', 'R02', 'P1', 'Automatizado no serviço/domínio',
     'Fixar Clock em 19/10/2026 às 10:00. Variações: agendar às 09:00, 10:00 e 10:30 do mesmo dia.',
     'Executar uma tentativa por horário, usando a grade padrão e agenda vazia.',
     'Recusar 09:00 e 10:00 sem persistência; aceitar 10:30. O início da nova consulta precisa ser posterior ao horário atual.')
case('Bloqueio e limites do período', 'R03', 'P1', 'API + unitário',
     'Bloqueio de Carla em 19/10, das 10:00 às 11:00. Variações: 09:30, 10:00, 10:30 e 11:00.',
     'Tentar cada horário separadamente. Repetir 10:30 com forceConflict=true.',
     'Aceitar 09:30 e 11:00, que apenas encostam no bloqueio. Recusar 10:00 e 10:30; informar horário bloqueado. Forçar conflito não permite passar pelo bloqueio.')
case('Detectar conflito e desistir do encaixe', 'R04', 'P1', 'API + web',
     'Bruno com Carla às 09:00. Na API, repetir com status SCHEDULED, CONFIRMED, WAITING, IN_PROGRESS e ATTENDED. Para a tela, preparar o horário desatualizado descrito no CT10.',
     'Tentar criar Ana às 09:00 sem forceConflict. Na tela, receber o alerta e selecionar Voltar.',
     'API retorna 409 e APPOINTMENT_CONFLICT, identificando a consulta conflitante. Na tela, conflito compreensível e opção de desistir. Nenhuma consulta de Ana criada; Bruno permanece.')
case('Confirmar o encaixe após alerta', 'R04', 'P1', 'Web + API',
     'Abrir duas sessões da recepção. Na sessão A selecionar Ana às 09:00 enquanto está livre; na B salvar Bruno às 09:00 antes do envio da A.',
     'Na A, confirmar, conferir o alerta e clicar em Forçar agendamento. Reconsultar a agenda.',
     'Primeiro envio da A não cria consulta. Somente após a confirmação explícita, criar Ana como Agendada. Preservar Bruno e apresentar duas consultas no horário. Esse preparo reproduz o conflito mesmo com a tela oferecendo apenas horários livres.')
case('Reutilizar horário de consulta cancelada', 'R04', 'P1', 'Web + API',
     'Consulta de Bruno às 09:00 já em CANCELLED, com motivo registrado.',
     'Consultar os horários livres e agendar Ana às 09:00, sem forçar encaixe.',
     '09:00 disponível; Ana agendada sem alerta de conflito. Bruno continua no histórico como Cancelado, com o motivo preservado.')
case('Reagendar para horário livre', 'R05', 'P1', 'Web + API',
     'Ana agendada com Carla às 09:00, consulta com ID conhecido; 11:00 livre.',
     'Editar a consulta, selecionar 11:00 e confirmar. Recarregar a lista, consultar o calendário e os horários livres.',
     'O mesmo ID passa para 11:00, mantendo paciente, dentista e procedimento. Não criar outro registro. Liberar 09:00 e ocupar 11:00; mostrar confirmação de reagendamento.')
case('Recusar reagendamento inválido', 'R05', 'P1', 'API + web',
     'Ana às 09:00. Tentativas independentes: 14:00 fora da grade; 10:30 com bloqueio 10:00–11:00; 11:00 ocupado por Bruno.',
     'Tentar cada alteração sem forçar. Para conflito na tela, selecionar 11:00 antes de ocupá-lo em outra sessão e depois desistir do encaixe.',
     'Recusar cada alteração e informar a causa. Em todas, Ana continua às 09:00 com o mesmo ID e dados. Não criar consulta adicional nem liberar o horário original.')
case('Preservar consultas canceladas e atendidas', 'R05, R06', 'P1', 'API + web',
     'Variações independentes: consulta em CANCELLED e consulta em ATTENDED.',
     'Para cada status, tentar PUT /appointments/{id} alterando para 11:00 e PATCH /appointments/{id}/cancel com motivo “Teste”. Verificar as ações disponíveis na tela.',
     'Recusar reagendamento e cancelamento em ambos os status, sem alterar dados. A tela não deve permitir concluir ações proibidas. Preservar o motivo original da consulta já cancelada.')
case('Cancelar com motivo e preservar histórico', 'R06', 'P1', 'Web + API',
     'Ana agendada às 09:00. Motivo: “Paciente solicitou”.',
     'Abrir cancelamento e primeiro desistir; conferir que nada mudou. Reabrir, informar o motivo e confirmar. Recarregar a agenda e filtrar Cancelado.',
     'Desistir mantém Agendado. Confirmar altera o mesmo registro para CANCELLED, guarda o motivo e libera 09:00. A consulta permanece consultável no histórico; exibir confirmação.')
case('Não cancelar sem motivo', 'R06', 'P1', 'Web + API',
     'Ana agendada às 09:00. Variações do motivo: vazio e somente espaços.',
     'Tentar confirmar no modal e enviar cada variação diretamente em PATCH /appointments/{id}/cancel.',
     'Informar que o motivo é obrigatório. Não cancelar, não liberar o horário e não modificar os dados da consulta.')
case('Aplicar filtros da listagem', 'R07', 'P2', 'Web + API',
     'Na A: Ana/Carla, 19/10 09:00, Agendado; Bruno/Diego, 19/10 10:00, Agendado; Ana/Carla, 26/10 09:00, Cancelado.',
     'Filtrar 19/10, Carla e Agendado; depois trocar para Diego. Por fim limpar os filtros.',
     'Primeiro filtro retorna apenas Ana/Carla de 19/10; segundo, apenas Bruno/Diego. Ao limpar, os três registros voltam. Os filtros podem ser combinados sem apresentar consultas de outro período.')
case('Conferir calendário e detalhes', 'R07', 'P2', 'Web',
     'Ana/Carla em 19/10 às 09:00 Agendada; Bruno/Diego em 19/10 às 10:00 Confirmada; Ana/Carla em 26/10 às 11:00 Cancelada.',
     'Abrir o calendário; conferir o dia atual, navegar para 19/10, alternar dia/semana/mês, filtrar Carla e abrir os detalhes da consulta.',
     'Cada registro aparece no período e horário corretos; o filtro exclui Diego. Detalhes coincidem com a lista. Status têm identificação compreensível, sem depender apenas da cor. Navegar não altera consultas.')
case('Limites de acesso do dentista', 'R08', 'P1', 'Web + API',
     'Entrar como Carla. Na A, uma consulta de Carla e outra de Diego.',
     'Abrir lista e calendário. No calendário, ativar visão de toda a clínica. Tentar editar e cancelar a consulta de Diego por requisição direta.',
     'Lista e calendário padrão mostram as próprias consultas. Visão da clínica pode mostrar Diego; isso não concede edição. API recusa editar/cancelar a consulta de Diego com 403 e preserva o registro.')
case('Isolar os dados entre clínicas', 'R08', 'P1', 'API',
     'Token da recepção da A; IDs conhecidos de consulta, paciente Beatriz e dentista exclusivos da B.',
     'Listar e consultar o calendário da A. Tentar GET, PUT e cancelamento do ID da B; tentar criar consulta na A usando paciente ou dentista da B, um por vez.',
     'Listagens não retornam registros da B. Requisições por ID não revelam seus dados nem permitem alterações. Cadastros externos são recusados; nenhuma consulta criada ou alterada em qualquer clínica.')
case('Exigir sessão válida', 'R08', 'P1', 'API + web',
     'Consulta existente na A. Variações: sem token e token expirado.',
     'Tentar listar, criar e cancelar pela API em cada condição. Sem sessão no navegador, abrir a rota de Agendamentos diretamente.',
     'API retorna 401 e não expõe dados nem altera registros. Na web, solicitar autenticação para acessar o módulo.')
case('Atualizar os horários ao trocar a seleção', 'R09', 'P2', 'Web',
     'Carla com 09:00 livre; Diego com 09:00 bloqueado e 11:00 livre. Terça-feira sem grade.',
     'Selecionar Carla/19/10/09:00; trocar para Diego; depois trocar para 20/10. Observar carregamento e horário selecionado.',
     'Limpar a seleção anterior e mostrar a disponibilidade do novo dentista/dia. Não manter 09:00 selecionado para Diego. Sem horários, informar a situação e impedir confirmação sem nova escolha válida.')
case('Evitar envio repetido pelo formulário', 'R09', 'P1', 'Web',
     'Entrada padrão; simular resposta lenta pela aba Network do navegador.',
     'Clicar duas vezes rapidamente em Confirmar agendamento e tentar pressionar Enter enquanto a primeira requisição está em andamento.',
     'Indicar que está salvando e impedir novo envio enquanto aguarda. Ao terminar, existir uma única consulta. Verificar as requisições e a agenda. Este caso cobre repetição na mesma tela, não atomicidade entre requisições simultâneas independentes.')
case('Tratar falha de comunicação', 'R09', 'P2', 'Web',
     'Formulário preenchido com a entrada padrão, ainda não enviado.',
     'Ativar Offline no navegador antes de confirmar. Conferir a mensagem; restaurar a rede e enviar uma vez.',
     'Informar falha, sem mensagem de sucesso e sem apagar os dados preenchidos. A tentativa offline não cria registro. Com a rede restabelecida, criar uma única consulta e mostrar confirmação.')
case('Distinguir agenda vazia de indisponibilidade', 'R07', 'P2', 'Web',
     'Variação A: filtro da lista sem consultas. Variação B: segunda-feira com todos os oito intervalos de Carla ocupados.',
     'Em A, abrir a lista filtrada. Em B, abrir novo agendamento e selecionar Carla e 19/10.',
     'Em A, explicar que não há agendamentos para os filtros, mantendo os controles disponíveis. Em B, informar que não há horários disponíveis e não permitir confirmar sem horário. Não apresentar carregamento infinito.')
case('Interface em telas menores e teclado', 'R10', 'P2', 'Web',
     'Chrome e Firefox; tamanhos 1366×768 e 390×844; repetir a tela desktop com zoom de 200%.',
     'Abrir formulário, lista e calendário. Percorrer campos e botões com Tab/Shift+Tab; selecionar horário e confirmar por teclado; fechar os modais pelo controle disponível.',
     'Campos e ações essenciais acessíveis, sem sobreposição ou corte que impeça uso. Rolagem pode ser usada. Foco visível e sequência compreensível, sem ficar preso no modal. Campos, erros e seleção de horário são identificáveis.')
case('Usabilidade do fluxo completo', 'R10', 'P2', 'Sessão observada',
     'Marcelo e Luiz como participantes, um de cada vez; Eduardo observa e Cássio registra. São colegas familiarizados com o sistema, não uma amostra de usuários externos.',
     'Sem orientar onde clicar, pedir: agendar Ana às 09:00; localizar a consulta no calendário; reagendar para 11:00; cancelar com motivo. Reiniciar a base entre participantes e cronometrar cada tarefa.',
     'Cada participante conclui as quatro tarefas sem ajuda: até 3 minutos para criar, 1 para localizar, 2 para reagendar e 2 para cancelar. Registrar dúvidas, erros e pedidos de ajuda, mesmo quando a tarefa for concluída.')
case('Tempo de resposta na rotina da agenda', 'R11', 'P2', 'Medição no navegador',
     'Base isolada com 100 consultas fictícias distribuídas pelo mês, entre os dois dentistas; um usuário ativo, ambiente local sem limitação artificial de rede.',
     'Fazer uma passagem de aquecimento e 10 medições de abertura do calendário mensal e 10 de criação em horários válidos livres. Medir da ação até conteúdo utilizável ou confirmação.',
     'Em pelo menos 9 de 10 medições por operação, calendário utilizável em até 2 segundos e confirmação em até 3 segundos; nenhuma falha. Registrar tempos individuais, máquina e navegador. A conclusão vale somente para esta carga e ambiente.')

for start in range(0, len(cases), 4):
    b = page(f'2.3 Casos de teste — CT{start+1:02} a CT{start+4:02}', 'Situação inicial de todos os casos: Não executado')
    for c in cases[start:start+4]:
        h(b, f"{c['id']} — {c['title']}")
        p(b, f"{c['req']} | {c['priority']} | Execução: {c['method']}")
        p(b, 'Precondições e entradas: ' + c['setup'])
        p(b, 'Passos: ' + c['steps'])
        p(b, 'Resultado esperado: ' + c['expected'])

b = page('3. Estratégias e ferramentas de teste', 'Como os casos serão executados e acompanhados')
p(b, 'Vamos começar pelas regras e pelos acessos de maior risco. Depois verificaremos o fluxo completo na aplicação web, a interface e os tempos de resposta. As entradas válidas e inválidas foram escolhidas a partir dos casos de uso, sem depender da estrutura interna do código para decidir o resultado esperado.')
table(b, ['Tipo / técnica', 'Aplicação e ferramenta', 'Condição para finalizar'], [
    ['Unitário: limites e classes de entrada', 'Jest no backend: horário futuro, início/fim da grade, intervalos, bloqueios e conflito. Reaproveitar testes de domínio existentes.', 'Suítes selecionadas sem falhas; regras de CT04–CT09 verificadas.'],
    ['Aceitação no serviço', 'Jest com serviço real, Prisma simulado e relógio fixo. Reaproveitar appointments.service.acceptance.spec.ts.', 'Cenários selecionados aprovados. Não substitui a validação com banco e HTTP reais.'],
    ['Integração funcional e acesso', 'Postman, API NestJS e PostgreSQL de teste: criação, leitura, alteração, cancelamento, token, clínica e persistência.', 'Todos os casos API executados, respostas e estado do banco conferidos.'],
    ['Sistema e regressão', 'Navegador: percorrer tela → API → banco e retornar à tela. Reexecutar casos afetados após correções.', 'Resultados esperados atendidos; correção não quebra os fluxos principais.'],
    ['Interface e usabilidade', 'Chrome, Firefox, DevTools e observação das tarefas de CT22–CT27.', 'Critérios de cada caso atendidos e dificuldades registradas.'],
    ['Desempenho básico', 'DevTools, cronômetro e planilha; carga e amostra definidas no CT28.', 'Metas do CT28 atendidas, com ambiente e medições registrados.'],
], [0.23, 0.49, 0.28])
h(b, '3.1 TDD, BDD e ATDD no trabalho')
p(b, 'Em BDD, descrevemos o comportamento em Dado / Quando / Então para que todos entendam a mesma regra. Em ATDD, o grupo revisará os cenários e os resultados esperados antes de começar uma correção ou complemento; um colega representará a recepção e outro revisará as regras. A aceitação será baseada nesses exemplos, e não apenas em conseguir abrir a tela.')
p(b, 'No TDD, para uma regra nova ou defeito reproduzível, primeiro escreveremos um teste automatizado que falhe pelo motivo esperado, depois faremos a alteração para passar e, por último, organizaremos o código mantendo os testes verdes. Como parte da agenda já existe e possui testes, não vamos tratar a escrita posterior de um teste como prova de que toda a funcionalidade foi desenvolvida com TDD.')
p(b, 'Usaremos linguagem natural nos cenários e no roteiro manual. Cucumber não é necessário para esta entrega: a aceitação automatizada já pode ser expressa em Jest. Postman será usado nas chamadas HTTP e uma planilha no acompanhamento.')
h(b, '3.2 Automação já disponível')
p(b, 'O repositório contém testes de Period, WorkingDay, AppointmentScheduler e AppointmentsService, além de nove cenários de aceitação de criação. Eles são uma base de regressão, não evidência de que todos os 28 casos deste plano já passaram. Para executar as suítes da agenda: npm run test -w backend -- --runInBand --testPathPatterns=modules/appointments. Registrar a saída e a versão testada quando a execução ocorrer.')

b = page('3.3 Critérios, métricas e acompanhamento', 'Controle da execução e dos defeitos')
h(b, 'Condições de entrada')
p(b, 'Iniciar quando API, frontend e banco de teste estiverem acessíveis; as contas, clínicas e a base comum estiverem preparadas; o grupo tiver revisado as regras; e a versão do código estiver registrada. Conferir o fuso do backend e do navegador. A revisão deste plano considerou o commit 6fe5b6e; registrar o commit efetivamente usado na execução.')
h(b, 'Registro de cada caso')
p(b, 'A planilha registro-execucao.csv acompanha a entrega com os 28 casos em “Não executado”. Preencher responsável, data, versão, ambiente, resultado obtido, situação, evidência e defeito associado. Nos casos com variações, registrar cada uma na coluna de variações ou em linhas adicionais, preservando o ID do caso. O caso só passa quando todas as suas variações passam.')
p(b, 'Situações: Não executado, Aprovado, Reprovado e Bloqueado. Guardar capturas de tela e respostas HTTP com nomes como CT10-2026-10-06-conflito. Defeitos recebem DEF-001, DEF-002 etc., com caso relacionado, passos, esperado, obtido, gravidade, responsável e evidência. Um colega diferente de quem corrigiu deverá confirmar o reteste sempre que possível.')
table(b, ['Métrica', 'Cálculo e uso'], [
    ['Cobertura planejada', 'Requisitos com pelo menos um caso / 11 × 100. A matriz deste plano cobre 11 de 11; isso não significa aprovação do produto.'],
    ['Progresso de execução', '(Aprovados + Reprovados) / 28 × 100. Bloqueados e não executados ficam visíveis separadamente.'],
    ['Taxa de aprovação', 'Aprovados / (Aprovados + Reprovados) × 100; sem execução, informar “não calculada”. Usar a situação mais recente de cada caso.'],
    ['Defeitos abertos', 'Quantidade por gravidade e por situação: aberto, em correção, em reteste ou fechado.'],
    ['Usabilidade e resposta', 'CT27: tarefas concluídas sem ajuda, tempo e dificuldades. CT28: 10 tempos por operação e quantidade dentro da meta.'],
], [0.30, 0.70])
h(b, 'Gravidade e condições de saída')
p(b, 'Crítico: exposição entre clínicas ou perda/corrupção de dados. Alto: agendar em horário proibido, encaixar sem confirmação ou falhar no fluxo principal. Médio: problema de filtro ou interação com alternativa de uso. Baixo: apresentação que não impede a tarefa. A prioridade P1/P2 do caso indica ordem de execução; a gravidade é atribuída ao defeito encontrado.')
p(b, 'Concluir a rodada quando os 28 casos tiverem sido executados, todos os P1 estiverem aprovados, a aprovação geral for de pelo menos 95% (no mínimo 27 de 28) e não houver defeitos críticos ou altos abertos. As suítes automatizadas selecionadas devem passar. Eventual falha P2 precisa ficar documentada, com impacto, responsável e decisão expressa dos quatro integrantes sobre a pendência.')
h(b, 'Suspensão, retomada e revisão diária')
p(b, 'Se o ambiente cair ou a base estiver inconsistente, marcar os casos dependentes como Bloqueados e continuar os independentes. Retomar após restabelecer o ambiente e conferir um agendamento simples. Em caso de exposição entre clínicas, interromper a rodada de aceite até correção e reteste. No fim de cada encontro, reservar 15 minutos para atualizar a planilha, revisar defeitos e reorganizar o próximo período.')

b = page('4. Equipe e infraestrutura', 'Divisão proposta para os quatro integrantes')
table(b, ['Integrante', 'Responsabilidade principal', 'Esforço previsto'], [
    ['Eduardo Souza Brochado', 'Consolidar o plano, revisar requisitos, conduzir o acompanhamento e observar a sessão de usabilidade.', '8 horas'],
    ['Marcelo Caurrinhos Jr.', 'Preparar e executar testes de API e acesso; conferir persistência e participar da avaliação de uso.', '8 horas'],
    ['Cássio Fiuza', 'Preparar a base e o ambiente, executar a regressão automatizada e apoiar correções; registrar usabilidade.', '8 horas'],
    ['Luiz Eduardo Gallas', 'Executar os fluxos web, conferir calendário, interface e tempos; organizar evidências.', '8 horas'],
], [0.28, 0.57, 0.15])
p(b, 'Capacidade total proposta: 32 horas-pessoa, sendo 26 de atividades planejadas e 6 reservadas para correções e retestes. A distribuição poderá mudar conforme os defeitos encontrados. A aprovação final será feita pelos quatro integrantes.')
h(b, '4.1 Hardware e software')
table(b, ['Recurso', 'Uso previsto'], [
    ['Equipamentos', 'Notebooks dos integrantes. Para hospedar Docker, API e frontend, reservar uma máquina com processador de quatro núcleos, 16 GB de RAM e 10 GB livres. É uma configuração proposta para a atividade, não requisito mínimo homologado do produto.'],
    ['Aplicação', 'Node.js 22 ou superior e npm 10 ou superior, conforme README; backend NestJS 11; frontend React 19/Vite; dependências fixadas pelo package-lock.json do projeto.'],
    ['Banco e serviços', 'PostgreSQL 16 via Docker Compose e Prisma. Usar banco e volume exclusivos de teste. Redis e RabbitMQ não são dependências funcionais deste recorte; Mailpit somente se necessário para preparar contas.'],
    ['Ferramentas', 'VS Code, Git, Jest, Postman, Chrome, Firefox e DevTools. Excel ou LibreOffice Calc para o CSV. Registrar as versões dos navegadores e o sistema operacional nas evidências.'],
    ['Telas e conectividade', 'Notebook em 1366×768; viewport de 390×844 em DevTools para web responsiva. Rede local para acesso à máquina de teste. Não é necessário instalar o aplicativo móvel.'],
], [0.25, 0.75])
h(b, '4.2 Preparação do ambiente')
p(b, 'Instalar as dependências com npm ci na raiz. Criar a configuração de teste a partir do exemplo do projeto, apontando DATABASE_URL exclusivamente para o banco isolado. Subir o PostgreSQL, aplicar as migrations existentes com npm run prisma:deploy, gerar o cliente com npm run prisma:generate e iniciar backend/frontend com npm run dev. Conferir API em localhost:3000/api e aplicação em localhost:5173, salvo configuração diferente.')
p(b, 'Preparar as contas, pacientes, grades e consultas com dados fictícios. Registrar os IDs em uma folha de apoio. Não executar o seed geral sobre uma base compartilhada: o seed do projeto apaga registros. Para cada caso, restaurar apenas os dados da base isolada usados na rodada. Não usar o simulador de autenticação para validar permissões; usar login e tokens reais das contas de teste.')

b = page('5. Cronograma de atividades', 'Proposta de execução: 05 a 09 de outubro de 2026')
p(b, 'Como o enunciado não informa a data da entrega, propomos a semana abaixo. As datas podem ser ajustadas pelo grupo mantendo a sequência e a capacidade estimada. Horas-pessoa são a soma do esforço dos integrantes, não a duração de cada encontro.')
table(b, ['Atividade / marco', 'Início', 'Fim', 'Responsáveis', 'Horas-pessoa'], [
    ['Revisar requisitos, cenários e critérios de aceite', '05/10', '05/10', 'Todos', '4'],
    ['Preparar ambiente e dados; confirmar condição de entrada', '05/10', '05/10', 'Cássio e Marcelo', '4'],
    ['Executar regras, API, acesso e regressão automatizada', '06/10', '07/10', 'Marcelo e Cássio', '8'],
    ['Executar fluxos web, interface, usabilidade e tempos', '07/10', '08/10', 'Luiz e Eduardo; apoio dos demais em CT27', '6'],
    ['Corrigir e retestar defeitos; repetir casos afetados', '08/10', '09/10', 'Todos, conforme defeitos', '6 (reserva)'],
    ['Avaliar métricas, revisar evidências e fechar a entrega', '09/10', '09/10', 'Todos', '4'],
], [0.35, 0.10, 0.10, 0.29, 0.16])
p(b, 'Marcos: plano e base revisados em 05/10; primeira rodada concluída em 08/10; retestes e avaliação final em 09/10. Se um defeito crítico/alto continuar aberto ou o esforço ultrapassar a reserva, registrar a pendência e replanejar a conclusão, sem declarar aprovação por causa do prazo.')
h(b, '6. Documentação complementar')
p(b, 'A entrega inclui os documentos do próprio projeto listados abaixo. Não foram usadas referências acadêmicas externas. Os arquivos originais foram copiados sem alteração e mantêm seus nomes e subpastas dentro de documentacao-projeto.')
table(b, ['Arquivo anexado', 'Finalidade'], [
    ['docs/use-cases.md', 'Especificação funcional completa; destaque para UC_007 e UC_008.'],
    ['docs/prd.md', 'Requisitos e visão geral do SmileTech.'],
    ['ADR/006-arquitetura-multi-clinicas-e-controle-acesso-hierarquico.md', 'Clínica ativa, vínculos e acesso.'],
    ['ADR/007-agenda-e-gestao-de-horarios.md', 'Grade, bloqueios, conflitos e cancelamento.'],
    ['docs/TDD/TDD-Agendar-Consulta-SmileTech.pdf', 'Atividade anterior de testes de aceitação e TDD.'],
    ['README.md; backend/prisma/schema.prisma', 'Execução local e estrutura atual dos dados.'],
], [0.61, 0.39])
p(b, 'O modelo atual de persistência é PostgreSQL/Prisma. O arquivo histórico docs/mongodb-schema.md não foi adotado como estrutura do ambiente de teste.')
p(b, 'Também acompanham a entrega: este plano em PDF e Word editável, registro-execucao.csv com os 28 casos e registro-defeitos.csv para preenchimento durante a execução. Os resultados da atividade anterior de TDD pertencem àquela execução e não preenchem automaticamente o registro deste plano.')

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

doc.core_properties.title = 'Plano de teste — SmileTech'
doc.core_properties.author = 'Eduardo Souza Brochado; Marcelo Caurrinhos Jr.; Cássio Fiuza; Luiz Eduardo Gallas'
doc.core_properties.subject = 'Agenda de consultas — planejamento de testes'
doc.save(OUT / 'Plano_de_Teste_SmileTech.docx')

def page_frame(canvas, document):
    canvas.saveState()
    canvas.setFont('Arial', 8)
    canvas.setFillColor(colors.HexColor('#52656A'))
    canvas.drawString(51, A4[1]-29, 'SMILETECH   |   PLANO DE TESTE')
    canvas.drawString(51, 26, 'Grupo 1 • 03/10/2026')
    canvas.drawRightString(A4[0]-51, 26, str(document.page))
    canvas.restoreState()

pdf = SimpleDocTemplate(str(OUT / 'Plano_de_Teste_SmileTech.pdf'), pagesize=A4,
                        rightMargin=51.02, leftMargin=51.02, topMargin=47, bottomMargin=45,
                        title='Plano de teste — SmileTech', author=doc.core_properties.author)
pdf.build(story, onFirstPage=page_frame, onLaterPages=page_frame)

with (OUT / 'registro-execucao.csv').open('w', encoding='utf-8-sig', newline='') as f:
    writer = csv.writer(f, delimiter=';')
    writer.writerow(['Caso', 'Título', 'Requisito', 'Prioridade', 'Método', 'Situação', 'Responsável', 'Data', 'Commit', 'Ambiente', 'Variações executadas', 'Resultado obtido', 'Evidência', 'Defeito', 'Reteste'])
    for c in cases:
        writer.writerow([c['id'], c['title'], c['req'], c['priority'], c['method'], 'Não executado'] + ['']*9)
with (OUT / 'registro-defeitos.csv').open('w', encoding='utf-8-sig', newline='') as f:
    csv.writer(f, delimiter=';').writerow(['ID', 'Caso/variação', 'Título', 'Passos', 'Esperado', 'Obtido', 'Gravidade', 'Situação', 'Responsável', 'Data', 'Commit', 'Ambiente', 'Evidência', 'Correção', 'Reteste por', 'Resultado do reteste'])

sources = ['docs/use-cases.md', 'docs/prd.md', 'ADR/006-arquitetura-multi-clinicas-e-controle-acesso-hierarquico.md',
           'ADR/007-agenda-e-gestao-de-horarios.md', 'docs/TDD/TDD-Agendar-Consulta-SmileTech.pdf',
           'README.md', 'backend/prisma/schema.prisma']
for relative in sources:
    dest = OUT / 'documentacao-projeto' / relative
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(ROOT / relative, dest)

(OUT / 'LEIA-ME.txt').write_text(
    'SMILETECH — ENTREGA DO PLANO DE TESTE\n\n'
    'Plano_de_Teste_SmileTech.pdf: versão para leitura e entrega.\n'
    'Plano_de_Teste_SmileTech.docx: versão editável.\n'
    'registro-execucao.csv: 28 casos planejados, ainda não executados nesta rodada.\n'
    'registro-defeitos.csv: modelo para registro de defeitos.\n'
    'documentacao-projeto/: cópias dos documentos existentes citados no plano.\n\n'
    'Os CSVs usam separador ponto e vírgula e codificação UTF-8.\n'
    'Cronograma e divisão de atividades são propostas para revisão pelo grupo.\n'
    'Os resultados históricos da atividade de TDD não são resultados desta rodada.\n', encoding='utf-8')

archive = OUT / 'SmileTech_Plano_de_Teste_Grupo_1.zip'
with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED) as z:
    for path in sorted(OUT.rglob('*')):
        if path.is_file() and path != archive:
            z.write(path, path.relative_to(OUT))
print(f'Gerados PDF, DOCX, 2 CSVs e ZIP com {len(cases)} casos em {len(pages)} páginas planejadas.')
