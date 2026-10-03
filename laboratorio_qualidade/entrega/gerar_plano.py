"""Gera Plano_de_Teste_SmileTech.docx a partir de plano-de-teste.md.

Requer python-docx. Executar: python laboratorio_qualidade/entrega/gerar_plano.py
"""
import re
from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

HERE = Path(__file__).resolve().parent
SRC = HERE / 'plano-de-teste.md'
OUT = HERE / 'Plano_de_Teste_SmileTech.docx'

AZUL = RGBColor(0x1F, 0x4E, 0x79)
FUNDO_CABECALHO = 'D9E2F3'
FUNDO_CODIGO = 'F2F2F2'
LARGURA_UTIL = Cm(16)


def configurar(doc):
    sec = doc.sections[0]
    sec.page_height, sec.page_width = Cm(29.7), Cm(21)
    sec.left_margin = sec.right_margin = Cm(2.5)
    sec.top_margin = sec.bottom_margin = Cm(2.2)
    normal = doc.styles['Normal']
    normal.font.name = 'Calibri'
    normal.font.size = Pt(11)
    normal.element.rPr.rFonts.set(qn('w:eastAsia'), 'Calibri')
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.15
    for nome, tamanho in (('Heading 1', 16), ('Heading 2', 13), ('Heading 3', 12)):
        estilo = doc.styles[nome]
        estilo.font.name = 'Calibri'
        estilo.font.size = Pt(tamanho)
        estilo.font.bold = True
        estilo.font.color.rgb = AZUL
        estilo.paragraph_format.space_before = Pt(14 if nome == 'Heading 1' else 10)
        estilo.paragraph_format.space_after = Pt(6)
        estilo.paragraph_format.keep_with_next = True


def sombrear(celula, cor):
    tcPr = celula._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), cor)
    tcPr.append(shd)


def nao_quebrar_linha(linha):
    trPr = linha._tr.get_or_add_trPr()
    trPr.append(OxmlElement('w:cantSplit'))


def repetir_cabecalho(linha):
    trPr = linha._tr.get_or_add_trPr()
    el = OxmlElement('w:tblHeader')
    el.set(qn('w:val'), 'true')
    trPr.append(el)


def campo_pagina(paragrafo):
    run = paragrafo.add_run()
    for tipo, texto in (('begin', None), (None, 'PAGE'), ('end', None)):
        if tipo:
            el = OxmlElement('w:fldChar')
            el.set(qn('w:fldCharType'), tipo)
        else:
            el = OxmlElement('w:instrText')
            el.set(qn('xml:space'), 'preserve')
            el.text = texto
        run._r.append(el)


def texto_rico(paragrafo, texto, tamanho=None, negrito=False):
    partes = re.split(r'(\*\*[^*]+\*\*)', texto)
    for parte in partes:
        if not parte:
            continue
        forte = parte.startswith('**') and parte.endswith('**')
        run = paragrafo.add_run(parte[2:-2] if forte else parte)
        run.bold = negrito or forte
        if tamanho:
            run.font.size = Pt(tamanho)


def celulas(linha):
    return [c.strip() for c in linha.strip().strip('|').split('|')]


def larguras_proporcionais(linhas, n):
    caracteres_por_linha = 95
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


def tabela(doc, linhas):
    cabecalho = celulas(linhas[0])
    corpo = [celulas(l) for l in linhas[2:]]
    n = len(cabecalho)
    caso = n == 2 and cabecalho[0] in ('Campo', 'Item', 'Termo', 'Nível', 'Métrica', 'Ferramenta')
    t = doc.add_table(rows=1 + len(corpo), cols=n)
    t.style = 'Table Grid'
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    tamanho = 9.5 if n >= 5 else 10
    if caso:
        larguras = [Cm(4.2), LARGURA_UTIL - Cm(4.2)]
    elif n == 7 and cabecalho[0].startswith('Condição'):
        larguras = [Cm(4.6)] + [Cm(1.9)] * 6
    else:
        larguras = larguras_proporcionais([cabecalho] + corpo, n)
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
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.0
            texto_rico(p, valor, tamanho, negrito=(i == 0 or (caso and j == 0)))
            if i == 0:
                sombrear(cel, FUNDO_CABECALHO)
            if caso and len(corpo) > 3:
                p.paragraph_format.keep_with_next = True
    repetir_cabecalho(t.rows[0])
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def codigo(doc, linhas):
    t = doc.add_table(rows=1, cols=1)
    t.style = 'Table Grid'
    nao_quebrar_linha(t.rows[0])
    cel = t.rows[0].cells[0]
    cel.width = LARGURA_UTIL
    sombrear(cel, FUNDO_CODIGO)
    p = cel.paragraphs[0]
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.0
    for k, linha in enumerate(linhas):
        run = p.add_run(linha)
        run.font.name = 'Consolas'
        run.font.size = Pt(8.5)
        if k < len(linhas) - 1:
            run.add_break()
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def capa(doc, linhas):
    estilos = [(13, True), (12, False), (12, False), (20, True), (13, False)]
    for _ in range(3):
        doc.add_paragraph()
    for i, linha in enumerate(linhas[:5]):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        tamanho, negrito = estilos[i]
        run = p.add_run(linha)
        run.font.size = Pt(tamanho)
        run.bold = negrito
        if i == 3:
            run.font.color.rgb = AZUL
            p.paragraph_format.space_before = Pt(90)
    resto = linhas[5:]
    local = resto[-2:]
    integrantes = resto[:-2]
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(90)
    for k, nome in enumerate(integrantes):
        run = p.add_run(nome)
        run.bold = k == 0
        if k < len(integrantes) - 1:
            run.add_break()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(110)
    for k, linha in enumerate(local):
        run = p.add_run(linha)
        if k == 0:
            run.add_break()
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


def sumario(doc, titulos):
    doc.add_heading('Sumário', level=1)
    for nivel, titulo in titulos:
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(2)
        p.paragraph_format.left_indent = Cm(0.8 * (nivel - 1))
        run = p.add_run(titulo)
        run.bold = nivel == 1
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


def main():
    texto = SRC.read_text(encoding='utf-8')
    m = re.match(r'<!-- capa\n(.*?)\n-->\n', texto, re.S)
    linhas_capa = [l.strip() for l in m.group(1).splitlines() if l.strip()]
    corpo = texto[m.end():].splitlines()
    titulos = [(len(l.split(' ')[0]), l.split(' ', 1)[1]) for l in corpo
               if re.match(r'#{1,2} ', l)]

    doc = Document()
    configurar(doc)
    rodape = doc.sections[0].footer.paragraphs[0]
    rodape.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = rodape.add_run('Plano de Teste SmileTech · Grupo 1 · ')
    run.font.size = Pt(9)
    campo_pagina(rodape)
    doc.sections[0].different_first_page_header_footer = True

    capa(doc, linhas_capa)
    sumario(doc, titulos)

    i = 0
    primeiro_h1 = True
    while i < len(corpo):
        linha = corpo[i]
        if not linha.strip():
            i += 1
            continue
        if linha.startswith('```'):
            j = i + 1
            while not corpo[j].startswith('```'):
                j += 1
            codigo(doc, corpo[i + 1:j])
            i = j + 1
            continue
        if linha.startswith('|'):
            j = i
            while j < len(corpo) and corpo[j].startswith('|'):
                j += 1
            tabela(doc, corpo[i:j])
            i = j
            continue
        if linha.startswith('# '):
            if not primeiro_h1:
                doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)
            primeiro_h1 = False
            doc.add_heading(linha[2:], level=1)
        elif linha.startswith('## '):
            doc.add_heading(linha[3:], level=2)
        elif linha.startswith('### '):
            doc.add_heading(linha[4:], level=3)
        elif linha.startswith('- '):
            p = doc.add_paragraph(style='List Bullet')
            p.paragraph_format.space_after = Pt(3)
            texto_rico(p, linha[2:])
        else:
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            texto_rico(p, linha)
            if linha.startswith('**') or linha.endswith(':'):
                p.paragraph_format.keep_with_next = True
        i += 1

    props = doc.core_properties
    props.title = 'Plano de Teste do SmileTech'
    props.author = 'Grupo 1'
    props.subject = 'Laboratório III'
    doc.save(OUT)
    print(OUT)


if __name__ == '__main__':
    main()
