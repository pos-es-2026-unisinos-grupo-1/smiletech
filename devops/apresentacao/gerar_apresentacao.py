"""Gera a apresentação do trabalho de DevOps/DevSecOps (Grupo 1) no visual Unisinos.

Base: ~/Documents/Templates_PPTX/Unisinos/gerar_template.py (mesmos helpers, cores e fundos).
Requer python-pptx. O PDF de prévia usa o LibreOffice (soffice), se estiver instalado.
Executar: python devops/apresentacao/gerar_apresentacao.py

Números dos slides de evidência:
- 23/09/2026: evidencias.json e validacao.json da entrega (execução local do grupo).
- 26/09/2026: nova execução local no commit b8af419 (Gitleaks, Semgrep, npm audit, test:ci).
"""
from pathlib import Path
import re
import shutil
import subprocess

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.opc.constants import RELATIONSHIP_TYPE as RT
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt

HERE = Path(__file__).resolve().parent
ASSETS = HERE / 'assets'
SAIDA = HERE.parent / 'DevOps_Grupo_1 2' / 'DevOps_Grupo_1'
DESTINO = SAIDA / 'Apresentacao_SmileTech_DevSecOps_Grupo_1.pptx'

CORES = {
    'AZUL': '253786', 'AZUL_ESCURO': '1B2560', 'LARANJA': 'FE4900',
    'AZUL_CLARO': 'EEF1FA', 'AZUL_TEXTO_CLARO': 'C9D1F2', 'CINZA': '4A4F6A',
}
AZUL, AZUL_ESCURO, LARANJA, AZUL_CLARO, AZUL_TEXTO_CLARO, CINZA = (
    RGBColor.from_string(v) for v in CORES.values())
BRANCO = RGBColor(0xFF, 0xFF, 0xFF)
FONTE = 'Roboto'
FONTE_CODIGO = 'Roboto Mono'
RODAPE = 'UNISINOS · Cultura e Práticas DevOps e DevSecOps · Grupo 1'

prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
BLANK = prs.slide_layouts[6]


def aplicar_tema():
    tema = prs.slide_master.part.part_related_by(RT.THEME)
    xml = tema.blob.decode('utf-8')
    xml = xml.replace('<a:latin typeface="Calibri"/>', f'<a:latin typeface="{FONTE}"/>')
    esquema = {
        'dk2': CORES['AZUL'], 'lt2': CORES['AZUL_CLARO'],
        'accent1': CORES['AZUL'], 'accent2': CORES['LARANJA'],
        'accent3': CORES['AZUL_ESCURO'], 'accent4': CORES['CINZA'],
        'accent5': CORES['AZUL_TEXTO_CLARO'], 'accent6': '21409A',
        'hlink': CORES['AZUL'], 'folHlink': CORES['CINZA'],
    }
    for nome, cor in esquema.items():
        xml = re.sub(rf'<a:{nome}>.*?</a:{nome}>', f'<a:{nome}><a:srgbClr val="{cor}"/></a:{nome}>', xml)
    xml = re.sub(r'<a:clrScheme name="[^"]*"', '<a:clrScheme name="Unisinos"', xml)
    xml = re.sub(r'<a:fontScheme name="[^"]*"', '<a:fontScheme name="Unisinos"', xml)
    tema._blob = xml.encode('utf-8')


def slide_base(fundo, imagem=None):
    s = prs.slides.add_slide(BLANK)
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = fundo
    if imagem:
        s.shapes.add_picture(str(ASSETS / imagem), 0, 0, prs.slide_width, prs.slide_height)
    return s


def texto(s, x, y, w, h, paragrafos, size=14.0, color=AZUL, bold=False, font=FONTE,
          align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, spacing=1.15, space_after=0, italic=False):
    box = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    if isinstance(paragrafos, str):
        paragrafos = [paragrafos]
    for i, item in enumerate(paragrafos):
        txt, opt = (item, {}) if isinstance(item, str) else item
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = opt.get('spacing', spacing)
        p.space_after = Pt(opt.get('space_after', space_after))
        r = p.add_run()
        r.text = txt
        f = r.font
        f.name = opt.get('font', font)
        f.size = Pt(opt.get('size', size))
        f.bold = opt.get('bold', bold)
        f.italic = opt.get('italic', italic)
        f.color.rgb = opt.get('color', color)
    return box


def retangulo(s, x, y, w, h, fill=None, line=None, forma=MSO_SHAPE.RECTANGLE):
    r = s.shapes.add_shape(forma, Inches(x), Inches(y), Inches(w), Inches(h))
    if fill is None:
        r.fill.background()
    else:
        r.fill.solid()
        r.fill.fore_color.rgb = fill
    if line is None:
        r.line.fill.background()
    else:
        r.line.color.rgb = line
        r.line.width = Pt(1.25)
    r.shadow.inherit = False
    return r


def seta(s, x1, y1, x2, y2, cor=AZUL):
    c = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    c.line.color.rgb = cor
    c.line.width = Pt(2)
    ln = c.line._get_or_add_ln()
    ln.append(ln.makeelement(qn('a:tailEnd'), {'type': 'triangle', 'w': 'med', 'len': 'med'}))
    return c


def circulo_numero(s, x, y, numero, fill=LARANJA, d=0.5, size=16):
    c = retangulo(s, x, y, d, d, fill=fill, forma=MSO_SHAPE.OVAL)
    tf = c.text_frame
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    tf.paragraphs[0].alignment = PP_ALIGN.CENTER
    r = tf.paragraphs[0].add_run()
    r.text = str(numero)
    r.font.name, r.font.size, r.font.bold, r.font.color.rgb = FONTE, Pt(size), True, BRANCO


def simbolo(s, claro):
    s.shapes.add_picture(str(ASSETS / ('simbolo-branco.png' if claro else 'simbolo-azul.png')),
                         Inches(12.33), Inches(0.37), height=Inches(0.6))


def rodape(s, n, total, claro):
    texto(s, 0.9, 7.0, 8, 0.25, f'{RODAPE} · {n}/{total}', size=10,
          color=AZUL_TEXTO_CLARO if claro else CINZA)


def cabecalho(s, tag, titulo, subtitulo, claro=False):
    texto(s, 0.9, 0.55, 9, 0.3, tag, size=12, bold=True, color=LARANJA)
    texto(s, 0.9, 0.85, 10.8, 0.6, titulo.upper(), size=28, bold=True, color=BRANCO if claro else AZUL)
    retangulo(s, 0.95, 1.5, 1.4, 0.05, fill=LARANJA)
    texto(s, 0.9, 1.62, 10.8, 0.4, subtitulo, size=15, color=AZUL_TEXTO_CLARO if claro else CINZA)


def indicadores(s, y, itens, claro=False, largura=2.55, x0=0.9):
    for i, (valor, rotulo) in enumerate(itens):
        x = x0 + i * (largura + 0.2)
        if not claro:
            retangulo(s, x, y, largura, 1.0, fill=AZUL_CLARO)
        retangulo(s, x, y, 0.06, 1.0, fill=LARANJA)
        texto(s, x + 0.22, y + 0.1, largura - 0.3, 0.5, valor, size=26, bold=True,
              color=BRANCO if claro else AZUL)
        texto(s, x + 0.22, y + 0.62, largura - 0.3, 0.35, rotulo, size=11,
              color=AZUL_TEXTO_CLARO if claro else CINZA)


def codigo(s, x, y, w, h, linhas, titulo=None, size=11.0):
    retangulo(s, x, y, w, h, fill=AZUL_ESCURO)
    topo = y + 0.2
    if titulo:
        texto(s, x + 0.25, topo, w - 0.5, 0.3, titulo, size=10, bold=True, color=LARANJA)
        topo += 0.35
    texto(s, x + 0.25, topo, w - 0.5, h - (topo - y) - 0.15, linhas, size=size,
          color=BRANCO, font=FONTE_CODIGO, spacing=1.1)


def tabela(s, x, y, larguras, dados, size=13, altura=0.5, destaque_col=None):
    forma = s.shapes.add_table(len(dados), len(dados[0]), Inches(x), Inches(y),
                               Inches(sum(larguras)), Inches(altura * len(dados)))
    t = forma.table
    for ci, w in enumerate(larguras):
        t.columns[ci].width = Inches(w)
    for ri, linha in enumerate(dados):
        t.rows[ri].height = Inches(altura)
        for ci, valor in enumerate(linha):
            cel = t.cell(ri, ci)
            cel.fill.solid()
            cel.fill.fore_color.rgb = AZUL if ri == 0 else (AZUL_CLARO if ri % 2 == 0 else BRANCO)
            cel.margin_left = cel.margin_right = Inches(0.12)
            cel.margin_top = cel.margin_bottom = Inches(0.04)
            cel.vertical_anchor = MSO_ANCHOR.MIDDLE
            tf = cel.text_frame
            tf.word_wrap = True
            tf.paragraphs[0].text = ''
            r = tf.paragraphs[0].add_run()
            r.text = valor
            r.font.name, r.font.size = FONTE, Pt(size)
            r.font.bold = ri == 0 or (ci == 0)
            cor = AZUL
            if ri == 0:
                cor = BRANCO
            elif destaque_col is not None and ci == destaque_col:
                cor = LARANJA
                r.font.bold = True
            r.font.color.rgb = cor
    return t


def marcadores(itens):
    return ['•  ' + t for t in itens]


SLIDES = []


def slide(fn):
    SLIDES.append(fn)
    return fn


@slide
def capa(n, total):
    s = slide_base(AZUL, 'capa.jpg')
    simbolo(s, True)
    texto(s, 1.07, 3.05, 8.6, 1.9, ['SMILETECH', 'DEVSECOPS'], size=46, bold=True,
          color=BRANCO, spacing=0.95)
    retangulo(s, 1.17, 5.05, 1.97, 0.06, fill=LARANJA)
    texto(s, 1.05, 5.22, 8.0, 0.4, 'Do desenvolvimento local a uma esteira com gates de segurança',
          size=17, bold=True, color=BRANCO)
    texto(s, 1.05, 5.75, 8.5, 0.7, ['Grupo 1 · Eduardo Souza Brochado · Luiz Eduardo Gallas',
                                    'Marcelo Caurrinhos Jr. · Cássio Fiuza'], size=13, color=BRANCO)
    return s, ('EDUARDO. Apresentar o grupo e o recorte: aplicamos os três módulos no SmileTech, '
               'o projeto que já fazemos na pós.')


@slide
def projeto(n, total):
    s = slide_base(BRANCO, 'onda-branco.png')
    simbolo(s, False)
    cabecalho(s, 'O PROJETO', 'O SmileTech', 'Gestão de clínicas odontológicas, com várias clínicas na mesma aplicação.')
    cartoes = [
        ('O QUE FAZ', 'Clínicas, pacientes, agenda, check-in, fila e financeiro. App para o paciente.'),
        ('STACK', 'NestJS 11, Prisma 6 e PostgreSQL 16. Web em React 19, mobile em Ionic e Capacitor.'),
        ('RISCO', 'Dados de pacientes. Uma falha de acesso pode expor os dados de outra clínica.'),
    ]
    for i, (titulo, corpo) in enumerate(cartoes):
        x = 0.9 + i * 3.45
        retangulo(s, x, 2.3, 3.2, 2.3, fill=AZUL_CLARO)
        retangulo(s, x, 2.3, 3.2, 0.06, fill=LARANJA)
        circulo_numero(s, x + 0.3, 2.6, i + 1, fill=AZUL)
        texto(s, x + 0.95, 2.62, 2.1, 0.45, titulo, size=17, bold=True, anchor=MSO_ANCHOR.MIDDLE)
        texto(s, x + 0.3, 3.3, 2.65, 1.2, corpo, size=13.5)
    texto(s, 0.9, 4.9, 9.8, 0.35, 'Monorepo com NPM Workspaces, mantido por quatro pessoas.',
          size=14, color=CINZA)
    retangulo(s, 0.9, 5.4, 0.06, 0.66, fill=LARANJA)
    texto(s, 1.15, 5.4, 8.6, 0.66, 'Por isso a segurança faz parte do funcionamento, e não fica para o fim.',
          size=14, bold=True, anchor=MSO_ANCHOR.MIDDLE)
    rodape(s, n, total, False)
    return s, ('EDUARDO. Três cartões: o que o sistema faz, com o que é feito e por que segurança importa. '
               'Frisar o risco multi-clínica.')


@slide
def diagnostico(n, total):
    s = slide_base(AZUL, 'fundo-azul-ondas-finas.png')
    simbolo(s, True)
    cabecalho(s, 'DIAGNÓSTICO', 'Como estava antes', 'Havia código de segurança. Faltava um processo que conferisse a entrega.',
              claro=True)
    colunas = [
        ('O QUE JÁ EXISTIA', [
            'Git e instruções para subir o ambiente.',
            'Testes de autenticação, pacientes, clínicas e BFF.',
            'JWT, hash de senha e bloqueio de conta.',
        ]),
        ('O QUE FALTAVA', [
            'CI/CD, imagem da aplicação e promoção entre ambientes.',
            'Execução obrigatória dos testes a cada mudança.',
            'CORS aberto e simulador de login sem restrição.',
            'SAST, SCA, secrets scanning e DAST.',
        ]),
    ]
    for i, (titulo, itens) in enumerate(colunas):
        x = 0.9 + i * 5.7
        retangulo(s, x, 2.35, 0.06, 4.1, fill=LARANJA)
        texto(s, x + 0.3, 2.35, 5.0, 0.4, titulo, size=16, bold=True, color=BRANCO)
        texto(s, x + 0.3, 2.95, 5.0, 3.5, marcadores(itens), size=15, color=BRANCO, space_after=10)
    rodape(s, n, total, True)
    return s, ('EDUARDO. Diagnóstico honesto: a entrega dependia de comandos locais. '
               'A instalação limpa ainda revelou testes quebrando por data fixa.')


@slide
def cultura(n, total):
    s = slide_base(BRANCO, 'onda-branco.png')
    simbolo(s, False)
    cabecalho(s, 'CULTURA', 'Como a mudança entra', 'Main sempre pronta para entrega. Mudança pequena, revisada e checada.')
    retangulo(s, 0.9, 3.05, 9.6, 0.05, fill=AZUL)
    etapas = [
        ('BRANCH CURTA', 'feature/agenda', 'Mudança pequena, que cabe numa revisão.'),
        ('PULL REQUEST', 'para a main', 'A esteira roda sozinha a cada push.'),
        ('REVISÃO', 'outra pessoa', 'Olha permissão, migration e configuração, não só a tela.'),
        ('MERGE', 'check gate verde', 'Sem gate verde e aprovação, não entra.'),
    ]
    for i, (titulo, sub, corpo) in enumerate(etapas):
        x = 0.9 + i * 2.55
        circulo_numero(s, x, 2.82, i + 1, d=0.5)
        texto(s, x, 3.55, 2.3, 0.35, titulo, size=14, bold=True)
        texto(s, x, 3.9, 2.3, 0.3, sub, size=12, color=LARANJA, bold=True)
        texto(s, x, 4.25, 2.3, 1.1, corpo, size=12.5)
    retangulo(s, 0.9, 5.45, 0.06, 0.95, fill=LARANJA)
    texto(s, 1.15, 5.45, 8.6, 0.95, [
        ('Rodízio por entrega: um conduz, um revisa, um acompanha alertas, um registra métricas.',
         {'bold': True}),
        ('Revisão semanal de 15 minutos. Falha vira ajuste ou teste, sem procurar culpado.', {}),
    ], size=13.5, anchor=MSO_ANCHOR.MIDDLE, space_after=4)
    rodape(s, n, total, False)
    return s, ('EDUARDO, passa para o LUIZ no fim. Lado cultura DevOps: responsabilidade compartilhada. '
               'Lembrar que o YAML sozinho não impede push direto; precisa da proteção da branch no GitHub.')


@slide
def esteira(n, total):
    s = slide_base(BRANCO, 'onda-branco.png')
    simbolo(s, False)
    cabecalho(s, 'PIPELINE', 'A esteira, do commit ao staging',
              'GitHub Actions. Quatro jobs; o gate só passa se os três anteriores passarem.')

    def caixa(x, y, w, h, titulo, corpo, fill=AZUL_CLARO, cor=AZUL, job=None):
        retangulo(s, x, y, w, h, fill=fill)
        retangulo(s, x, y, w, 0.06, fill=LARANJA)
        texto(s, x + 0.15, y + 0.15, w - 0.3, 0.3, titulo, size=14, bold=True, color=cor)
        if job:
            texto(s, x + 0.15, y + 0.45, w - 0.3, 0.25, job, size=10, color=LARANJA if cor == AZUL else BRANCO,
                  font=FONTE_CODIGO)
        texto(s, x + 0.15, y + (0.72 if job else 0.5), w - 0.3, h - 0.8, corpo, size=11.5, color=cor)

    caixa(0.9, 3.15, 1.6, 1.3, 'GATILHO', 'PR, push na main, manual e semanal')
    caixa(2.95, 2.3, 2.45, 1.35, 'QUALIDADE', 'npm ci, Prisma, testes, build e lint novo', job='quality')
    caixa(2.95, 3.95, 2.45, 1.35, 'SEGURANÇA', 'Gitleaks, Semgrep, npm audit e SBOM', job='security')
    caixa(5.85, 3.1, 1.9, 1.4, 'IMAGENS', 'Build único e Trivy nas imagens', job='staging')
    caixa(8.15, 3.1, 2.1, 1.4, 'STAGING', 'Banco isolado, migrations, smoke, HTTP e ZAP', job='staging')
    caixa(10.65, 3.1, 1.4, 1.4, 'GATE', 'Três jobs verdes', fill=AZUL, cor=BRANCO, job='gate')

    seta(s, 2.5, 3.8, 2.95, 2.98)
    seta(s, 2.5, 3.8, 2.95, 4.62)
    seta(s, 5.4, 2.98, 5.85, 3.8)
    seta(s, 5.4, 4.62, 5.85, 3.8)
    seta(s, 7.75, 3.8, 8.15, 3.8)
    seta(s, 10.25, 3.8, 10.65, 3.8)
    texto(s, 2.95, 3.66, 2.45, 0.28, 'em paralelo', size=10.5, italic=True, color=CINZA, align=PP_ALIGN.CENTER)

    texto(s, 0.9, 5.65, 8.8, 1.1, marcadores([
        'Falha em teste, scanner ou relatório ausente para a esteira.',
        'Push aprovado na main guarda as imagens do SHA, com checksum. Relatórios ficam 14 dias.',
    ]), size=13, space_after=6)
    rodape(s, n, total, False)
    return s, ('LUIZ. Recurso visual do fluxo pedido no enunciado. Explicar da esquerda para a direita. '
               'Staging é temporário, dentro do runner, e é removido no fim do job.')


@slide
def ambientes(n, total):
    s = slide_base(BRANCO, 'onda-branco.png')
    simbolo(s, False)
    cabecalho(s, 'PIPELINE', 'Ambientes e promoção',
              'Continuous delivery: a versão fica pronta e uma pessoa do grupo aprova a publicação.')
    tabela(s, 0.9, 2.35, [2.3, 4.4, 3.9], [
        ['Ambiente', 'Como sobe', 'Critério para avançar'],
        ['Desenvolvimento', 'Compose original e npm na máquina', 'Branch curta e pull request'],
        ['Staging temporário', 'Compose no runner, banco próprio, removido no fim', 'quality e security verdes'],
        ['Main', 'Imagens do SHA com checksum, artifacts por 14 dias', 'gate verde e uma aprovação'],
        ['Produção (proposta)', 'ECR, ECS/Fargate e RDS, segredos no Secrets Manager',
         'Aprovação manual, mesmo digest, backup antes'],
    ], size=12.5, altura=0.62)
    texto(s, 0.9, 5.75, 8.8, 0.8, marcadores([
        'Promove a imagem aprovada. Não reconstrói na hora de publicar.',
        'Nenhum recurso AWS foi criado. Produção fica como proposta.',
    ]), size=13, space_after=6)
    rodape(s, n, total, False)
    return s, ('LUIZ. Estratégia de branches, ambientes e critérios de promoção. Rollback: voltar à imagem '
               'anterior se o schema for compatível; migration destrutiva exige correção à frente ou backup ensaiado.')


@slide
def evidencia_workflow(n, total):
    s = slide_base(BRANCO, 'onda-branco.png')
    simbolo(s, False)
    cabecalho(s, 'EVIDÊNCIA · WORKFLOW', 'O gate no código', '.github/workflows/devsecops.yml, versionado junto do projeto.')
    codigo(s, 0.9, 2.3, 6.4, 4.3, [
        'on:',
        '  pull_request: { branches: [main] }',
        '  push: { branches: [main] }',
        '  workflow_dispatch:',
        "  schedule: [{ cron: '23 9 * * 1' }]",
        'permissions:',
        '  contents: read',
        '',
        'staging:',
        '  needs: [quality, security]',
        '',
        'gate:',
        '  if: always()',
        '  needs: [quality, security, staging]',
        '  run: test "$QUALITY" = success && ...',
    ], titulo='devsecops.yml · trechos (172 linhas no total)', size=11)
    y = 2.3
    for rotulo, corpo in [
        ('PERMISSÃO MÍNIMA', 'Só leitura do repositório. Nenhuma credencial de cloud.'),
        ('SEGREDOS DO STAGING', 'Gerados com openssl a cada execução e mascarados no log.'),
        ('SEMANAL', 'Roda às segundas mesmo sem commit, para pegar CVE nova.'),
        ('VALIDADO', 'Actionlint 1.7.12 sem erros, em 23/09/2026.'),
    ]:
        texto(s, 7.6, y, 3.0, 0.3, rotulo, size=12, bold=True, color=LARANJA)
        texto(s, 7.6, y + 0.3, 3.0, 0.7, corpo, size=12.5)
        y += 1.0
    rodape(s, n, total, False)
    return s, ('LUIZ, passa para o MARCELO. Mostrar o arquivo real. Se o workflow já tiver rodado no GitHub, '
               'trocar este slide ou o próximo por captura da aba Actions; senão, dizer que a execução é local.')


@slide
def gates(n, total):
    s = slide_base(BRANCO, 'onda-branco.png')
    simbolo(s, False)
    cabecalho(s, 'SEGURANÇA', 'O que bloqueia e o que só alerta',
              'O critério é a severidade. Ferramenta quebrada não conta como aprovação.')
    tabela(s, 0.9, 2.3, [1.7, 2.7, 3.6, 2.4], [
        ['Controle', 'Ferramenta · job', 'Bloqueia', 'Só alerta'],
        ['Secrets', 'Gitleaks · security', 'Qualquer achado não revisado', 'Nada'],
        ['SAST', 'Semgrep · security', 'Regras ERROR e erro de análise', 'Regras WARNING'],
        ['SCA e SBOM', 'npm audit, CycloneDX · security', 'High e critical, inclusive dev', 'Low e moderate'],
        ['Imagens', 'Trivy · staging', 'High e critical, mesmo sem correção', 'Demais severidades'],
        ['DAST', 'ZAP Baseline · staging', 'Risco alto ou relatório ausente', 'Médio, baixo e info'],
    ], size=12.5, altura=0.58)
    texto(s, 0.9, 6.0, 8.8, 0.6, 'Qualidade também é gate: testes, build, lint do código novo e smoke. O lint legado só gera relatório.',
          size=12.5, color=CINZA)
    rodape(s, n, total, False)
    return s, ('MARCELO. Uma frase por controle: Gitleaks procura segredo, Semgrep padrão de código, npm audit e '
               'Trivy componentes, SBOM inventaria, ZAP olha a aplicação rodando. ZAP Baseline é passivo e sem login.')


@slide
def evidencia_scanners(n, total):
    s = slide_base(BRANCO, 'onda-branco.png')
    simbolo(s, False)
    cabecalho(s, 'EVIDÊNCIA · SCANNERS', 'Execução de 26/09/2026',
              'Mesmas imagens e versões do workflow, rodadas localmente no commit b8af419.')
    indicadores(s, 2.2, [('0', 'segredos em 79 commits'), ('0', 'achados em 186 arquivos'),
                         ('0', 'high e critical no npm audit'), ('134', 'testes passando')])
    codigo(s, 0.9, 3.45, 6.3, 3.15, [
        '$ gitleaks git . --redact',
        'INF 79 commits scanned.',
        'INF no leaks found',
        '$ semgrep scan --config .semgrep.yml',
        'Ran 5 rules on 186 files: 0 findings.',
        '$ npm audit --audit-level=high',
        '3 moderate severity vulnerabilities   # exit 0',
        '$ npm run test:ci',
        'Tests: 127 passed (backend) · 3 web · 1 mobile · 3 gates',
    ], titulo='saída real, trechos', size=10.5)
    y = 3.4
    for rotulo, corpo in [
        ('O QUE MOSTRA', 'Os gates de secrets, SAST e SCA passam hoje, sem exceção nova.'),
        ('LIMITE', 'Semgrep usa só 5 regras locais. Não é auditoria completa.'),
        ('ATENÇÃO', 'Os 3 moderate são do Capacitor. Ficam no relatório.'),
    ]:
        texto(s, 7.45, y, 2.75, 0.3, rotulo, size=12, bold=True, color=LARANJA)
        texto(s, 7.45, y + 0.3, 2.75, 0.7, corpo, size=12)
        y += 1.03
    rodape(s, n, total, False)
    return s, ('MARCELO. Evidência de hoje, não de aula passada. Cobertura de linhas do backend: 32,15% '
               '(era 23,51% em 23/09). O Gitleaks tem 3 exceções revisadas por fingerprint.')


@slide
def evidencia_bloqueios(n, total):
    s = slide_base(BRANCO, 'onda-branco.png')
    simbolo(s, False)
    cabecalho(s, 'EVIDÊNCIA · ANTES E DEPOIS', 'O que a esteira barrou',
              'Na primeira execução local, em 23/09/2026, os gates falharam de verdade.')
    indicadores(s, 2.2, [('18 → 0', 'high e critical no npm audit'), ('0', 'high e critical no Trivy'),
                         ('0', 'alertas altos no ZAP'), ('1.316', 'componentes no SBOM')])
    texto(s, 0.9, 3.55, 9.6, 3.0, marcadores([
        'npm audit achou 17 high e 1 critical. Depois das atualizações, sobraram 3 moderate.',
        'Trivy bloqueou as imagens. A API foi para Alpine atualizado, sem npm e Yarn na execução.',
        'ZAP: 2 alertas médios, 5 baixos e 2 informativos. CSP inline e SRI viraram backlog.',
        'Gitleaks achou 3 falsos positivos. A exceção é por fingerprint, sem excluir pasta.',
    ]), size=15, space_after=10)
    rodape(s, n, total, False)
    return s, ('MARCELO, passa para o CÁSSIO. Mostrar que o gate não é enfeite: bloqueou e forçou correção. '
               'Credencial real exposta exigiria revogar e trocar, não só apagar a linha.')


@slide
def aplicacao(n, total):
    s = slide_base(AZUL, 'fundo-azul-ondas.png')
    simbolo(s, True)
    cabecalho(s, 'EVIDÊNCIA · APLICAÇÃO', 'Configuração segura e recuperação',
              'A inicialização recusa produção insegura. O smoke confere depois do deploy.', claro=True)
    itens = [
        'Simulador de login só em development e com flag explícita.',
        'Em produção: JWT com 32 caracteres ou mais e CORS explícito.',
        'Helmet na API, headers no Nginx, containers sem root.',
        'Liveness vê o processo; readiness consulta o banco e dá 503.',
    ]
    y = 2.35
    for i, item in enumerate(itens, 1):
        circulo_numero(s, 0.9, y, i)
        texto(s, 1.6, y - 0.05, 4.9, 0.62, item, size=14, color=BRANCO, anchor=MSO_ANCHOR.MIDDLE)
        y += 0.8
    codigo(s, 6.9, 2.35, 5.5, 3.2, [
        '$ npm run demo:smoke',
        'Smoke: web, liveness, readiness,',
        'autenticação, simulador, CORS e headers OK.',
        '',
        '# exercício: postgres da demo parado',
        'GET /api/health/ready   503  (14 ms)',
        'GET /api/health/live    200',
        '# postgres iniciado de novo',
        'GET /api/health/ready   200',
    ], titulo='smoke e exercício de recuperação · 23/09/2026', size=11.5)
    texto(s, 6.9, 5.7, 5.5, 0.6, 'Exercício controlado no ambiente local-demo. Não é incidente real nem MTTR de produção.',
          size=11.5, color=AZUL_TEXTO_CLARO)
    rodape(s, n, total, True)
    return s, ('CÁSSIO. Se a demo estiver de pé, abrir localhost:8080/api/health/ready e rodar npm run demo:smoke ao vivo. '
               'Se falhar, usar este slide como evidência.')


@slide
def metricas(n, total):
    s = slide_base(BRANCO, 'onda-branco.png')
    simbolo(s, False)
    cabecalho(s, 'MÉTRICAS', 'Como vamos medir',
              'Sem histórico confiável, o ponto de partida é "não medido", e não zero.')
    tabela(s, 0.9, 2.3, [2.4, 4.4, 1.7, 2.1], [
        ['Métrica', 'Como medir', 'Hoje', 'Meta (4 semanas)'],
        ['Frequência de deploy', 'Releases distintos por semana, em homologação', 'não medido', '2 por semana'],
        ['Lead time', 'Mediana do primeiro commit ao deploy', 'não medido', 'até 1 dia'],
        ['MTTD', 'Média do início da falha até a detecção', 'não medido', 'até 15 min'],
        ['MTTR', 'Média da detecção até a restauração', 'não medido', 'até 1 hora'],
        ['Taxa de falha', 'Releases com incidente / total de releases', 'não medido', 'até 15%'],
    ], size=12.5, altura=0.56, destaque_col=3)
    texto(s, 0.9, 5.85, 8.8, 0.8, marcadores([
        'Registro em docs/DevOps/metricas.csv. O staging grava SHA e horário em deployment.json.',
        'Com poucos deploys, uma falha muda muito o percentual. Olhar também o número absoluto.',
    ]), size=12.5, space_after=6)
    rodape(s, n, total, False)
    return s, ('CÁSSIO. Dizer claramente que as metas não são resultados medidos. Reexecução e PR não contam '
               'como deploy de produção. Não há monitor externo contínuo, então MTTD ainda depende de alguém olhar.')


@slide
def limites(n, total):
    s = slide_base(AZUL, 'fundo-azul-ondas-finas.png')
    simbolo(s, True)
    cabecalho(s, 'FECHAMENTO', 'O que está pronto e o que falta',
              'É uma esteira do tamanho do projeto, sem virar outro projeto para manter.', claro=True)
    colunas = [
        ('PRONTO NO REPOSITÓRIO', [
            'Workflow com quatro jobs e gates versionados.',
            'Demo em containers, smoke e testes HTTP com banco real.',
            'Health checks e configuração que recusa produção fraca.',
            'Dependabot propondo atualizações pelos mesmos gates.',
        ]),
        ('PRÓXIMOS PASSOS', [
            'Rodar no GitHub e exigir o check gate na main.',
            'DAST autenticado e teste de isolamento entre clínicas.',
            'Monitor externo com alerta, para medir MTTD.',
            'Deploy permanente de homologação.',
        ]),
    ]
    for i, (titulo, itens) in enumerate(colunas):
        x = 0.9 + i * 5.7
        retangulo(s, x, 2.35, 0.06, 4.1, fill=LARANJA)
        texto(s, x + 0.3, 2.35, 5.0, 0.4, titulo, size=16, bold=True, color=BRANCO)
        texto(s, x + 0.3, 2.95, 5.0, 3.5, marcadores(itens), size=15, color=BRANCO, space_after=10)
    rodape(s, n, total, True)
    return s, ('CÁSSIO. Fechar com o ganho prático: descobrir problema antes do merge, repetir o ambiente e '
               'saber por que uma versão avança ou não. Abrir para perguntas.')


@slide
def encerramento(n, total):
    s = slide_base(AZUL, 'encerramento.png')
    texto(s, 0.9, 6.55, 11.5, 0.6, [
        'Obrigado. Grupo 1 · Eduardo Souza Brochado · Luiz Eduardo Gallas · Marcelo Caurrinhos Jr. · Cássio Fiuza',
        'github.com/pos-es-2026-unisinos-grupo-1/smiletech'],
        size=12, color=AZUL_TEXTO_CLARO, align=PP_ALIGN.CENTER)
    return s, 'ENCERRAMENTO. Perguntas prováveis estão no roteiro.'


def pdf(arquivo):
    soffice = shutil.which('soffice') or shutil.which('libreoffice')
    if not soffice:
        print('LibreOffice não encontrado; PDF de prévia não gerado.')
        return
    subprocess.run([soffice, '--headless', '--convert-to', 'pdf', '--outdir', str(arquivo.parent), str(arquivo)],
                   check=True, capture_output=True)


def conferir_texto():
    conteudo = Path(__file__).read_text(encoding='utf-8')
    for c in (chr(0x2014), chr(0x2013)):
        assert c not in conteudo, f'{c!r} encontrado no script'


if __name__ == '__main__':
    conferir_texto()
    aplicar_tema()
    total = len(SLIDES)
    for numero, fn in enumerate(SLIDES, 1):
        sl, nota = fn(numero, total)
        sl.notes_slide.notes_text_frame.text = nota
    prs.core_properties.title = 'SmileTech DevSecOps · Grupo 1'
    prs.save(DESTINO)
    print(f'gerado: {DESTINO.name} ({total} slides)')
    pdf(DESTINO)
