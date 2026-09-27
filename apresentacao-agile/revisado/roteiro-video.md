# Roteiro do vídeo · Grupo 1

Tempo alvo: 7 minutos. A divisão de falas é uma sugestão e pode ser trocada.

Antes de gravar, deixar abertas estas abas, todas na tag v5.0:

1. Repositório: https://github.com/JabRef/jabref/tree/v5.0
2. BracketedPattern, método getFieldValue: https://github.com/JabRef/jabref/blob/v5.0/src/main/java/org/jabref/logic/bibtexkeypattern/BracketedPattern.java#L162-L359
3. RisImporter, método importDatabase: https://github.com/JabRef/jabref/blob/v5.0/src/main/java/org/jabref/logic/importer/fileformat/RisImporter.java#L58-L314
4. JabRefPreferences, imports e declaração: https://github.com/JabRef/jabref/blob/v5.0/src/main/java/org/jabref/preferences/JabRefPreferences.java#L40-L112
5. Pasta `metricas_drtools/` aberta no editor ou planilha, com `types.csv` e `methods.csv` ordenados.

Gravar em 1080p. Com o link aberto, o GitHub já destaca as linhas; basta rolar devagar.

## Eduardo · abertura, contexto e projeto (slides 1 a 3, ~1 min 30 s)

"Nosso grupo analisou o JabRef. Para quem não conhece: é um gerenciador de referências bibliográficas, gratuito e de código aberto. Quem escreve artigo ou TCC em LaTeX usa bastante. Ele faz três coisas: coleta referências, importando arquivos ou buscando por DOI, ISBN e em bases como arXiv e Crossref; organiza tudo em um arquivo .bib, com grupos e PDFs vinculados; e gera a chave de citação para usar no texto. Os três pontos que vamos mostrar estão nessas funções: a chave de citação, a importação de arquivos RIS e as preferências do sistema."

Trocar para o slide 3.

"Usamos a versão 5.0, de março de 2020, que é a tag que está no repositório público do GitHub. O projeto tem licença MIT, perto de 4.800 estrelas, mais de 24 mil commits na main e mais de 300 contribuidores com conta no GitHub. Escolhemos o JabRef porque é orientado a objetos, tem histórico longo e é grande o bastante para aparecerem problemas reais: são 85 mil linhas de código e 1.085 tipos."

Mostrar a aba do repositório na tag v5.0 por alguns segundos.

## Luiz · como usamos o DR-Tools (slide 4, ~1 min)

"A ferramenta foi o DR-Tools, o drtools-metric. Ele lê os arquivos .java direto, sem compilar. Rodamos cinco relatórios: tipos, métodos, acoplamento entre tipos, dependências cíclicas e o resumo. Levou 7 segundos. Depois ordenamos os CSVs por WMC, CYCLO e fan-in e comparamos com os limiares que a própria ferramenta publica. Por exemplo, WMC acima de 100 e CYCLO acima de 10 são considerados ruins. A mediana é de 47 linhas por tipo, mas alguns passam de 800. A ferramenta mostrou onde olhar. A decisão de que era problema veio da leitura do código."

Mostrar rapidamente `types.csv` ordenado por WMC.

## Marcelo · alvo 1 e alvo 2 (slides 5 e 6, ~2 min)

"O primeiro alvo é a classe BracketedPattern, que gera as chaves de citação. Ela tem o maior WMC do projeto, 246. O LCOM3 deu 0,95, que a ferramenta classifica como regular. No código entendemos o motivo: quase todos os métodos são estáticos, então a métrica de coesão não mostra o problema inteiro. O problema aparece no getFieldValue. São 207 linhas e cerca de 40 comparações de texto em sequência para decidir se o marcador é de autor, editor, título, ano, página ou palavra-chave. Para criar um marcador novo, é preciso mexer nesse mesmo método, com CYCLO 57. A proposta é ter um registro de marcadores e uma classe por família, testada separadamente."

Mostrar a aba 2, rolando pela cadeia de else if.

"O segundo alvo é um método, o importDatabase do RisImporter. É o segundo maior CYCLO do projeto, 104, em 257 linhas. O primeiro lugar era uma tabela de conversão de caracteres do RTFChars, que descartamos porque é só um mapeamento e tem pouco risco. No RisImporter o mesmo método lê o arquivo, junta linhas quebradas e trata cada tag do formato RIS, em 39 ramos de if para 58 tags, com variáveis locais compartilhadas. Com 104 caminhos, fica muito difícil testar tudo, e mexer em uma tag pode afetar outra. A proposta é extrair métodos, usar um mapa de tag para tratador e guardar o estado em um objeto de construção da entrada."

Mostrar a aba 3, primeiro o início do método e depois a sequência de tags.

## Cássio · alvo 3, discussão e limites (slides 7 a 10, ~2 min)

"O terceiro alvo é de acoplamento: JabRefPreferences. São 131 tipos que dependem dela, e ela depende de 81. A classe aparece em 7 ciclos no relatório de dependências e importa 17 classes da interface gráfica, mesmo estando fora do pacote gui. Aqui o LCOM3 é baixo, 0,20. Então não é falta de coesão, é o lugar que a classe ocupa na arquitetura. Não bastou olhar fan-in: a Localization tem 334, mas quase não depende de ninguém, e por isso não consideramos problema. O impacto é que qualquer mudança em preferência pode afetar mais de cem classes, e a lógica fica presa à GUI. A proposta é os clientes usarem a interface PreferencesService, que já existe, e separar o que é da GUI."

Mostrar a aba 4, com os imports de org.jabref.gui e a linha 112.

"Na discussão, colocamos o JabRefPreferences em primeiro lugar pelo impacto, mesmo sendo o maior esforço. O RisImporter vem logo depois, porque é isolado e dá para proteger com testes antes de refatorar. Também conferimos a main atual do JabRef: as preferências já foram divididas em uma parte de lógica e outra de GUI, na mesma direção do nosso diagnóstico. Já o RisImporter continua com os mesmos 39 ramos. Como limite, a análise é estática, e a coluna NBD do relatório mostrou valores estranhos, então não usamos essa coluna. Obrigado."

## Perguntas prováveis

- **Por que não o primeiro lugar em CYCLO?** O RTFChars.transformSpecialCharacter só converte faixas de caracteres. É complexo pela métrica, mas não tem estado nem regra de negócio. O RisImporter tem as duas coisas.
- **LCOM3 de 0,95 não é falta de coesão?** Na escala do DR-Tools, 0,95 é regular. Numa classe com métodos estáticos, esse valor diz pouco. O problema que confirmamos foi a concentração de responsabilidades no getFieldValue.
- **Fan-in alto é sempre ruim?** Não. Uma classe estável, como a Localization, pode ser muito usada. O problema é quando fan-in e fan-out são altos ao mesmo tempo e a classe aparece em ciclos.
- **Vocês aplicaram as refatorações?** Não. São propostas, feitas a partir da leitura do código da v5.0. Aplicar exigiria testes de regressão antes.
- **A ferramenta substitui a revisão?** Não. Ela reduziu 1.085 tipos a poucos candidatos. A confirmação foi feita no código.
