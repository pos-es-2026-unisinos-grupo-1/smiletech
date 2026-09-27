"""Gera a apresentação (pptx/pdf), o relatório e o roteiro (docx) do Grupo 1.

Requer python-pptx e python-docx. O PDF usa o LibreOffice (soffice), se estiver instalado.
Executar nesta pasta: python gerar_entrega.py
O texto dos documentos está em relatorio.md e roteiro-video.md; o dos slides, em SLIDES.
Visual: fundos, símbolo e cores do modelo institucional da Unisinos (azul #253786, laranja #FE4900,
Trebuchet MS). Estrutura dos slides segue o guia de apresentações Syonet (título em caixa alta,
texto com espaçamento 1,15, mínimo de 10 pt, infográficos numerados e números em destaque).
"""
from pathlib import Path
import re
import shutil
import subprocess

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor as DocxRGB
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt as PPt

HERE = Path(__file__).resolve().parent
ASSETS = HERE / 'assets'
OUT = HERE / 'saida'

AZUL = RGBColor(0x25, 0x37, 0x86)
AZUL_ESCURO = RGBColor(0x1B, 0x25, 0x60)
AZUL_CLARO = RGBColor(0xEE, 0xF1, 0xFA)
AZUL_TEXTO_CLARO = RGBColor(0xC9, 0xD1, 0xF2)
LARANJA = RGBColor(0xFE, 0x49, 0x00)
BRANCO = RGBColor(0xFF, 0xFF, 0xFF)
CINZA = RGBColor(0x4A, 0x4F, 0x6A)
FONTE = 'Trebuchet MS'
FONTE_CODIGO = 'Consolas'
RODAPE = 'UNISINOS · Análise de código no JabRef · Grupo 1'
GRUPO = ['Eduardo Souza Brochado', 'Luiz Eduardo Gallas', 'Marcelo Caurrinhos Jr.', 'Cássio Fiuza']
URL_BASE = 'github.com/JabRef/jabref/blob/v5.0/src/main/java/org/jabref/'

prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
BLANK = prs.slide_layouts[6]


def slide_base(fundo, imagem=None):
    s = prs.slides.add_slide(BLANK)
    s.background.fill.solid()
    s.background.fill.fore_color.rgb = fundo
    if imagem:
        s.shapes.add_picture(str(ASSETS / imagem), 0, 0, prs.slide_width, prs.slide_height)
    return s


def texto(s, x, y, w, h, paragrafos, size=14, color=AZUL, bold=False, font=FONTE,
          align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, spacing=1.15, space_after=0):
    """paragrafos: str, ou lista de str / (str, {overrides})."""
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
        p.space_after = PPt(opt.get('space_after', space_after))
        r = p.add_run()
        r.text = txt
        f = r.font
        f.name = opt.get('font', font)
        f.size = PPt(opt.get('size', size))
        f.bold = opt.get('bold', bold)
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
        r.line.width = PPt(1.25)
    r.shadow.inherit = False
    return r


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


def codigo(s, x, y, w, h, linhas, titulo=None, size=11):
    retangulo(s, x, y, w, h, fill=AZUL_ESCURO)
    topo = y + 0.2
    if titulo:
        texto(s, x + 0.25, topo, w - 0.5, 0.3, titulo, size=10, bold=True, color=LARANJA)
        topo += 0.35
    texto(s, x + 0.25, topo, w - 0.5, h - (topo - y) - 0.15, linhas, size=size,
          color=BRANCO, font=FONTE_CODIGO, spacing=1.1)


def blocos_analise(s, x, y, w, itens, passo=1.03):
    for rotulo, corpo in itens:
        assert len(corpo) <= 100, f'texto longo demais para o bloco: {corpo}'
        texto(s, x, y, w, 0.3, rotulo, size=12, bold=True, color=LARANJA)
        texto(s, x, y + 0.3, w, 0.7, corpo, size=12, color=AZUL)
        y += passo


SLIDES = []


def slide(fn):
    SLIDES.append(fn)
    return fn


@slide
def capa(n, total):
    s = slide_base(AZUL, 'capa.jpg')
    simbolo(s, True)
    texto(s, 1.07, 3.05, 8.6, 1.9, ['ANÁLISE DE CÓDIGO', 'NO JABREF 5.0'], size=46, bold=True,
          color=BRANCO, spacing=0.95)
    retangulo(s, 1.17, 5.05, 1.97, 0.06, fill=LARANJA)
    texto(s, 1.05, 5.22, 8.0, 0.4, 'DR-Tools, três pontos críticos e propostas de refatoração',
          size=17, bold=True, color=BRANCO)
    texto(s, 1.05, 5.75, 8.0, 0.7, ['Grupo 1 · ' + ' · '.join(GRUPO[:2]), ' · '.join(GRUPO[2:])],
          size=13, color=BRANCO)
    return s, ('Eduardo abre. Nome do projeto, versão 5.0 e ferramenta usada. '
               'Em seguida mostrar o repositório na tag v5.0.')


@slide
def o_que_e(n, total):
    s = slide_base(BRANCO, 'onda-branco.png')
    simbolo(s, False)
    cabecalho(s, 'CONTEXTO', 'O que é o JabRef',
              'Gerenciador de referências bibliográficas, gratuito e de código aberto.')
    cartoes = [
        ('COLETAR', 'Importa referências de arquivos RIS e EndNote e busca por DOI, ISBN '
                    'ou em bases como arXiv e Crossref.'),
        ('ORGANIZAR', 'Guarda tudo em um arquivo .bib, com grupos, palavras-chave '
                      'e PDFs vinculados.'),
        ('CITAR', 'Gera a chave de citação de cada referência e envia para editores LaTeX '
                  'ou para o LibreOffice.'),
    ]
    for i, (titulo, corpo) in enumerate(cartoes):
        x = 0.9 + i * 3.45
        retangulo(s, x, 2.3, 3.2, 2.3, fill=AZUL_CLARO)
        retangulo(s, x, 2.3, 3.2, 0.06, fill=LARANJA)
        c = retangulo(s, x + 0.3, 2.6, 0.5, 0.5, fill=AZUL, forma=MSO_SHAPE.OVAL)
        tf = c.text_frame
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        tf.paragraphs[0].alignment = PP_ALIGN.CENTER
        r = tf.paragraphs[0].add_run()
        r.text = str(i + 1)
        r.font.name, r.font.size, r.font.bold, r.font.color.rgb = FONTE, PPt(16), True, BRANCO
        texto(s, x + 0.95, 2.62, 2.1, 0.45, titulo, size=17, bold=True, color=AZUL,
              anchor=MSO_ANCHOR.MIDDLE)
        texto(s, x + 0.3, 3.3, 2.65, 1.7, corpo, size=13.5, color=AZUL)
    texto(s, 0.9, 4.9, 9.8, 0.35,
          'Usado por estudantes e pesquisadores que escrevem artigos e teses, principalmente em LaTeX.',
          size=14, color=CINZA)
    retangulo(s, 0.9, 5.4, 0.06, 0.66, fill=LARANJA)
    texto(s, 1.15, 5.4, 8.6, 0.66,
          'Os três alvos da análise estão nessas funções: a chave de citação (alvo 1), '
          'a importação RIS (alvo 2) e as preferências do sistema (alvo 3).',
          size=14, bold=True, color=AZUL, anchor=MSO_ANCHOR.MIDDLE)
    rodape(s, n, total, False)
    return s, ('Eduardo. Explicar em poucas frases o que o JabRef faz: coletar, organizar e citar. '
               'Terminar ligando cada função a um dos três alvos.')


@slide
def projeto(n, total):
    s = slide_base(BRANCO, 'onda-branco.png')
    simbolo(s, False)
    cabecalho(s, 'O PROJETO', 'JabRef 5.0 no GitHub',
              'Por que escolhemos este projeto para a análise.')
    indicadores(s, 2.35, [('4.766', 'estrelas no GitHub'), ('24.929', 'commits na main'),
                          ('344', 'contribuidores com conta'), ('85 mil', 'linhas de código na v5.0')])
    texto(s, 0.9, 3.8, 10.2, 2.8, [
        '•  Repositório: github.com/JabRef/jabref, tag v5.0 (março de 2020), licença MIT.',
        '•  Orientado a objetos: 141 pacotes e 1.085 tipos em src/main/java.',
        '•  Histórico longo e muitos autores: bom cenário para encontrar dívida técnica real.',
        '•  Números do GitHub consultados em 26/09/2026. Métricas de código são da tag v5.0.',
    ], size=16, space_after=10)
    rodape(s, n, total, False)
    return s, ('Eduardo. Por que escolhemos o JabRef: Java, OO, repositório público, estrelas, '
               'commits e contribuidores. Deixar claro que analisamos a tag v5.0.')


@slide
def ferramenta(n, total):
    s = slide_base(AZUL, 'fundo-azul-ondas.png')
    simbolo(s, True)
    cabecalho(s, 'FERRAMENTA', 'Como usamos o DR-Tools',
              'A ferramenta aponta onde olhar. A leitura do código confirma.', claro=True)
    passos = [
        'Rodar cinco relatórios do drtools-metric sobre src/main/java.',
        'Ordenar os CSVs por WMC, CYCLO, fan-in e fan-out.',
        'Comparar com os limiares da ferramenta e descartar falsos alarmes.',
        'Abrir o código na tag v5.0 e discutir em grupo.',
    ]
    y = 2.35
    for i, passo in enumerate(passos, 1):
        c = retangulo(s, 0.9, y, 0.5, 0.5, fill=LARANJA, forma=MSO_SHAPE.OVAL)
        tf = c.text_frame
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        tf.paragraphs[0].alignment = PP_ALIGN.CENTER
        r = tf.paragraphs[0].add_run()
        r.text = str(i)
        r.font.name, r.font.size, r.font.bold, r.font.color.rgb = FONTE, PPt(16), True, BRANCO
        texto(s, 1.6, y + 0.02, 4.9, 0.6, passo, size=14.5, color=BRANCO, anchor=MSO_ANCHOR.MIDDLE)
        y += 0.72
    codigo(s, 6.9, 2.35, 5.5, 2.6, [
        'drtools-metric src/main/java -t  --csv',
        'drtools-metric src/main/java -m  --csv',
        'drtools-metric src/main/java -tc --csv',
        'drtools-metric src/main/java -cd --csv',
        'drtools-metric src/main/java -s  --console',
    ], titulo='TIPOS · MÉTODOS · ACOPLAMENTO · CICLOS · RESUMO', size=12)
    indicadores(s, 5.4, [('1.085', 'tipos analisados'), ('7.339', 'métodos'),
                         ('47', 'mediana de SLOC por tipo'), ('7 s', 'tempo de execução')], claro=True)
    rodape(s, n, total, True)
    return s, ('Luiz. Explicar os cinco relatórios e o critério de escolha. Citar os limiares: '
               'WMC ruim acima de 100, CYCLO ruim acima de 10, fan-in ruim acima de 10.')


def slide_alvo(n, total, tag, titulo, sub, metricas, trecho, legenda, analise, link, nota):
    s = slide_base(BRANCO, 'onda-branco.png')
    simbolo(s, False)
    cabecalho(s, tag, titulo, sub)
    indicadores(s, 2.2, metricas)
    codigo(s, 0.9, 3.45, 5.4, 2.95, trecho, titulo=legenda, size=10.5)
    blocos_analise(s, 6.55, 3.4, 3.2, analise)
    texto(s, 0.9, 6.62, 10.0, 0.25, link, size=10, color=CINZA)
    rodape(s, n, total, False)
    return s, nota


@slide
def alvo1(n, total):
    return slide_alvo(
        n, total, 'ALVO 1 · CLASSE', 'BracketedPattern',
        'org.jabref.logic.bibtexkeypattern · monta as chaves de citação, como [auth][year]',
        [('246', 'WMC · ruim > 100'), ('839', 'SLOC · ruim > 500'),
         ('42', 'métodos · ruim > 14'), ('0,95', 'LCOM3 · faixa regular')],
        [
            'if (val.startsWith("auth") || ...) {',
            '    if ("auth".equals(val)) {',
            '        return firstAuthor(authString);',
            '    } else if ("authForeIni".equals(val)) {',
            '        return firstAuthorForenameInitials(...);',
            '    } else if ("authFirstFull".equals(val)) {',
            '    // ... mais variações de autor',
            '} else if (val.startsWith("ed")) {',
            '    // ... editor, título, ano, página',
        ],
        'getFieldValue · linhas 162 a 359',
        [('PROBLEMA', 'getFieldValue tem CYCLO 57 e cerca de 40 comparações de texto. '
                      'O LCOM3 não mostra isso.'),
         ('IMPACTO', 'Todo marcador novo mexe no mesmo método. Risco de mudar chaves já usadas.'),
         ('PROPOSTA', 'Registro de marcadores (Map) e uma classe por família, com testes.')],
        URL_BASE + 'logic/bibtexkeypattern/BracketedPattern.java#L162-L359',
        'Marcelo. Mostrar a aba do getFieldValue. Explicar por que o LCOM3 de 0,95 não conta a história toda.')


@slide
def alvo2(n, total):
    return slide_alvo(
        n, total, 'ALVO 2 · MÉTODO', 'RisImporter.importDatabase',
        'org.jabref.logic.importer.fileformat · importa arquivos no formato RIS',
        [('104', 'CYCLO · ruim > 10'), ('257', 'linhas · ruim > 30'),
         ('186', 'chamadas · ruim > 5'), ('39', 'ramos de if para 58 tags')],
        [
            'String tag = entry.substring(0, 2);',
            'String value = entry.substring(6).trim();',
            'if ("TY".equals(tag)) {',
            '    if ("BOOK".equals(value)) {',
            '        type = StandardEntryType.Book;',
            '    } else if ("JOUR".equals(value) ...',
            '    // ... mais 6 tipos',
            '} else if ("T1".equals(tag) || ...) {',
            '// ... 39 ramos para 58 tags',
        ],
        'importDatabase · linhas 58 a 314',
        [('PROBLEMA', 'Lê, junta linhas e trata cada tag no mesmo método, com estado local '
                      'compartilhado.'),
         ('IMPACTO', '104 caminhos: testar tudo é pouco viável. Mudar uma tag afeta outra.'),
         ('PROPOSTA', 'Extract Method, Map de tag para tratador e um RisEntryBuilder.')],
        URL_BASE + 'logic/importer/fileformat/RisImporter.java#L58-L314',
        'Marcelo. Dizer que o 1º em CYCLO (RTFChars, 148) é uma tabela de caracteres e foi descartado. '
        'Antes de refatorar, criar testes com arquivos RIS reais.')


@slide
def alvo3(n, total):
    return slide_alvo(
        n, total, 'ALVO 3 · ACOPLAMENTO', 'JabRefPreferences',
        'org.jabref.preferences · guarda as preferências de todo o sistema',
        [('131', 'fan-in · ruim > 10'), ('81', 'fan-out · ruim > 15'),
         ('7', 'ciclos de dependência'), ('17', 'imports de org.jabref.gui')],
        [
            'package org.jabref.preferences;',
            '',
            'import org.jabref.gui.entryeditor.EntryEditorTabList;',
            'import org.jabref.gui.maintable.MainTablePreferences;',
            'import org.jabref.gui.util.ThemeLoader;',
            '// ... 17 imports de org.jabref.gui',
            '',
            'public class JabRefPreferences',
            '        implements PreferencesService {',
        ],
        'imports e declaração · linhas 40 a 112',
        [('PROBLEMA', 'Muito usada e dependente de muita coisa. LCOM3 0,20: não é coesão, '
                      'é a posição na arquitetura.'),
         ('IMPACTO', 'Mudar uma preferência pode afetar 131 tipos. A lógica fica presa à GUI.'),
         ('PROPOSTA', 'Clientes usando PreferencesService, que já existe. Quebrar um ciclo por vez.')],
        URL_BASE + 'preferences/JabRefPreferences.java#L40-L112',
        'Cássio. Comparar com Localization: fan-in 334, mas fan-out 5, classe estável. '
        'O problema aqui é fan-in e fan-out altos juntos, mais os ciclos.')


@slide
def discussao(n, total):
    s = slide_base(BRANCO, 'onda-branco.png')
    simbolo(s, False)
    cabecalho(s, 'DISCUSSÃO', 'O que o grupo discutiu',
              'Heurísticas, papel da ferramenta e ordem de ataque.')
    colunas = [
        ('HEURÍSTICAS', None, AZUL, [
            'Limiares do próprio DR-Tools',
            'Valores fora da curva frente à mediana',
            'Combinar métricas, nunca olhar uma só',
            'SRP e God Class, Long Method, DIP e ciclos',
        ]),
        ('A FERRAMENTA', AZUL, BRANCO, [
            'Triagem de 1.085 tipos em 7 segundos',
            'Números comparáveis entre classes',
            'Não entende contexto: RTFChars e Localization eram falsos alarmes',
        ]),
        ('PRIORIDADE', LARANJA, BRANCO, [
            '1. JabRefPreferences: maior impacto, fazer em etapas',
            '2. RisImporter: isolado, testar e refatorar',
            '3. BracketedPattern: esforço médio',
        ]),
    ]
    for i, (titulo, fill, cor, itens) in enumerate(colunas):
        x = 0.9 + i * 3.45
        retangulo(s, x, 2.3, 3.2, 4.2, fill=fill, line=None if fill else AZUL)
        texto(s, x + 0.3, 2.55, 2.7, 0.4, titulo, size=17, bold=True, color=cor)
        texto(s, x + 0.3, 3.15, 2.7, 3.2,
              [('•  ' if not t[0].isdigit() else '') + t for t in itens],
              size=14, color=cor, space_after=10)
    rodape(s, n, total, False)
    return s, ('Cássio. Heurísticas, onde a ferramenta ajudou e onde não ajudou. '
               'Explicar a prioridade: impacto primeiro, mas o RisImporter é o ganho mais rápido.')


@slide
def limites(n, total):
    s = slide_base(AZUL, 'fundo-azul-ondas-finas.png')
    simbolo(s, True)
    cabecalho(s, 'LIMITES', 'Limites e o que o JabRef fez depois',
              'Conferimos a main atual para ver se o diagnóstico fazia sentido.', claro=True)
    colunas = [
        ('NA NOSSA ANÁLISE', [
            'Análise estática de uma versão de 2020.',
            'Refatorações são propostas, não foram aplicadas.',
            'A coluna NBD veio com 6 até em métodos de 3 linhas. Não usamos.',
            'Contagem de contribuidores depende do critério do GitHub.',
        ]),
        ('NA MAIN ATUAL (SET/2026)', [
            'Preferências divididas em JabRefCliPreferences, sem GUI, e JabRefGuiPreferences.',
            'Mesma direção da nossa proposta para o alvo 3.',
            'RisImporter segue com os mesmos 39 ramos de tag.',
            'BracketedPattern ainda tem cerca de 1.360 linhas.',
        ]),
    ]
    for i, (titulo, itens) in enumerate(colunas):
        x = 0.9 + i * 5.7
        retangulo(s, x, 2.35, 0.06, 4.1, fill=LARANJA)
        texto(s, x + 0.3, 2.35, 5.0, 0.4, titulo, size=16, bold=True, color=BRANCO)
        texto(s, x + 0.3, 2.95, 5.0, 3.5, ['•  ' + t for t in itens], size=14.5, color=BRANCO,
              space_after=10)
    rodape(s, n, total, True)
    return s, 'Cássio. Fechar com os limites e a evolução do projeto. Agradecer.'


@slide
def encerramento(n, total):
    s = slide_base(AZUL, 'encerramento.png')
    texto(s, 0.9, 6.55, 11.5, 0.6, ['Obrigado. Grupo 1 · ' + ' · '.join(GRUPO),
                                    'github.com/JabRef/jabref/tree/v5.0'],
          size=12, color=AZUL_TEXTO_CLARO, align=PP_ALIGN.CENTER)
    return s, 'Encerramento.'


def gerar_slides():
    total = len(SLIDES)
    for n, fn in enumerate(SLIDES, 1):
        s, nota = fn(n, total)
        s.notes_slide.notes_text_frame.text = nota
    destino = OUT / 'Apresentacao_JabRef_Grupo_1.pptx'
    prs.core_properties.title = 'Análise de código no JabRef 5.0 · Grupo 1'
    prs.core_properties.author = '; '.join(GRUPO)
    prs.save(destino)
    return destino


# ---------- docx a partir do markdown ----------

def sombrear(elemento, cor):
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), cor)
    elemento.append(shd)


def inline(paragrafo, texto_md, size=11, color=None):
    for parte in re.split(r'(\*\*[^*]+\*\*|`[^`]+`)', texto_md):
        if not parte:
            continue
        if parte.startswith('**'):
            r = paragrafo.add_run(parte[2:-2])
            r.bold = True
        elif parte.startswith('`'):
            r = paragrafo.add_run(parte[1:-1])
            r.font.name = FONTE_CODIGO
        else:
            r = paragrafo.add_run(parte)
        r.font.size = Pt(size)
        if color:
            r.font.color.rgb = color


def md_para_docx(origem, destino, titulo_doc):
    doc = Document()
    sec = doc.sections[0]
    sec.page_height, sec.page_width = Cm(29.7), Cm(21)
    sec.left_margin = sec.right_margin = Cm(2.5)
    sec.top_margin, sec.bottom_margin = Cm(2.5), Cm(2)
    normal = doc.styles['Normal']
    normal.font.name = 'Arial'
    normal.font.size = Pt(11)
    normal.paragraph_format.line_spacing = 1.15
    normal.paragraph_format.space_after = Pt(6)
    azul = DocxRGB(0x25, 0x37, 0x86)
    for nome, size in [('Heading 1', 20), ('Heading 2', 14)]:
        st = doc.styles[nome]
        st.font.name, st.font.size, st.font.bold = FONTE, Pt(size), True
        st.font.color.rgb = azul
        rfonts = st.element.rPr.rFonts
        for attr in ('w:asciiTheme', 'w:hAnsiTheme', 'w:eastAsiaTheme', 'w:cstheme'):
            rfonts.attrib.pop(qn(attr), None)
    cab = sec.header.paragraphs[0]
    cab.add_run().add_picture(str(ASSETS / 'assinatura-horizontal.png'), height=Cm(0.9))
    rod = sec.footer.paragraphs[0]
    r = rod.add_run(f'{titulo_doc} · Grupo 1')
    r.font.size, r.font.color.rgb = Pt(9), DocxRGB(0x4A, 0x4F, 0x6A)

    linhas = origem.read_text(encoding='utf-8').splitlines()
    i = 0
    while i < len(linhas):
        linha = linhas[i]
        if linha.startswith('```'):
            bloco = []
            i += 1
            while not linhas[i].startswith('```'):
                bloco.append(linhas[i])
                i += 1
            p = doc.add_paragraph()
            p.paragraph_format.line_spacing = 1.0
            sombrear(p._p.get_or_add_pPr(), 'EEF1FA')
            r = p.add_run('\n'.join(bloco))
            r.font.name, r.font.size = FONTE_CODIGO, Pt(9)
        elif linha.startswith('|'):
            tabela = []
            while i < len(linhas) and linhas[i].startswith('|'):
                if not re.match(r'^\|\s*-', linhas[i]):
                    tabela.append([c.strip() for c in linhas[i].strip('|').split('|')])
                i += 1
            i -= 1
            t = doc.add_table(rows=len(tabela), cols=len(tabela[0]))
            t.style = 'Table Grid'
            t.alignment = WD_TABLE_ALIGNMENT.CENTER
            for ri, row in enumerate(tabela):
                for ci, val in enumerate(row):
                    cel = t.cell(ri, ci)
                    cel.paragraphs[0].paragraph_format.space_after = Pt(0)
                    if ri == 0:
                        sombrear(cel._tc.get_or_add_tcPr(), '253786')
                        inline(cel.paragraphs[0], f'**{val}**', 10, DocxRGB(0xFF, 0xFF, 0xFF))
                    else:
                        inline(cel.paragraphs[0], val, 10)
            doc.add_paragraph()
        elif linha.startswith('# '):
            doc.add_heading(linha[2:], level=1)
        elif linha.startswith('## '):
            doc.add_heading(linha[3:], level=2)
        elif re.match(r'^(- |\d+\. )', linha):
            estilo = 'List Bullet' if linha.startswith('- ') else 'List Number'
            inline(doc.add_paragraph(style=estilo), re.sub(r'^(- |\d+\. )', '', linha))
        elif linha.strip():
            inline(doc.add_paragraph(), linha)
        i += 1
    doc.core_properties.title = titulo_doc
    doc.core_properties.author = '; '.join(GRUPO)
    doc.save(destino)
    return destino


def pdf(arquivo):
    soffice = shutil.which('soffice') or shutil.which('libreoffice')
    if not soffice:
        print(f'  LibreOffice não encontrado; PDF de {arquivo.name} não gerado.')
        return
    subprocess.run([soffice, '--headless', '--convert-to', 'pdf', '--outdir', str(OUT), str(arquivo)],
                   check=True, capture_output=True)


def conferir_texto():
    """Barra travessão e meia-risca, que a gente não usa nos textos."""
    fontes = [HERE / 'relatorio.md', HERE / 'roteiro-video.md', Path(__file__)]
    proibidos = [chr(0x2014), chr(0x2013)]
    for f in fontes:
        conteudo = f.read_text(encoding='utf-8')
        for c in proibidos:
            assert c not in conteudo, f'{c!r} em {f.name}'


if __name__ == '__main__':
    conferir_texto()
    OUT.mkdir(exist_ok=True)
    arquivos = [
        gerar_slides(),
        md_para_docx(HERE / 'relatorio.md', OUT / 'Relatorio_JabRef_Grupo_1.docx', 'Análise de código no JabRef 5.0'),
        md_para_docx(HERE / 'roteiro-video.md', OUT / 'Roteiro_Video_Grupo_1.docx', 'Roteiro do vídeo'),
    ]
    for a in arquivos:
        print('gerado:', a.relative_to(HERE))
    for a in arquivos[:2]:
        pdf(a)
    print('PDFs em', OUT.relative_to(HERE))
