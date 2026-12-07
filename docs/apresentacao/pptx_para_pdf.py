"""Converte SmileTech-Agenda-IA.pptx em PDF sem precisar do PowerPoint.

Uso (a partir da raiz do repositório):
    python docs/apresentacao/pptx_para_pdf.py

Gera, nesta pasta:
    SmileTech-Agenda-IA.pdf           os slides
    SmileTech-Agenda-IA-roteiro.pdf   o que falar em cada slide (notas do apresentador)

Requer python-pptx e reportlab. Só entende as formas que o gerar_apresentacao.py usa
(retângulos, elipses, caixas de texto e tabelas); não é um conversor geral.
"""
from pathlib import Path

from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE, MSO_SHAPE_TYPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Emu
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

HERE = Path(__file__).parent
SOURCE = HERE / "SmileTech-Agenda-IA.pptx"
FONTS = Path("C:/Windows/Fonts")
LINE = 1.2  # altura da linha em relação ao tamanho da letra


def register_fonts():
    for name, regular, bold in [("Calibri", "calibri.ttf", "calibrib.ttf"), ("Arial", "arial.ttf", "arialbd.ttf")]:
        if (FONTS / regular).exists() and (FONTS / bold).exists():
            pdfmetrics.registerFont(TTFont("Slide", str(FONTS / regular)))
            pdfmetrics.registerFont(TTFont("Slide-Bold", str(FONTS / bold)))
            return "Slide", "Slide-Bold"
    return "Helvetica", "Helvetica-Bold"


REGULAR, BOLD = register_fonts()
pt = lambda emu: Emu(emu).pt
clean = lambda value: value.replace("▪", "•")


def rgb(color, default=(0, 0, 0)):
    try:
        value = color.rgb
        return (value[0] / 255, value[1] / 255, value[2] / 255)
    except (AttributeError, TypeError):
        return default


def wrap(runs, width):
    """Quebra os trechos (texto, fonte, tamanho, cor) em linhas que cabem na largura."""
    words = []
    for value, font, size, color in runs:
        for index, word in enumerate(value.split(" ")):
            words.append(((" " if index else "") + word, font, size, color))
    lines, current, used = [], [], 0.0
    for word in words:
        w = pdfmetrics.stringWidth(word[0], word[1], word[2])
        if current and used + w > width:
            lines.append(current)
            word = (word[0].lstrip(" "), *word[1:])
            w = pdfmetrics.stringWidth(word[0], word[1], word[2])
            current, used = [], 0.0
        current.append(word)
        used += w
    lines.append(current)
    return lines


def draw_text(pdf, frame, x, y, w, h, page_h, inset=(7.2, 3.6)):
    """Desenha um text frame do PowerPoint. (x, y) é o canto de cima, em pontos."""
    box_w = w - 2 * inset[0]
    laid = []  # (linha, alinhamento, tamanho, espaço depois)
    for paragraph in frame.paragraphs:
        runs = [(clean(r.text), BOLD if r.font.bold else REGULAR, r.font.size.pt if r.font.size else 18, rgb(r.font.color))
                for r in paragraph.runs if r.text]
        if not runs:
            laid.append(([], paragraph.alignment, 18, 0))
            continue
        size = max(r[2] for r in runs)
        lines = wrap(runs, box_w)
        after = paragraph.space_after.pt if paragraph.space_after else 0
        for index, line in enumerate(lines):
            laid.append((line, paragraph.alignment, size, after if index == len(lines) - 1 else 0))
    total = sum(size * LINE + after for _, _, size, after in laid)
    anchor = frame.vertical_anchor
    if anchor == MSO_ANCHOR.MIDDLE:
        top = y + (h - total) / 2
    elif anchor == MSO_ANCHOR.BOTTOM:
        top = y + h - inset[1] - total
    else:
        top = y + inset[1]
    for line, align, size, after in laid:
        width = sum(pdfmetrics.stringWidth(t, f, s) for t, f, s, _ in line)
        if align == PP_ALIGN.CENTER:
            cursor = x + (w - width) / 2
        elif align == PP_ALIGN.RIGHT:
            cursor = x + w - inset[0] - width
        else:
            cursor = x + inset[0]
        baseline = page_h - (top + size * 0.95)
        for value, font, run_size, color in line:
            pdf.setFillColorRGB(*color)
            pdf.setFont(font, run_size)
            pdf.drawString(cursor, baseline, value)
            cursor += pdfmetrics.stringWidth(value, font, run_size)
        top += size * LINE + after


def draw_shape(pdf, shape, page_h):
    x, y, w, h = pt(shape.left), pt(shape.top), pt(shape.width), pt(shape.height)
    if shape.shape_type == MSO_SHAPE_TYPE.AUTO_SHAPE:
        pdf.setFillColorRGB(*rgb(shape.fill.fore_color, (1, 1, 1)))
        kind = shape.auto_shape_type
        if kind == MSO_SHAPE.OVAL:
            pdf.ellipse(x, page_h - y - h, x + w, page_h - y, stroke=0, fill=1)
        elif kind == MSO_SHAPE.ROUNDED_RECTANGLE:
            pdf.roundRect(x, page_h - y - h, w, h, min(w, h) * 0.16, stroke=0, fill=1)
        else:
            pdf.rect(x, page_h - y - h, w, h, stroke=0, fill=1)
    if getattr(shape, "has_table", False) and shape.has_table:
        top = y
        for row in shape.table.rows:
            left, row_h = x, pt(row.height)
            for index, cell in enumerate(row.cells):
                col_w = pt(shape.table.columns[index].width)
                pdf.setFillColorRGB(*rgb(cell.fill.fore_color, (1, 1, 1)))
                pdf.setStrokeColorRGB(0.82, 0.84, 0.9)
                pdf.rect(left, page_h - top - row_h, col_w, row_h, stroke=1, fill=1)
                draw_text(pdf, cell.text_frame, left, top, col_w, row_h, page_h, inset=(8.6, 3.6))
                left += col_w
            top += row_h
    elif shape.has_text_frame and shape.text_frame.text.strip():
        draw_text(pdf, shape.text_frame, x, y, w, h, page_h)


def slides_pdf(prs, target):
    page_w, page_h = pt(prs.slide_width), pt(prs.slide_height)
    pdf = canvas.Canvas(str(target), pagesize=(page_w, page_h))
    pdf.setTitle("SmileTech Agenda IA — Grupo A")
    for slide in prs.slides:
        pdf.setFillColorRGB(1, 1, 1)
        pdf.rect(0, 0, page_w, page_h, stroke=0, fill=1)
        for shape in slide.shapes:
            draw_shape(pdf, shape, page_h)
        pdf.showPage()
    pdf.save()


def script_pdf(prs, target):
    page_w, page_h = A4
    pdf = canvas.Canvas(str(target), pagesize=A4)
    pdf.setTitle("SmileTech Agenda IA — roteiro de fala")
    margin, y = 50, page_h - 60
    pdf.setFont(BOLD, 18)
    pdf.drawString(margin, y, "SmileTech Agenda IA — roteiro de fala (8 minutos)")
    y -= 34
    for number, slide in enumerate(prs.slides, 1):
        title = next((s.text_frame.text for s in slide.shapes if s.has_text_frame and s.text_frame.text.strip()), "")
        if number == 1:
            title = "Capa"
        blocks = [[(f"Slide {number} — {title}", BOLD, 13, (0.13, 0.25, 0.6))]]
        for paragraph in slide.notes_slide.notes_text_frame.text.split("\n"):
            blocks.append([(paragraph, REGULAR, 11, (0.1, 0.1, 0.15))])
        for runs in blocks:
            for line in wrap(runs, page_w - 2 * margin):
                size = line[0][2] if line else 11
                if y < 60:
                    pdf.showPage()
                    y = page_h - 60
                cursor = margin
                for value, font, run_size, color in line:
                    pdf.setFillColorRGB(*color)
                    pdf.setFont(font, run_size)
                    pdf.drawString(cursor, y, value)
                    cursor += pdfmetrics.stringWidth(value, font, run_size)
                y -= size * 1.35
            y -= 3
        y -= 10
    pdf.save()


if __name__ == "__main__":
    presentation = Presentation(str(SOURCE))
    slides_pdf(presentation, HERE / "SmileTech-Agenda-IA.pdf")
    script_pdf(presentation, HERE / "SmileTech-Agenda-IA-roteiro.pdf")
    print(f"PDFs gerados em {HERE} ({len(presentation.slides)} slides, fonte {REGULAR})")
