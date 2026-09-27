# Entrega revisada · Análise de código no JabRef 5.0

Versão curta da entrega, com a identidade visual da Unisinos. A estrutura dos slides segue o guia de apresentações Syonet: título em caixa alta, texto com espaçamento 1,15, números em destaque e passos numerados.

## Arquivos

| Arquivo | Conteúdo |
| --- | --- |
| `saida/Apresentacao_JabRef_Grupo_1.pptx` e `.pdf` | 10 slides, com notas de fala em cada um |
| `saida/Relatorio_JabRef_Grupo_1.docx` e `.pdf` | Relatório de apoio, 5 páginas |
| `saida/Roteiro_Video_Grupo_1.docx` | Roteiro do vídeo de cerca de 7 minutos |
| `relatorio.md` e `roteiro-video.md` | Texto editável dos dois documentos |
| `gerar_entrega.py` | Gera tudo em `saida/`. O texto dos slides fica na lista `SLIDES` |
| `assets/` | Fundos e símbolo retirados do modelo institucional e dos logos oficiais da Unisinos |

Para gerar de novo:

```bash
pip install python-pptx python-docx
python gerar_entrega.py
```

O PDF depende do LibreOffice. Sem ele, só saem o pptx e os docx. O script falha se encontrar travessão ou meia-risca nos textos.

## O que mudou em relação à versão anterior

Todos os números foram conferidos nos CSVs de `../metricas_drtools/` e no código da tag v5.0. Os dados do GitHub foram consultados pela API em 26/09/2026.

- **Dados do GitHub.** Antes: 3.900 estrelas, 40.000 commits e 500 contribuidores. Agora: 4.766 estrelas, 24.929 commits na main (14.457 até a v5.0) e 344 contribuidores com conta.
- **Trechos de código.** Os da versão anterior eram exemplos inventados, e um deles nem compilaria (usava `line` sem declarar). Agora são trechos reais, com links para as linhas.
- **LCOM3 do BracketedPattern.** Antes o 0,95 era chamado de "falta severa de coesão". Na escala do DR-Tools, esse valor é regular (ruim só acima de 1). O problema real está no getFieldValue, com CYCLO 57.
- **NBD do RisImporter.** O valor 6 não foi usado. A coluna mostra 6 até em getName(), que tem 3 linhas.
- **RisImporter como 1º em CYCLO.** Não é o primeiro. O primeiro é o RTFChars, com 148, e agora a apresentação explica por que ele foi descartado.
- **Ciclos do JabRefPreferences.** Antes citava o BasePanel, que não aparece em ciclo com essa classe. Os 7 ciclos reais estão listados no relatório.
- **Proposta para as preferências.** A versão anterior propunha criar interfaces segregadas, mas a classe já implementa PreferencesService. A proposta agora é fazer os clientes usarem essa interface e quebrar os ciclos com a GUI.
- **Sokrates.** Foi retirado. Não há nenhum resultado dele na pasta.
- **Tamanho.** Continua com 10 slides, mas com menos texto por slide. Agora abre com um slide de contexto sobre o que é o JabRef. Foi incluída uma seção de limites e do que mudou na main atual do JabRef.

## Antes de entregar

- Confirmar os nomes do grupo e o nome da disciplina no rodapé (`RODAPE` e `GRUPO` no script).
- Revisar os textos. Os números foram conferidos, mas a responsabilidade pela entrega é do grupo.
