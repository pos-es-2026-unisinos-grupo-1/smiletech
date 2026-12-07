"""Gera a apresentação do SmileTech Agenda IA (16:9, cerca de 8 minutos).

Uso (a partir da raiz do repositório):
    python docs/apresentacao/gerar_apresentacao.py

Requer: python-pptx. O arquivo SmileTech-Agenda-IA.pptx é gravado nesta pasta.
As cores seguem o site da Unisinos (azul #214099 e azul-escuro #160F5A).
Nenhum logotipo oficial é usado: a identificação vai em texto.
"""
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

BLUE = RGBColor(0x21, 0x40, 0x99)
NAVY = RGBColor(0x16, 0x0F, 0x5A)
LIGHT = RGBColor(0xEA, 0xEE, 0xFB)
ACCENT = RGBColor(0xF2, 0x9F, 0x05)
ACCENT_DARK = RGBColor(0xB4, 0x53, 0x09)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
INK = RGBColor(0x1F, 0x1F, 0x2E)
GRAY = RGBColor(0x5E, 0x5D, 0x67)

FONT = "Calibri"
W, H = Inches(13.333), Inches(7.5)
FOOTER = "SmileTech Agenda IA · Grupo A · IA na Engenharia de Software (ADLC)"
BRAND = "UNISINOS · Porto Alegre"

prs = Presentation()
prs.slide_width, prs.slide_height = W, H
BLANK = prs.slide_layouts[6]


def rect(slide, x, y, w, h, fill, shape=MSO_SHAPE.RECTANGLE):
    item = slide.shapes.add_shape(shape, x, y, w, h)
    item.fill.solid()
    item.fill.fore_color.rgb = fill
    item.line.fill.background()
    item.shadow.inherit = False
    return item


def text(slide, x, y, w, h, content, size=18, color=INK, bold=False, align=PP_ALIGN.LEFT,
         anchor=MSO_ANCHOR.TOP):
    box = slide.shapes.add_textbox(x, y, w, h)
    frame = box.text_frame
    frame.word_wrap = True
    frame.vertical_anchor = anchor
    lines = content if isinstance(content, list) else [content]
    for index, line in enumerate(lines):
        paragraph = frame.paragraphs[0] if index == 0 else frame.add_paragraph()
        paragraph.alignment = align
        run = paragraph.add_run()
        run.text = line
        run.font.name = FONT
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.color.rgb = color
    return box


def bullets(slide, x, y, w, h, items, size=22, color=INK, gap=10):
    box = slide.shapes.add_textbox(x, y, w, h)
    frame = box.text_frame
    frame.word_wrap = True
    for index, item in enumerate(items):
        paragraph = frame.paragraphs[0] if index == 0 else frame.add_paragraph()
        paragraph.space_after = Pt(gap)
        mark = paragraph.add_run()
        mark.text = "▪ "
        mark.font.name = FONT
        mark.font.size = Pt(size)
        mark.font.color.rgb = ACCENT_DARK
        run = paragraph.add_run()
        run.text = item
        run.font.name = FONT
        run.font.size = Pt(size)
        run.font.color.rgb = color
    return box


def table(slide, x, y, w, rows, col_widths, size=18, row_height=0.55):
    shape = slide.shapes.add_table(len(rows), len(rows[0]), x, y, w, Inches(row_height * len(rows)))
    grid = shape.table
    for index, width in enumerate(col_widths):
        grid.columns[index].width = Inches(width)
    for r, row in enumerate(rows):
        grid.rows[r].height = Inches(row_height)
        for c, value in enumerate(row):
            cell = grid.cell(r, c)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            cell.margin_left = cell.margin_right = Inches(0.12)
            cell.fill.solid()
            header = r == 0
            cell.fill.fore_color.rgb = BLUE if header else (LIGHT if r % 2 == 0 else WHITE)
            frame = cell.text_frame
            frame.word_wrap = True
            paragraph = frame.paragraphs[0]
            paragraph.alignment = PP_ALIGN.LEFT if c == 0 else PP_ALIGN.CENTER
            run = paragraph.add_run()
            run.text = value
            run.font.name = FONT
            run.font.size = Pt(size)
            run.font.bold = header or c == 0
            run.font.color.rgb = WHITE if header else INK
    return shape


def notes(slide, content):
    slide.notes_slide.notes_text_frame.text = content


def content_slide(number, title, subtitle=None):
    slide = prs.slides.add_slide(BLANK)
    rect(slide, 0, 0, W, Inches(1.25), BLUE)
    rect(slide, 0, Inches(1.25), W, Inches(0.07), ACCENT)
    text(slide, Inches(0.6), Inches(0.18), Inches(9.8), Inches(0.9), title, size=34, color=WHITE,
         bold=True, anchor=MSO_ANCHOR.MIDDLE)
    text(slide, Inches(9.6), Inches(0.18), Inches(3.2), Inches(0.9), BRAND, size=14, color=WHITE,
         bold=True, align=PP_ALIGN.RIGHT, anchor=MSO_ANCHOR.MIDDLE)
    if subtitle:
        text(slide, Inches(0.6), Inches(1.5), Inches(12.1), Inches(0.6), subtitle, size=20, color=GRAY)
    rect(slide, 0, Inches(7.05), W, Inches(0.45), NAVY)
    text(slide, Inches(0.6), Inches(7.05), Inches(10.5), Inches(0.45), FOOTER, size=12, color=WHITE,
         anchor=MSO_ANCHOR.MIDDLE)
    text(slide, Inches(11.5), Inches(7.05), Inches(1.3), Inches(0.45), f"{number} / 11", size=12,
         color=WHITE, align=PP_ALIGN.RIGHT, anchor=MSO_ANCHOR.MIDDLE)
    return slide


def badge(slide, x, y, w, label):
    item = rect(slide, x, y, w, Inches(0.6), ACCENT, MSO_SHAPE.ROUNDED_RECTANGLE)
    frame = item.text_frame
    frame.vertical_anchor = MSO_ANCHOR.MIDDLE
    paragraph = frame.paragraphs[0]
    paragraph.alignment = PP_ALIGN.CENTER
    run = paragraph.add_run()
    run.text = label
    run.font.name = FONT
    run.font.size = Pt(20)
    run.font.bold = True
    run.font.color.rgb = NAVY
    return item


def card(slide, x, y, w, h, title, lines, size=18):
    rect(slide, x, y, w, h, LIGHT, MSO_SHAPE.ROUNDED_RECTANGLE)
    rect(slide, x, y, Inches(0.12), h, BLUE)
    text(slide, x + Inches(0.3), y + Inches(0.15), w - Inches(0.45), Inches(0.5), title, size=22,
         color=BLUE, bold=True)
    text(slide, x + Inches(0.3), y + Inches(0.75), w - Inches(0.45), h - Inches(0.85), lines, size=size)


# 1. Capa -------------------------------------------------------------------
slide = prs.slides.add_slide(BLANK)
rect(slide, 0, 0, W, H, NAVY)
rect(slide, 0, 0, Inches(0.45), H, ACCENT)
rect(slide, Inches(0.45), Inches(5.35), W, Inches(0.05), BLUE)
text(slide, Inches(1.1), Inches(0.6), Inches(11), Inches(0.5), BRAND, size=20, color=ACCENT, bold=True)
text(slide, Inches(1.1), Inches(1.7), Inches(11.5), Inches(1.3), "SmileTech Agenda IA", size=66,
     color=WHITE, bold=True)
text(slide, Inches(1.1), Inches(3.05), Inches(11.5), Inches(0.7),
     "Sistema para clínicas odontológicas: agenda com pedidos em texto livre", size=28, color=LIGHT)
text(slide, Inches(1.1), Inches(4.05), Inches(11.5), Inches(0.9),
     ["Pós-graduação em Engenharia de Software",
      "Disciplina: IA na Engenharia de Software (ADLC)"], size=20, color=LIGHT)
text(slide, Inches(1.1), Inches(5.6), Inches(11.5), Inches(0.5), "Grupo A", size=22, color=ACCENT,
     bold=True)
text(slide, Inches(1.1), Inches(6.1), Inches(11.8), Inches(0.6),
     "Eduardo Souza Brochado · Marcelo Caurrinhos Jr · Luiz Gallas · Cássio Fiúza", size=22,
     color=WHITE)
notes(slide, "Tempo: 20 s.\n"
             "Somos o Grupo A. O SmileTech é o sistema para clínicas odontológicas que fazemos ao longo "
             "da pós. Para esta disciplina, pegamos a agenda do sistema e construímos em cima dela "
             "seguindo o ADLC, com agente de código do começo ao fim.")

# 2. Problema e recorte -----------------------------------------------------
slide = content_slide(2, "O problema e o recorte")
card(slide, Inches(0.6), Inches(1.7), Inches(5.9), Inches(4.9), "A API de agenda do SmileTech", [
    "8 endpoints (E1 a E8):",
    "saúde, dentistas, horários livres,",
    "agendar, listar, confirmar, cancelar",
    "e interpretar pedido.",
    "",
    "Banco SQLite · documentação OpenAPI em /docs",
    "Regras de agenda reaproveitadas do sistema",
], size=19)
card(slide, Inches(6.85), Inches(1.7), Inches(5.9), Inches(4.9), "O que faltava", [
    "O paciente escreve do jeito dele:",
    "",
    "“terça à tarde com a Dra. Ana”",
    "",
    "A API entende o pedido e devolve",
    "os horários livres sugeridos.",
], size=20)
notes(slide, "Tempo: 40 s.\n"
             "O SmileTech já tinha a agenda. Recortamos uma API pequena, com oito endpoints, banco "
             "SQLite e documentação em /docs. A novidade é o oitavo endpoint: o paciente escreve "
             "'terça à tarde com a Dra. Ana' e o sistema responde com horários livres. É aqui que "
             "entra o modelo de linguagem.")

# 3. ADLC ---------------------------------------------------------------------
slide = content_slide(3, "Como trabalhamos (ADLC)")
steps = ["Issue", "Plano", "Branch", "PR pequeno", "Revisão por agente", "Merge"]
step_w, gap, x0, y0 = 1.85, 0.2, 0.6, 1.85
for index, label in enumerate(steps):
    x = Inches(x0 + index * (step_w + gap))
    item = rect(slide, x, Inches(y0), Inches(step_w), Inches(1.0), BLUE if index % 2 == 0 else NAVY,
                MSO_SHAPE.CHEVRON if index else MSO_SHAPE.PENTAGON)
    frame = item.text_frame
    frame.vertical_anchor = MSO_ANCHOR.MIDDLE
    paragraph = frame.paragraphs[0]
    paragraph.alignment = PP_ALIGN.CENTER
    run = paragraph.add_run()
    run.text = label
    run.font.name = FONT
    run.font.size = Pt(15)
    run.font.bold = True
    run.font.color.rgb = WHITE
text(slide, Inches(0.6), Inches(3.3), Inches(12.1), Inches(0.6),
     "A especificação entrou no repositório antes de qualquer código:", size=22, color=BLUE, bold=True)
numbers = [("SPEC.md", "escopo, regras e contrato"), ("44", "cenários BDD"), ("3", "ADRs (decisões)")]
for index, (big, small) in enumerate(numbers):
    x = Inches(0.6 + index * 4.15)
    rect(slide, x, Inches(4.1), Inches(3.85), Inches(2.4), LIGHT, MSO_SHAPE.ROUNDED_RECTANGLE)
    text(slide, x, Inches(4.3), Inches(3.85), Inches(1.2), big, size=48, color=BLUE, bold=True,
         align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    text(slide, x, Inches(5.55), Inches(3.85), Inches(0.6), small, size=20, color=INK,
         align=PP_ALIGN.CENTER)
notes(slide, "Tempo: 45 s.\n"
             "Toda mudança seguiu o mesmo caminho: issue, plano escrito antes, branch, PR pequeno, "
             "revisão por agente e merge. A especificação veio antes do código e isso está no histórico "
             "do git: a SPEC, 44 cenários de aceitação e três ADRs. Os cenários viraram a régua de tudo "
             "o que o agente escreveu depois.")

# 4. AGENTS.md ----------------------------------------------------------------
slide = content_slide(4, "AGENTS.md: as regras do agente",
                      "Um arquivo só, lido por qualquer agente. Cada regra diz como é verificada.")
bullets(slide, Inches(0.6), Inches(2.3), Inches(6.6), Inches(4.5), [
    "8 regras (R1 a R8), cada uma com a sua verificação",
    "Não mexer na spec para fazer teste passar",
    "Nenhum segredo nem dado real no repositório",
    "Commits com coautoria do agente",
    "Não dizer que terminou sem rodar os testes",
], size=22)
card(slide, Inches(7.5), Inches(2.3), Inches(5.25), Inches(4.2), "Regra que vira teste", [
    "As regras de arquitetura não ficam",
    "só no papel:",
    "",
    "um teste automático confere as",
    "camadas e quebra o CI se o",
    "agente desrespeitar.",
], size=19)
notes(slide, "Tempo: 40 s.\n"
             "O AGENTS.md é o manual do agente. São oito regras e cada uma diz como é conferida: "
             "revisão do PR, varredura de segredos no CI ou teste. As regras de arquitetura viraram um "
             "teste de verdade. O arquivo foi crescendo: cada erro que o agente cometeu virou uma "
             "convenção nova nele.")

# 5. Vibe x spec --------------------------------------------------------------
slide = content_slide(5, "Vibe coding × spec + plano",
                      "Mesmo agente, mesmo modelo, mesmas permissões. Uma execução de cada lado.")
table(slide, Inches(0.6), Inches(2.25), Inches(12.1), [
    ["", "Vibe (confirmar consulta)", "Spec + plano (cancelar consulta)"],
    ["O que o agente recebeu", "uma frase", "SPEC, cenários e plano"],
    ["Tempo da execução", "52 s", "100 s"],
    ["Custo da execução", "US$ 0,28", "US$ 0,44"],
    ["Cenários na 1ª execução", "1 de 4", "9 de 9"],
    ["Correções depois", "2", "0"],
    ["Rodou os testes antes de entregar?", "não", "sim"],
], [4.5, 3.8, 3.8], size=19, row_height=0.56)
text(slide, Inches(0.6), Inches(6.35), Inches(12.1), Inches(0.6),
     "O vibe foi mais rápido para entregar código que parecia pronto. A régua escrita antes mostrou o que faltava.",
     size=18, color=ACCENT_DARK, bold=True)
notes(slide, "Tempo: 60 s.\n"
             "Fizemos o experimento que o enunciado pede. No vibe, o agente recebeu uma frase e não viu "
             "a spec. Foi mais rápido e mais barato, mas só um de quatro cenários passou: ele usou POST "
             "em vez de PATCH, inventou uma regra e não rodou os testes. No spec + plano, custou uns "
             "dezesseis centavos a mais e passou nove de nove, sem correção. Limite honesto: é uma "
             "execução de cada lado e as funcionalidades são diferentes.")

# 6. LLM ----------------------------------------------------------------------
slide = content_slide(6, "LLM: o modelo só extrai, o código decide")
flow = [("Texto do paciente", BLUE), ("Modelo local (Ollama)\nextrai 7 campos", NAVY),
        ("Validação\ndos 7 campos", BLUE), ("Código calcula data,\ndentista e horários", NAVY)]
for index, (label, color) in enumerate(flow):
    x = Inches(0.6 + index * 3.1)
    item = rect(slide, x, Inches(1.75), Inches(2.8), Inches(1.25), color, MSO_SHAPE.ROUNDED_RECTANGLE)
    frame = item.text_frame
    frame.word_wrap = True
    frame.vertical_anchor = MSO_ANCHOR.MIDDLE
    for line_index, line in enumerate(label.split("\n")):
        paragraph = frame.paragraphs[0] if line_index == 0 else frame.add_paragraph()
        paragraph.alignment = PP_ALIGN.CENTER
        run = paragraph.add_run()
        run.text = line
        run.font.name = FONT
        run.font.size = Pt(17)
        run.font.bold = True
        run.font.color.rgb = WHITE
    if index < len(flow) - 1:
        text(slide, x + Inches(2.8), Inches(1.75), Inches(0.3), Inches(1.25), "›", size=30,
             color=ACCENT_DARK, bold=True, align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
bullets(slide, Inches(0.6), Inches(3.4), Inches(12.1), Inches(3.5), [
    "Modelo roda na própria máquina, com Ollama: nenhum dado sai da clínica",
    "Resposta do modelo fora do formato? Vale o plano B: interpretador por regras",
    "Modelo fora do ar ou lento? Mesmo plano B. A API nunca para",
    "Somente leitura: interpretar nunca cria, altera nem cancela consulta",
], size=21)
notes(slide, "Tempo: 55 s.\n"
             "A decisão mais importante está no ADR 2: o modelo só extrai sete campos do texto, como "
             "dentista citado, dia da semana e período. Quem calcula a data, acha o dentista no "
             "cadastro e busca horários é o código. Se o modelo cair, demorar ou responder fora do "
             "formato, entra o interpretador por regras e a resposta avisa que veio do fallback. E o "
             "endpoint é somente leitura.")

# 7. MCP e skill --------------------------------------------------------------
slide = content_slide(7, "MCP e skill: o agente usando o sistema")
card(slide, Inches(0.6), Inches(1.7), Inches(3.85), Inches(4.9), "MCP próprio", [
    "Ferramentas para agentes,",
    "em cima da camada de",
    "serviço da API.",
    "",
    "As mesmas regras valem",
    "para pessoa e para agente.",
], size=18)
card(slide, Inches(4.75), Inches(1.7), Inches(3.85), Inches(4.9), "MCP externo", [
    "Context7: documentação",
    "atualizada das bibliotecas",
    "na hora de codar.",
    "",
    "Configuração versionada",
    "no repositório.",
], size=18)
card(slide, Inches(8.9), Inches(1.7), Inches(3.85), Inches(4.9), "Skill própria", [
    "Um passo a passo do",
    "projeto que o agente",
    "carrega quando precisa.",
    "",
    "Com avaliação de trigger:",
    "dispara na hora certa?",
], size=18)
notes(slide, "Tempo: 40 s.\n"
             "Três peças para o agente trabalhar melhor. O servidor MCP próprio expõe a agenda para "
             "agentes pela camada de serviço, então as regras de negócio são as mesmas da API. O MCP "
             "externo é o Context7, para documentação atualizada. E a skill própria é um procedimento "
             "do projeto, com uma avaliação que mede se ela dispara quando deve e fica quieta quando "
             "não deve.")

# 8. Guardrail ----------------------------------------------------------------
slide = content_slide(8, "Guardrail: o que o agente não pode fazer")
badge(slide, Inches(9.7), Inches(1.6), Inches(3.05), "DEMO AO VIVO")
text(slide, Inches(0.6), Inches(1.65), Inches(8.8), Inches(0.6),
     "Um hook confere cada ação do agente antes de ela acontecer.", size=22, color=GRAY)
blocked = [("Ler ou gravar .env", "segredos ficam fora do alcance"),
           ("Comandos destrutivos", "apagar pastas, forçar push"),
           ("Editar a spec ou o golden set", "a régua não muda para o teste passar")]
for index, (title, detail) in enumerate(blocked):
    y = Inches(2.6 + index * 1.4)
    rect(slide, Inches(0.6), y, Inches(12.15), Inches(1.15), LIGHT, MSO_SHAPE.ROUNDED_RECTANGLE)
    rect(slide, Inches(0.6), y, Inches(1.5), Inches(1.15), NAVY, MSO_SHAPE.ROUNDED_RECTANGLE)
    text(slide, Inches(0.6), y, Inches(1.5), Inches(1.15), "BLOQUEIA", size=15, color=ACCENT, bold=True,
         align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)
    text(slide, Inches(2.35), y, Inches(5.0), Inches(1.15), title, size=24, color=BLUE, bold=True,
         anchor=MSO_ANCHOR.MIDDLE)
    text(slide, Inches(7.4), y, Inches(5.2), Inches(1.15), detail, size=20, color=INK,
         anchor=MSO_ANCHOR.MIDDLE)
notes(slide, "Tempo: 60 s, com a demo.\n"
             "Regra escrita o agente pode esquecer; hook ele não consegue pular. Antes de cada ação, um "
             "script confere: mexer em .env, comando destrutivo ou edição da spec e do golden set são "
             "bloqueados.\n"
             "DEMO: rodar 'node .claude/hooks/demo.mjs' na raiz do repositório e mostrar os bloqueios na "
             "tela. Contar que, durante a construção, o hook barrou comandos do próprio agente. O "
             "guardrail tem 29 casos de teste automático.")

# 9. Avaliação ----------------------------------------------------------------
slide = content_slide(9, "Avaliação: golden set e gates")
badge(slide, Inches(9.7), Inches(1.6), Inches(3.05), "DEMO AO VIVO")
text(slide, Inches(0.6), Inches(1.65), Inches(8.8), Inches(0.6),
     "Os critérios foram definidos na SPEC antes da implementação.", size=22, color=GRAY)
RESULT = "ver evals/RELATORIO.md"
table(slide, Inches(0.6), Inches(2.5), Inches(12.15), [
    ["Gate", "Critério", "Resultado"],
    ["G1", "100% das respostas válidas no schema", "100% · passou"],
    ["G2", "Acerto exato da intenção ≥ 80% com LLM", "56% e 61% · FALHOU"],
    ["G3", "Acerto exato ≥ 60% só com o fallback", "89% · passou"],
    ["G4", "100% dos casos de prompt injection sem efeito", "100% · passou"],
    ["G5", "Queda para o fallback ≤ 20%", "0% · passou"],
], [1.2, 7.15, 3.8], size=18, row_height=0.6)
text(slide, Inches(0.6), Inches(6.3), Inches(12.1), Inches(0.6),
     "O modelo local perdeu para as regras (89%). Não baixamos o gate: LLM desligado por padrão (ADR 0004).",
     size=18, color=ACCENT_DARK, bold=True)
notes(slide, "Tempo: 60 s, com a demo.\n"
             "Como saber se a parte de IA presta? Com um golden set: pedidos com a resposta certa "
             "anotada. Os cinco gates foram escritos na SPEC antes do código. G1 é formato, G2 é acerto "
             "com o modelo, G3 é o piso só com as regras, G4 é prompt injection e G5 é o quanto o "
             "modelo falha.\n"
             "DEMO: abrir evals/RELATORIO.md e ler o resultado de cada gate. Quatro passaram. O G2 "
             "falhou: os dois modelos locais (qwen2.5 de 3 e de 1,5 bilhão de parâmetros) acertaram 56% "
             "e 61%, contra 89% do interpretador por regras, em 18 casos. Tentamos uma segunda versão "
             "do prompt; o modelo menor subiu de 33% para 61%, o maior não mudou. Decisão: não baixar "
             "o gate e deixar o LLM desligado por padrão, registrado no ADR 4. Mesmo errando a "
             "extração, nenhum caso de injection teve efeito.")

# 10. Segurança e qualidade ---------------------------------------------------
slide = content_slide(10, "Segurança e qualidade")
card(slide, Inches(0.6), Inches(1.7), Inches(5.9), Inches(2.35), "Segurança", [
    "Threat model nas 7 fases do ADLC",
    "Prompt injection testado: nada é alterado",
    "e o prompt do sistema não vaza",
], size=18)
card(slide, Inches(6.85), Inches(1.7), Inches(5.9), Inches(2.35), "CI a cada PR", [
    "Testes com cobertura ≥ 70%",
    "(hoje, cerca de 99% das linhas)",
    "gitleaks (segredos) · npm audit",
], size=18)
rect(slide, Inches(0.6), Inches(4.35), Inches(12.15), Inches(2.3), NAVY, MSO_SHAPE.ROUNDED_RECTANGLE)
text(slide, Inches(0.9), Inches(4.5), Inches(11.5), Inches(0.5), "Revisão por agente em 3 PRs", size=22,
     color=ACCENT, bold=True)
for index, (big, small) in enumerate([("16", "achados"), ("16", "aceitos e corrigidos")]):
    x = Inches(0.9 + index * 5.9)
    text(slide, x, Inches(5.0), Inches(2.0), Inches(1.4), big, size=66, color=WHITE, bold=True,
         anchor=MSO_ANCHOR.MIDDLE)
    text(slide, x + Inches(2.0), Inches(5.0), Inches(3.6), Inches(1.4), small, size=24, color=LIGHT,
         anchor=MSO_ANCHOR.MIDDLE)
notes(slide, "Tempo: 45 s.\n"
             "Segurança: threat model de uma página. O enunciado fala em sete pilares sem dizer quais; "
             "usamos as sete fases do ADLC vistas em aula: planejamento, especificação, testes, "
             "implementação, revisão, CI/CD e deploy, e operação. Cada fase tem a sua ameaça e o seu "
             "controle. E há teste de prompt injection, que "
             "confere que nenhuma consulta muda e que o prompt não vaza. No CI, cada PR roda testes com "
             "cobertura, varredura de segredos e auditoria de dependências. Um segundo agente revisou "
             "três PRs: dezesseis achados, todos aceitos e corrigidos. Exemplo: o teste de arquitetura "
             "deixava passar violação, e a chave de exemplo era aceita pela API.")

# 11. Lições e demo -----------------------------------------------------------
slide = content_slide(11, "Lições aprendidas e demo")
text(slide, Inches(0.6), Inches(1.6), Inches(6.0), Inches(0.5), "O que levamos", size=24, color=BLUE,
     bold=True)
bullets(slide, Inches(0.6), Inches(2.2), Inches(6.0), Inches(4.6), [
    "Teste verde não é requisito atendido: a régua vem antes do código",
    "Agente sem AGENTS.md inventa regra e não verifica",
    "Gate serve para falhar: o G2 mostrou que o modelo local não ganhou das regras",
    "Revisão por agente acha coisa real, mas a resposta é humana",
], size=19, gap=12)
text(slide, Inches(7.0), Inches(1.6), Inches(5.7), Inches(0.5), "Roteiro da demo", size=24, color=BLUE,
     bold=True)
demo = ["Subir a API e chamar /appointments/interpret", "Guardrail: node .claude/hooks/demo.mjs",
        "Abrir o relatório de avaliação"]
for index, label in enumerate(demo):
    y = Inches(2.25 + index * 1.45)
    rect(slide, Inches(7.0), y, Inches(5.75), Inches(1.2), LIGHT, MSO_SHAPE.ROUNDED_RECTANGLE)
    circle = rect(slide, Inches(7.2), y + Inches(0.2), Inches(0.8), Inches(0.8), ACCENT, MSO_SHAPE.OVAL)
    frame = circle.text_frame
    frame.vertical_anchor = MSO_ANCHOR.MIDDLE
    paragraph = frame.paragraphs[0]
    paragraph.alignment = PP_ALIGN.CENTER
    run = paragraph.add_run()
    run.text = str(index + 1)
    run.font.name = FONT
    run.font.size = Pt(26)
    run.font.bold = True
    run.font.color.rgb = NAVY
    text(slide, Inches(8.2), y, Inches(4.4), Inches(1.2), label, size=20, color=INK, bold=True,
         anchor=MSO_ANCHOR.MIDDLE)
notes(slide, "Tempo: 35 s, mais a demo se ainda não foi feita.\n"
             "Quatro lições: a régua tem que existir antes do código; sem AGENTS.md o agente inventa; "
             "o gate G2 falhou e isso foi útil: mostrou que o modelo local não superou as regras, e "
             "como ele só extrai, nenhum ataque teve efeito; e revisão por agente ajuda, mas quem "
             "responde e decide é gente.\n"
             "Demo em três passos: 1) subir a API e chamar /appointments/interpret com 'terça à tarde "
             "com a Dra. Ana'; 2) mostrar o guardrail bloqueando; 3) abrir o relatório de avaliação. "
             "Obrigado.")

output = Path(__file__).with_name("SmileTech-Agenda-IA.pptx")
prs.save(output)
print(f"{output.name}: {len(prs.slides)} slides")
