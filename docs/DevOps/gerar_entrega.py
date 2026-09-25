"""Gera o PDF do grupo com Arial 12 e entrelinha de 18 pontos.

Requer reportlab e PyMuPDF. Executar na raiz: python docs/DevOps/gerar_entrega.py
O conteúdo editável está em entrega/estudo-de-caso.md e os anexos em entrega/validacao.json.
"""
from pathlib import Path
import json
import os
from xml.sax.saxutils import escape
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import fitz

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'docs/DevOps/entrega'
FONT_DIR = Path(os.environ.get('SMILETECH_FONT_DIR', 'C:/Windows/Fonts'))
pdfmetrics.registerFont(TTFont('Arial', str(FONT_DIR / 'arial.ttf')))
pdfmetrics.registerFont(TTFont('Arial-Bold', str(FONT_DIR / 'arialbd.ttf')))
pdfmetrics.registerFontFamily('Arial', normal='Arial', bold='Arial-Bold', italic='Arial', boldItalic='Arial-Bold')
W, H = A4
M = 54
styles = {
    'body': ParagraphStyle('body', fontName='Arial', fontSize=12, leading=18, spaceAfter=9),
    'head': ParagraphStyle('head', fontName='Arial-Bold', fontSize=12, leading=18, spaceAfter=18),
    'cover': ParagraphStyle('cover', fontName='Arial', fontSize=12, leading=18, alignment=1),
}
PDF = OUT / 'SmileTech_DevSecOps_Grupo_1.pdf'
c = canvas.Canvas(str(PDF), pagesize=A4)
c.setTitle('SmileTech — Estudo de caso DevOps e DevSecOps — Grupo 1')
c.setAuthor('Eduardo Souza Brochado; Luiz Eduardo Gallas; Marcelo Caurrinhos Jr.; Cássio Fiuza')
page = 0
y = H - M


def begin(label=''):
    global page, y
    page += 1
    y = H - M
    if page > 1:
        c.setFont('Arial', 12)
        c.drawString(M, 26, label or 'SmileTech · Grupo 1')
        c.drawRightString(W - M, 26, str(page))


def para(text, kind='body'):
    global y
    p = Paragraph(escape(text), styles[kind])
    _, height = p.wrap(W - M * 2, H)
    if y - height < 48:
        raise ValueError(f'Texto excedeu a página {page}: {text[:65]}')
    p.drawOn(c, M, y - height)
    y -= height + (18 if kind == 'head' else 9)


pages = (OUT / 'estudo-de-caso.md').read_text(encoding='utf-8').split('<!-- page -->')
assert 5 <= len(pages) <= 8
for index, content in enumerate(pages):
    begin()
    if index == 0:
        y = H - 125
    for block in content.strip().split('\n\n'):
        block = block.strip()
        if not block:
            continue
        heading = block.startswith('# ')
        para(block.removeprefix('# '), 'cover' if index == 0 else ('head' if heading else 'body'))
        if index == 0:
            y -= 10
    c.showPage()

# Anexo A: diagrama vetorial, produzido a partir do workflow.
begin('Anexos · fora do limite de páginas')
para('Anexo A — Desenho da esteira', 'head')
para('Fluxo implementado no workflow DevSecOps. Qualidade e segurança executam em paralelo; o staging depende dos dois resultados.')
boxes = [
    (M, 600, W - 2*M, 46, 'Commit / pull request para main'),
    (M, 505, 232, 64, 'Qualidade: testes + build + lint novo'),
    (W-M-232, 505, 232, 64, 'Segurança: secrets + SAST + SCA / SBOM'),
    (M, 420, W - 2*M, 48, 'Build das imagens → Trivy'),
    (M, 336, W - 2*M, 48, 'Staging: PostgreSQL + migrations + aplicação'),
    (M, 252, W - 2*M, 48, 'Smoke + testes HTTP + ZAP → gate'),
    (M, 158, W - 2*M, 58, 'Main aprovada: imagens + checksum + relatórios'),
]
svg_parts = [f'<svg xmlns="http://www.w3.org/2000/svg" width="800" height="950" viewBox="0 0 {W} {H}">', '<rect width="100%" height="100%" fill="white"/>']
for x, by, width, height, label in boxes:
    c.setStrokeColorRGB(.25,.32,.36)
    c.setFillColorRGB(.95,.97,.98)
    c.roundRect(x, by, width, height, 5, fill=1, stroke=1)
    p = Paragraph(escape(label), ParagraphStyle('box', parent=styles['body'], alignment=1))
    _, ph = p.wrap(width - 16, height)
    p.drawOn(c, x+8, by+(height-ph)/2)
    svg_parts.append(f'<rect x="{x}" y="{H-by-height}" width="{width}" height="{height}" rx="5" fill="#f1f5f9" stroke="#46515a"/>')
    # Texto em duas linhas no SVG para manter legibilidade.
    words, lines, line = label.split(), [], ''
    limit = 27 if width < 250 else 58
    for word in words:
        if len(line+' '+word) > limit:
            lines.append(line); line = word
        else:
            line = (line+' '+word).strip()
    lines.append(line)
    for li, line in enumerate(lines):
        svg_parts.append(f'<text x="{x+width/2}" y="{H-by-height/2+(li-(len(lines)-1)/2)*16+4}" font-family="Arial" font-size="12" text-anchor="middle">{escape(line)}</text>')
for points in [
    [(W/2,600),(W/2,584),(M+116,584),(M+116,569)],
    [(W/2,584),(W-M-116,584),(W-M-116,569)],
    [(M+116,505),(M+116,487),(W/2,487),(W/2,468)],
    [(W-M-116,505),(W-M-116,487),(W/2,487)],
]:
    c.setStrokeColorRGB(.25,.32,.36)
    for (x1,y1),(x2,y2) in zip(points,points[1:]):
        c.line(x1,y1,x2,y2)
        svg_parts.append(f'<path d="M {x1} {H-y1} L {x2} {H-y2}" fill="none" stroke="#46515a"/>')
    x2,y2 = points[-1]
    if y2 in [569,468]:
        c.line(x2,y2,x2-4,y2+6); c.line(x2,y2,x2+4,y2+6)
for top, bottom in [(420,384),(336,300),(252,216)]:
    c.setStrokeColorRGB(.25,.32,.36)
    c.line(W/2, top, W/2, bottom)
    c.line(W/2, bottom, W/2-4, bottom+6)
    c.line(W/2, bottom, W/2+4, bottom+6)
    svg_parts.append(f'<path d="M {W/2} {H-top} V {H-bottom} m -4 -6 l 4 6 l 4 -6" fill="none" stroke="#46515a"/>')
svg_parts.append('</svg>')
(OUT / 'pipeline.svg').write_text('\n'.join(svg_parts), encoding='utf-8')
y = 130
para('Produção / AWS: etapa proposta, com aprovação e promoção das mesmas imagens. O workflow atual termina na demonstração temporária.')
c.showPage()

begin('Anexos · fora do limite de páginas')
para('Anexo B — Artefatos no repositório', 'head')
for text in [
    '.github/workflows/devsecops.yml — jobs de qualidade, segurança, staging e gate final.',
    '.github/dependabot.yml e pull_request_template.md — rotina de atualização e revisão.',
    'backend/Dockerfile, frontend/Dockerfile, compose.demo.yml e infra/nginx.conf — build e execução da demonstração.',
    'backend/src/config/ e backend/src/health/ — validação, headers, CORS e health checks, com testes.',
    '.semgrep.yml, .gitleaksignore e scripts/devops/security-gate.mjs — regras e critérios de segurança.',
    'scripts/devops/demo.ps1 e demo.sh — inicialização local. smoke.mjs — verificações após o deploy.',
    'docs/DevOps/README.md e metricas.csv — instruções, limites e registro das medições.',
]: para(text)
para('Trechos reais do workflow', 'head')
workflow = (ROOT / '.github/workflows/devsecops.yml').read_text(encoding='utf-8')
for excerpt in [
    'needs: [quality, security]',
    'run: npm run test:ci',
    'run: npm run build:all',
    'run: npm run lint:devops',
    'run: node scripts/devops/smoke.mjs',
    'retention-days: 14',
]:
    assert excerpt in workflow
    para(excerpt)
para('O workflow completo está no repositório. Os relatórios e imagens aprovadas são artifacts da execução; nenhum segredo é necessário para a cloud, pois não há publicação nela.')
c.showPage()

validation = json.loads((OUT / 'validacao.json').read_text(encoding='utf-8'))
for section in validation['sections']:
    begin('Anexos · evidências de execução local')
    para(section['title'], 'head')
    for paragraph in section['paragraphs']:
        para(paragraph)
    c.showPage()
c.save()

doc = fitz.open(PDF)
assert len(doc) == len(pages) + 2 + len(validation['sections'])
for i, pdf_page in enumerate(doc):
    assert pdf_page.get_text().strip(), f'Página vazia: {i+1}'
    for block in pdf_page.get_text('dict')['blocks']:
        for line in block.get('lines', []):
            for span in line['spans']:
                assert abs(span['size'] - 12) < .1, (i, span)
for i in [0, 1, len(pages), len(doc)-1]:
    previews = ROOT / 'reports/pdf-preview'
    previews.mkdir(parents=True, exist_ok=True)
    doc[i].get_pixmap(matrix=fitz.Matrix(1.2,1.2)).save(previews / f'pagina-{i+1}.png')
print(f'PDF gerado: {len(pages)} páginas incluindo capa + {len(doc)-len(pages)} páginas de anexos.')

# Material separado para a apresentação oral; o estudo de caso acima mantém Arial 12.
slides = [
    ('SmileTech', 'Do desenvolvimento local a uma esteira DevSecOps.', [
        'Eduardo Souza Brochado · Luiz Eduardo Gallas',
        'Marcelo Caurrinhos Jr. · Cássio Fiuza',
        'Grupo 1 · Unisinos · Setembro de 2026',
    ]),
    ('O que foi feito', 'Três entregas para saber se uma versão pode avançar.', [
        'Uma esteira no GitHub Actions com testes, build e segurança.',
        'Um ambiente de teste em containers, isolado do desenvolvimento.',
        'Health checks e uma configuração que recusa produção insegura.',
        'O resultado de cada controle fica registrado e decide o gate.',
    ]),
    ('O ponto de partida', 'A aplicação já tratava clínica, paciente, agenda e financeiro.', [
        'Backend NestJS e Prisma, web React e aplicativo Ionic.',
        'Havia testes, e nada obrigava a executá-los a cada mudança.',
        'Não existia pipeline, imagem da aplicação nem promoção entre ambientes.',
        'CORS aberto e um simulador de login sem restrição de ambiente.',
    ]),
    ('Como a mudança entra', 'Branch curta, revisão de outra pessoa e check antes do merge.', [
        'Qualidade e segurança rodam em paralelo, a partir do pull request.',
        'Quem altera acompanha o teste e corrige o que a esteira apontar.',
        'Quem revisa olha permissão, migration e configuração, além da tela.',
        'O scanner encontra padrão perigoso; a regra de negócio segue na revisão.',
    ]),
    ('A esteira', 'Qualidade e segurança liberam o build. O staging dura só a execução.', [
        'Qualidade: testes, lint do código novo e build de backend, web e mobile.',
        'Segurança, em paralelo: Gitleaks, Semgrep, SBOM e npm audit.',
        'Imagens passam pelo Trivy; o Compose sobe o banco, as migrations e a aplicação.',
        'Smoke, testes HTTP e ZAP alimentam o gate. A main guarda imagens e checksum.',
    ]),
    ('O que bloqueia a versão', 'O critério é a severidade. Relatório inválido também para a esteira.', [
        'Gitleaks bloqueia qualquer segredo que ainda não tenha sido revisado.',
        'Semgrep bloqueia as regras ERROR; npm audit e Trivy, high e critical.',
        'ZAP bloqueia risco alto. Ferramenta quebrada não conta como resultado seguro.',
        'O lint legado e os achados menores ficam visíveis, sem travar a esteira.',
    ]),
    ('O que mudou na aplicação', 'A inicialização passou a recusar uma configuração fraca.', [
        'O simulador de login só existe em development e com habilitação explícita.',
        'Em produção, o JWT tem pelo menos 32 caracteres e o CORS é explícito.',
        'Liveness confirma o processo; readiness consulta o banco e responde 503.',
        'A API envia headers com Helmet; a web, com Nginx.',
    ]),
    ('O que o teste verifica', 'Banco próprio, migrations automáticas e provas depois do deploy.', [
        'Containers da aplicação sem root; o banco não fica publicado.',
        'O smoke confere a web, os health checks e o 401 de acesso sem token.',
        'Também confere o simulador bloqueado e o CORS recusado para origem externa.',
        'Isso valida o deploy. Não substitui o teste dos fluxos de negócio.',
    ]),
    ('Como medimos', 'Metas para quatro semanas. Sem histórico, o valor é “não medido”.', [
        'Dois deploys de homologação por semana.',
        'Lead time mediano de até um dia e taxa de falha de até 15%.',
        'Detecção em até 15 minutos e restauração em até uma hora.',
        'Reexecução do mesmo release não conta como entrega nova.',
    ]),
    ('Até onde isso chega', 'Dá para repetir a entrega e explicar por que ela parou ou seguiu.', [
        'Teste, segredo e vulnerabilidade aparecem antes do merge.',
        'A main aprovada conserva as imagens e o checksum para uma promoção futura.',
        'Isolamento entre clínicas, DAST autenticado e produção ainda são evolução.',
        'A esteira sustenta o combinado. Ela não substitui a revisão humana.',
    ]),
]
deck = canvas.Canvas(str(OUT / 'Apresentacao_SmileTech_Grupo_1.pdf'), pagesize=(960,540))
deck.setTitle('SmileTech — DevOps e DevSecOps — Apresentação do Grupo 1')
deck.setAuthor('Grupo 1 · Unisinos')
for number, (title, subtitle, lines) in enumerate(slides,1):
    deck.setFillColorRGB(.07,.16,.21)
    deck.rect(0,0,960,540,fill=1,stroke=0)
    deck.setFillColorRGB(.24,.80,.73)
    deck.rect(52,461,62,5,fill=1,stroke=0)
    deck.setFillColorRGB(1,1,1)
    deck.setFont('Arial-Bold',32)
    deck.drawString(52,413,title)
    p = Paragraph(escape(subtitle),ParagraphStyle('subtitle',fontName='Arial',fontSize=19,leading=28,textColor='#a9c6d3'))
    _, ph = p.wrap(850,80)
    p.drawOn(deck,52,373-ph)
    sy = 286
    for line in lines:
        p = Paragraph(escape(line),ParagraphStyle('slide',fontName='Arial',fontSize=20,leading=28,textColor='#ffffff'))
        _, ph = p.wrap(830,100)
        p.drawOn(deck,68,sy-ph)
        deck.setFillColorRGB(.24,.80,.73)
        deck.circle(54,sy-11,3,fill=1,stroke=0)
        sy -= ph + 22
    deck.setFont('Arial',12)
    deck.setFillColorRGB(.65,.77,.83)
    deck.drawString(52,28,'UNISINOS · Cultura e Práticas DevOps e DevSecOps')
    deck.drawRightString(906,28,f'{number} / {len(slides)}')
    deck.showPage()
deck.save()
print(f'Apresentação gerada: {len(slides)} slides.')
