"""Gera Plano_de_Teste_SmileTech.docx a partir de plano-de-teste.md.

Formatação conforme o Manual ABNT da Biblioteca Unisinos (2024-2): Arial 12, texto
preto, margens 3/2 cm, espaçamento 1,5, numeração progressiva sem ponto, quadros com
título acima e fonte abaixo, paginação no canto superior direito a partir da introdução.

Requer python-docx. Com o LibreOffice (soffice) instalado, faz uma segunda passagem
para preencher as páginas do sumário.
Executar: python laboratorio_qualidade/entrega/gerar_plano.py
"""
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_TAB_ALIGNMENT, WD_TAB_LEADER
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt

HERE = Path(__file__).resolve().parent
SRC = HERE / 'plano-de-teste.md'
OUT = HERE / 'Plano_de_Teste_SmileTech.docx'

FONTE = 'Arial'
LARGURA_UTIL = Cm(16)
FONTE_PADRAO = 'Fonte: Elaborado pelos autores.'


def configurar(doc):
    sec = doc.sections[0]
    sec.page_height, sec.page_width = Cm(29.7), Cm(21)
    sec.top_margin, sec.left_margin = Cm(3), Cm(3)
    sec.bottom_margin, sec.right_margin = Cm(2), Cm(2)
    sec.header_distance = Cm(2)
    for nome in ('Normal', 'Heading 1', 'Heading 2', 'Heading 3', 'List Bullet'):
        estilo = doc.styles[nome]
        estilo.font.name = FONTE
        estilo.font.size = Pt(12)
        estilo.font.color.rgb = None
        rpr = estilo.element.get_or_add_rPr()
        fontes = rpr.find(qn('w:rFonts'))
        if fontes is None:
            fontes = OxmlElement('w:rFonts')
            rpr.append(fontes)
        for atributo in ('w:ascii', 'w:hAnsi', 'w:eastAsia', 'w:cs'):
            fontes.set(qn(atributo), FONTE)
        for tema in ('w:asciiTheme', 'w:hAnsiTheme', 'w:eastAsiaTheme', 'w:cstheme'):
            fontes.attrib.pop(qn(tema), None)
        cor = rpr.find(qn('w:color'))
        if cor is not None:
            rpr.remove(cor)
        formato = estilo.paragraph_format
        formato.space_before = Pt(0)
        formato.space_after = Pt(0)
        formato.line_spacing = 1.5
    for nome, negrito in (('Heading 1', True), ('Heading 2', False), ('Heading 3', True)):
        estilo = doc.styles[nome]
        estilo.font.bold = negrito
        estilo.font.italic = False
        estilo.paragraph_format.space_before = Pt(18)
        estilo.paragraph_format.space_after = Pt(18)
        estilo.paragraph_format.keep_with_next = True
        estilo.paragraph_format.first_line_indent = Cm(0)


def borda_celula(celula, lados):
    tcPr = celula._tc.get_or_add_tcPr()
    bordas = OxmlElement('w:tcBorders')
    for lado in ('top', 'left', 'bottom', 'right'):
        el = OxmlElement(f'w:{lado}')
        el.set(qn('w:val'), 'single' if lado in lados else 'nil')
        el.set(qn('w:sz'), '4')
        el.set(qn('w:color'), '000000')
        bordas.append(el)
    tcPr.append(bordas)


def nao_quebrar_linha(linha):
    linha._tr.get_or_add_trPr().append(OxmlElement('w:cantSplit'))


def repetir_cabecalho(linha):
    el = OxmlElement('w:tblHeader')
    el.set(qn('w:val'), 'true')
    linha._tr.get_or_add_trPr().append(el)


def campo_pagina(paragrafo):
    run = paragrafo.add_run()
    run.font.size = Pt(11)
    for tipo, texto in (('begin', None), (None, 'PAGE'), ('end', None)):
        if tipo:
            el = OxmlElement('w:fldChar')
            el.set(qn('w:fldCharType'), tipo)
        else:
            el = OxmlElement('w:instrText')
            el.set(qn('xml:space'), 'preserve')
            el.text = texto
        run._r.append(el)


def iniciar_numeracao(secao, inicio):
    pg = OxmlElement('w:pgNumType')
    pg.set(qn('w:start'), str(inicio))
    secao._sectPr.append(pg)


def texto_rico(paragrafo, texto, tamanho=None, negrito=False):
    for parte in re.split(r'(\*\*[^*]+\*\*)', texto):
        if not parte:
            continue
        forte = parte.startswith('**') and parte.endswith('**')
        run = paragrafo.add_run(parte[2:-2] if forte else parte)
        run.bold = negrito or forte
        if tamanho:
            run.font.size = Pt(tamanho)


def paragrafo_simples(doc, texto='', alinhamento=WD_ALIGN_PARAGRAPH.CENTER, negrito=False, espaco=1.5):
    p = doc.add_paragraph()
    p.alignment = alinhamento
    p.paragraph_format.line_spacing = espaco
    if texto:
        run = p.add_run(texto)
        run.bold = negrito
    return p


def linhas_em_branco(doc, n):
    for _ in range(n):
        paragrafo_simples(doc)


def quebra_pagina(doc):
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


def celulas(linha):
    return [c.strip() for c in linha.strip().strip('|').split('|')]


def larguras_proporcionais(linhas, n):
    caracteres_por_linha = 92
    minimos, pesos = [], []
    for j in range(n):
        textos = [l[j].replace('**', '') for l in linhas if j < len(l)]
        maior_palavra = max(len(p) for t in textos for p in t.split() or [''])
        minimos.append(maior_palavra + 4)
        pesos.append(sum(len(t) for t in textos) / len(textos))
    livre = max(caracteres_por_linha - sum(minimos), 0)
    total = sum(pesos)
    colunas = [m + livre * p / total for m, p in zip(minimos, pesos)]
    soma = sum(colunas)
    return [int(LARGURA_UTIL * c / soma) for c in colunas]


class Gerador:
    def __init__(self, paginas=None):
        self.paginas = paginas or {}
        self.quadro = 0

    def legenda(self, doc, titulo):
        self.quadro += 1
        p = doc.add_paragraph()
        p.paragraph_format.line_spacing = 1.0
        p.paragraph_format.space_before = Pt(6)
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.keep_with_next = True
        p.add_run(f'Quadro {self.quadro} – {titulo}')

    def fonte(self, doc, texto):
        p = doc.add_paragraph()
        p.paragraph_format.line_spacing = 1.0
        p.paragraph_format.space_before = Pt(3)
        p.paragraph_format.space_after = Pt(12)
        run = p.add_run(texto)
        run.font.size = Pt(11)

    def tabela(self, doc, linhas):
        cabecalho = celulas(linhas[0])
        corpo = [celulas(l) for l in linhas[2:]]
        n = len(cabecalho)
        caso = cabecalho[0] == 'Campo'
        t = doc.add_table(rows=1 + len(corpo), cols=n)
        t.style = 'Table Grid'
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        if caso or (n == 2 and cabecalho[0] in ('Item', 'Termo', 'Nível', 'Métrica', 'Ferramenta')):
            larguras = [Cm(4.2), LARGURA_UTIL - Cm(4.2)]
        elif cabecalho[0].startswith('Condição'):
            larguras = [Cm(3.4)] + [Cm(2.1)] * 6
        else:
            larguras = larguras_proporcionais([cabecalho] + corpo, n)
        tamanho = 9 if cabecalho[0].startswith('Condição') else 10
        t.autofit = False
        for j, coluna in enumerate(t.columns):
            coluna.width = larguras[j]
        for i, linha in enumerate([cabecalho] + corpo):
            row = t.rows[i]
            nao_quebrar_linha(row)
            for j, valor in enumerate(linha[:n]):
                cel = row.cells[j]
                cel.width = larguras[j]
                p = cel.paragraphs[0]
                p.paragraph_format.line_spacing = 1.0
                p.paragraph_format.first_line_indent = Cm(0)
                texto_rico(p, valor, tamanho, negrito=(i == 0 or (caso and j == 0)))
                if caso and len(corpo) > 3:
                    p.paragraph_format.keep_with_next = True
        repetir_cabecalho(t.rows[0])

    def codigo(self, doc, linhas):
        t = doc.add_table(rows=1, cols=1)
        t.alignment = WD_TABLE_ALIGNMENT.CENTER
        nao_quebrar_linha(t.rows[0])
        cel = t.rows[0].cells[0]
        cel.width = LARGURA_UTIL
        borda_celula(cel, ('top', 'left', 'bottom', 'right'))
        p = cel.paragraphs[0]
        p.paragraph_format.line_spacing = 1.0
        p.paragraph_format.first_line_indent = Cm(0)
        for k, linha in enumerate(linhas):
            run = p.add_run(linha)
            run.font.name = 'Courier New'
            run.font.size = Pt(9)
            if k < len(linhas) - 1:
                run.add_break()

    def capa(self, doc, c):
        paragrafo_simples(doc, c['instituicao'], negrito=True)
        paragrafo_simples(doc, c['curso'], negrito=True)
        linhas_em_branco(doc, 3)
        for autor in c['autores']:
            paragrafo_simples(doc, autor.upper())
        linhas_em_branco(doc, 7)
        self.titulo_trabalho(doc, c)
        linhas_em_branco(doc, 9)
        paragrafo_simples(doc, c['local'])
        paragrafo_simples(doc, c['ano'])

    def titulo_trabalho(self, doc, c):
        p = paragrafo_simples(doc)
        run = p.add_run(c['titulo'].upper() + ':')
        run.bold = True
        p.add_run(' ' + c['subtitulo'])

    def folha_de_rosto(self, doc, c):
        for autor in c['autores']:
            paragrafo_simples(doc, autor.upper())
        linhas_em_branco(doc, 6)
        self.titulo_trabalho(doc, c)
        linhas_em_branco(doc, 3)
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p.paragraph_format.left_indent = Cm(8)
        p.paragraph_format.line_spacing = 1.0
        p.add_run(c['natureza'])
        linhas_em_branco(doc, 12)
        paragrafo_simples(doc, c['local'])
        paragrafo_simples(doc, c['ano'])

    def sumario(self, doc, titulos):
        p = paragrafo_simples(doc, 'SUMÁRIO', negrito=True)
        p.paragraph_format.space_after = Pt(18)
        for nivel, titulo in titulos:
            p = doc.add_paragraph()
            p.paragraph_format.line_spacing = 1.5
            p.paragraph_format.tab_stops.add_tab_stop(LARGURA_UTIL, WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS)
            run = p.add_run(titulo)
            run.bold = nivel in (1, 3)
            p.add_run('\t' + str(self.paginas.get(titulo, '00')))

    def gerar(self, capa, corpo, titulos):
        doc = Document()
        configurar(doc)

        self.capa(doc, capa)
        rosto = doc.add_section(WD_SECTION.NEW_PAGE)
        iniciar_numeracao(rosto, 1)
        self.folha_de_rosto(doc, capa)
        quebra_pagina(doc)
        self.sumario(doc, titulos)

        texto = doc.add_section(WD_SECTION.NEW_PAGE)
        for herdado in texto._sectPr.findall(qn('w:pgNumType')):
            texto._sectPr.remove(herdado)
        for secao in (rosto, texto):
            secao.header.is_linked_to_previous = False
        cabecalho = texto.header.paragraphs[0]
        cabecalho.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        campo_pagina(cabecalho)

        legenda_pendente = None
        primeiro_h1 = True
        alinea = 0
        i = 0
        while i < len(corpo):
            linha = corpo[i]
            if not linha.strip():
                i += 1
                continue
            if linha.startswith('Quadro: '):
                legenda_pendente = linha[len('Quadro: '):]
                i += 1
                continue
            if linha.startswith('```') or linha.startswith('|'):
                if linha.startswith('```'):
                    j = i + 1
                    while not corpo[j].startswith('```'):
                        j += 1
                    bloco, fim = corpo[i + 1:j], j + 1
                else:
                    j = i
                    while j < len(corpo) and corpo[j].startswith('|'):
                        j += 1
                    bloco, fim = corpo[i:j], j
                titulo = legenda_pendente
                if titulo is None and bloco[0].startswith('| Campo |'):
                    titulo = 'Caso de teste ' + celulas(bloco[2])[1]
                if titulo:
                    self.legenda(doc, titulo)
                legenda_pendente = None
                if linha.startswith('```'):
                    self.codigo(doc, bloco)
                else:
                    self.tabela(doc, bloco)
                if fim < len(corpo) and corpo[fim].startswith('Fonte: '):
                    self.fonte(doc, corpo[fim])
                    fim += 1
                else:
                    self.fonte(doc, FONTE_PADRAO)
                i = fim
                continue
            cabecalho_md = re.match(r'(#{1,3}) (.*)', linha)
            if cabecalho_md:
                nivel = len(cabecalho_md.group(1))
                if nivel == 1:
                    if not primeiro_h1:
                        quebra_pagina(doc)
                    primeiro_h1 = False
                doc.add_heading(titulo_abnt(nivel, cabecalho_md.group(2)), level=nivel)
            elif linha.startswith('- '):
                anterior = corpo[i - 1] if i else ''
                alinea = alinea + 1 if anterior.startswith('- ') else 0
                p = doc.add_paragraph()
                p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
                p.paragraph_format.left_indent = Cm(1.85)
                p.paragraph_format.first_line_indent = Cm(-0.6)
                texto_rico(p, f'{chr(ord("a") + alinea)}) ' + linha[2:])
            else:
                p = doc.add_paragraph()
                p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
                p.paragraph_format.first_line_indent = Cm(1.25)
                texto_rico(p, linha)
                if linha.startswith('**') or linha.endswith(':'):
                    p.paragraph_format.keep_with_next = True
            i += 1

        props = doc.core_properties
        props.title = capa['titulo']
        props.author = '; '.join(capa['autores'])
        props.subject = 'Laboratório III'
        return doc


def titulo_abnt(nivel, titulo):
    numero, texto = titulo.split(' ', 1)
    numero = numero.rstrip('.')
    if nivel <= 2:
        texto = texto.upper()
    return f'{numero} {texto}'


def ler_capa(texto):
    m = re.match(r'<!-- capa\n(.*?)\n-->\n', texto, re.S)
    capa = {}
    for linha in m.group(1).splitlines():
        chave, valor = linha.split(':', 1)
        capa[chave.strip()] = valor.strip()
    capa['autores'] = [a.strip() for a in capa['autores'].split(';')]
    return capa, texto[m.end():].splitlines()


def paginas_do_sumario(docx, titulos):
    soffice = shutil.which('soffice')
    if not soffice:
        return None
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run([soffice, '--headless', '--convert-to', 'pdf', '--outdir', tmp, str(docx)],
                       check=True, capture_output=True)
        pdf = Path(tmp) / (docx.stem + '.pdf')
        total = int(re.search(r'Pages:\s+(\d+)', subprocess.run(
            ['pdfinfo', str(pdf)], capture_output=True, text=True).stdout).group(1))
        textos = [subprocess.run(['pdftotext', '-f', str(n), '-l', str(n), '-layout', str(pdf), '-'],
                                 capture_output=True, text=True).stdout for n in range(1, total + 1)]
    normalizar = lambda s: re.sub(r'\s+', ' ', s)
    inicio = next(n for n, t in enumerate(textos) if '1 INTRODUÇÃO' in t and 'SUMÁRIO' not in t)
    paginas = {}
    pagina = inicio
    for _, titulo in titulos:
        while pagina < total and normalizar(titulo) not in normalizar(textos[pagina]):
            pagina += 1
        if pagina == total:
            return None
        paginas[titulo] = pagina
    return paginas


def main():
    capa, corpo = ler_capa(SRC.read_text(encoding='utf-8'))
    titulos = []
    for linha in corpo:
        m = re.match(r'(#{1,3}) (.*)', linha)
        if m:
            titulos.append((len(m.group(1)), titulo_abnt(len(m.group(1)), m.group(2))))

    Gerador().gerar(capa, corpo, titulos).save(OUT)
    paginas = paginas_do_sumario(OUT, titulos)
    if paginas:
        Gerador(paginas).gerar(capa, corpo, titulos).save(OUT)
    else:
        print('Aviso: sumário sem páginas (LibreOffice ou poppler indisponível).')
    print(OUT)


if __name__ == '__main__':
    main()
