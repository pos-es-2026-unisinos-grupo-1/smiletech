# Plano 062 — Apresentação em PDF e threat model nas 7 camadas do MAESTRO

- **Issue:** #62
- **Branch:** `docs/62-threat-model-maestro-e-pdf`
- **Aprovação:** pedido direto de Eduardo Brochado em 07/12/2026 ("transfere o power point pra PDF"; os 7 pilares vieram de uma pesquisa dele, que apontou o MAESTRO).

## Objetivo

1. Ter a apresentação em PDF, porque o grupo não tem PowerPoint.
2. Trocar a coluna de "pilares aproximados" do threat model por uma lista com nome e fonte: as 7 camadas do MAESTRO (Cloud Security Alliance).

## Passos

1. `docs/apresentacao/pptx_para_pdf.py`: lê o `.pptx` e desenha cada slide num PDF com `reportlab` (retângulos, elipses, textos e tabelas, que são as únicas formas usadas). Gera também um PDF com o roteiro de fala, a partir das notas do apresentador.
2. Conferir o PDF olhando as páginas como imagem.
3. Reescrever `docs/threat-model.md` com uma linha por camada do MAESTRO, mantendo só controles que existem no código.
4. Atualizar o slide de segurança e o `ADLC-REPORT.md`.

## Dependências novas

Nenhuma no projeto. O script usa `python-pptx` e `reportlab`, já usados para gerar os slides; não entram no `app/`.

## Verificação

- Os dois PDFs abrem e têm 11 páginas de slides.
- `npm run typecheck -w app`, `npm run test:cov -w app` e `npm run bdd -w app` continuam passando (nenhum código do `app/` muda).

## Desvios

- O enunciado não nomeia os 7 pilares (conferido no PDF do enunciado: aparecem só como "7 pilares"). A escolha do MAESTRO é do grupo e está avisada no topo do threat model.
