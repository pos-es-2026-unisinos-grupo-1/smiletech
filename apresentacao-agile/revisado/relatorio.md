# Análise de código no JabRef 5.0

Grupo 1 · Eduardo Souza Brochado, Luiz Eduardo Gallas, Marcelo Caurrinhos Jr. e Cássio Fiuza

Unisinos · Setembro de 2026

## 1. Projeto escolhido

O JabRef é um gerenciador de referências bibliográficas para desktop, que trabalha com arquivos BibTeX e BibLaTeX. É escrito em Java e usa JavaFX na interface. Analisamos a tag v5.0, publicada em 10/03/2020.

| Item | Valor |
| --- | --- |
| Repositório | https://github.com/JabRef/jabref |
| Versão analisada | tag v5.0 (src/main/java) |
| Linguagem e licença | Java, MIT |
| Estrelas e forks | 4.766 e 3.599 |
| Commits | 24.929 na main; 14.457 até a tag v5.0 |
| Contribuidores | 344 com conta no GitHub |

Os números do GitHub foram consultados pela API em 26/09/2026 e mudam com o tempo. Escolhemos o projeto por ser orientado a objetos, ter histórico longo e muitos contribuidores, e por ser grande o bastante para ter problemas reais de manutenção.

## 2. Ferramenta e método

Usamos o drtools-metric, da suíte DR-Tools. Ele lê o código-fonte direto, sem compilar, e gera métricas de tipos, métodos, acoplamento e dependências cíclicas.

```
drtools-metric src/main/java -t  --csv > types.csv
drtools-metric src/main/java -m  --csv > methods.csv
drtools-metric src/main/java -tc --csv > type-coupling.csv
drtools-metric src/main/java -cd --csv > cyclic-dependencies.csv
drtools-metric src/main/java -s  --console > summary.txt
```

O resumo apontou 141 pacotes, 1.085 tipos, 7.339 métodos, 85.046 linhas de código (SLOC) e CYCLO total de 14.818. A execução levou 7 segundos. A mediana é de 47 SLOC por tipo e o desvio padrão é de 111. Ou seja, a maior parte das classes é pequena, e poucas são muito grandes.

O processo teve quatro passos:

- ordenar os CSVs por WMC, CYCLO, fan-in e fan-out;
- comparar os primeiros colocados com os limiares da própria ferramenta (por exemplo, WMC ruim acima de 100, CYCLO ruim acima de 10, fan-in ruim acima de 10);
- descartar casos em que o número alto tem explicação simples;
- abrir o código na tag v5.0 e discutir em grupo se era mesmo um problema.

## 3. Alvo 1 · Classe BracketedPattern

Código: https://github.com/JabRef/jabref/blob/v5.0/src/main/java/org/jabref/logic/bibtexkeypattern/BracketedPattern.java#L162-L359

| Métrica | Valor | Limiar DR-Tools |
| --- | --- | --- |
| WMC | 246 (maior do projeto) | ruim > 100 |
| SLOC | 839 (arquivo com 1.389 linhas) | ruim > 500 |
| NOM | 42 métodos | ruim > 14 |
| LCOM3 | 0,95 | regular entre 0 e 1 |
| getFieldValue | 207 linhas, CYCLO 57 | CYCLO ruim > 10 |

**Motivo da escolha.** Maior WMC do projeto e muito acima do limiar.

**O que vimos no código.** A classe gera as chaves de citação a partir de marcadores como `[auth]`, `[year]` e `[shorttitle]`. O método getFieldValue decide o que fazer com cerca de 40 comparações de texto em sequência e chama funções de autores, editores, títulos, anos, páginas, palavras-chave e instituições. Tudo fica na mesma classe. Quase todos os métodos são estáticos. Por isso o LCOM3, que mede o uso compartilhado de atributos, ficou apenas na faixa regular e não mostrou o problema. Foi a leitura do código que mostrou a mistura de responsabilidades.

```java
if (val.startsWith("auth") || val.startsWith("pureauth")) {
    ...
    if ("auth".equals(val)) {
        return firstAuthor(authString);
    } else if ("authForeIni".equals(val)) {
        return firstAuthorForenameInitials(authString);
    } else if ("authFirstFull".equals(val)) {
        return firstAuthorVonAndLast(authString);
    // ... mais variações de autor
} else if (val.startsWith("ed")) {
    // ... editores, depois título, ano, páginas e palavras-chave
```

**Impacto na manutenção.** Criar ou alterar um marcador exige mexer no mesmo método, que tem CYCLO 57. Uma mudança em marcadores de autor pode quebrar chaves que já estão em uso. Como é o ponto central dessa funcionalidade, também aumenta a chance de conflito entre contribuições.

**Proposta.** Criar um registro de marcadores (`Map<String, FieldMarker>`) e separar as funções por família: AuthorMarkers, TitleMarkers, PageMarkers e KeywordMarkers. O getFieldValue passa a só localizar e aplicar o marcador. Cada família ganha testes próprios, e um marcador novo passa a ser uma classe nova, sem editar a cadeia de if.

## 4. Alvo 2 · Método RisImporter.importDatabase

Código: https://github.com/JabRef/jabref/blob/v5.0/src/main/java/org/jabref/logic/importer/fileformat/RisImporter.java#L58-L314

| Métrica | Valor | Limiar DR-Tools |
| --- | --- | --- |
| CYCLO | 104 (2º maior do projeto) | ruim > 10 |
| LOC | 257 | ruim > 30 |
| Chamadas | 186 | ruim > 5 |

**Motivo da escolha.** O maior CYCLO do projeto é o RTFChars.transformSpecialCharacter, com 148. Ao abrir o código, vimos que é uma tabela de conversão de caracteres, sem estado. Consideramos esse caso de baixo risco e passamos para o segundo, que tem lógica de negócio.

**O que vimos no código.** O mesmo método lê o arquivo inteiro, divide as entradas, junta linhas quebradas, identifica o tipo da publicação e trata cada tag do formato RIS (TY, T1, AU, PY, SP, EP e outras). São 39 ramos de if para 58 tags diferentes, e todos usam variáveis locais compartilhadas (author, editor, startPage, dateTag, fields).

```java
String tag = entry.substring(0, 2);
String value = entry.substring(6).trim();
if ("TY".equals(tag)) {
    if ("BOOK".equals(value)) {
        type = StandardEntryType.Book;
    } else if ("JOUR".equals(value) || "MGZN".equals(value)) {
        type = StandardEntryType.Article;
    // ... mais 6 tipos
} else if ("T1".equals(tag) || "TI".equals(tag)) {
    // ... e assim por diante, 39 ramos para 58 tags
```

**Impacto na manutenção.** Com 104 caminhos independentes, cobrir todos os casos com testes é pouco viável. Mudar o tratamento de uma tag pode alterar outra, porque o estado é compartilhado. O formato RIS varia conforme a base que exporta o arquivo, então esse método precisa mudar com frequência.

**Proposta.** Extrair os passos em métodos (splitEntries, joinWrappedLines, parseEntry). Trocar a cadeia de tags por um `Map<String, TagHandler>` e o TY por um `Map<String, EntryType>`. Guardar o estado em um RisEntryBuilder. Antes de mexer, criar testes de caracterização com arquivos RIS reais, para garantir que a saída continua igual.

## 5. Alvo 3 · Acoplamento em JabRefPreferences

Código: https://github.com/JabRef/jabref/blob/v5.0/src/main/java/org/jabref/preferences/JabRefPreferences.java#L40-L112

| Métrica | Valor | Limiar DR-Tools |
| --- | --- | --- |
| Fan-in | 131 tipos dependem dela | ruim > 10 |
| Fan-out | 81 tipos referenciados | ruim > 15 |
| NOA | 237 atributos (197 constantes String) | ruim > 8 |
| NOM | 148 métodos | ruim > 14 |
| LCOM3 | 0,20 | regular entre 0 e 1 |

**Motivo da escolha.** Fan-in e fan-out altos ao mesmo tempo. Só o fan-in não bastava. A Localization tem fan-in de 334, mas fan-out de 5: é uma classe estável e muito usada, o que é esperado. O JabRefPreferences é muito usado e também depende de muita coisa.

**O que vimos no código.** A classe fica no pacote org.jabref.preferences, mas importa 17 classes de org.jabref.gui (MainTablePreferences, EntryEditorTabList, ThemeLoader e outras). No cyclic-dependencies.csv ela aparece em 7 ciclos, com Globals, JabRefMain, JabRefDesktop, EntryEditorTabList, MergeEntries, ImportTabViewModel e ThemeLoader. O LCOM3 é baixo, então o problema não é coesão. O problema é a posição da classe na arquitetura. Ela já implementa a interface PreferencesService, mas muitos clientes usam a classe concreta.

```java
import org.jabref.gui.entryeditor.EntryEditorTabList;
import org.jabref.gui.maintable.MainTablePreferences;
import org.jabref.gui.util.ThemeLoader;
// ... 17 imports de org.jabref.gui

public class JabRefPreferences implements PreferencesService {
```

**Impacto na manutenção.** Uma mudança em qualquer preferência pode afetar 131 tipos. Os ciclos impedem separar a lógica da interface: um teste de regra de negócio que precisa de preferências acaba carregando dependências da GUI.

**Proposta.** Fazer os clientes dependerem de PreferencesService, ou dos objetos menores que a própria classe já devolve (FilePreferences, ImportFormatPreferences e outros). Mover para o pacote gui o que é da interface e quebrar um ciclo por vez. Esse caso tem o maior esforço e deve ser feito em etapas.

## 6. Discussão do grupo

**Heurísticas usadas.** Comparar com os limiares da ferramenta. Procurar valores fora da curva em relação à mediana. Combinar métricas em vez de olhar uma só (fan-in com fan-out e ciclos, WMC com o CYCLO dos métodos). Descartar casos com explicação simples. Relacionar com heurísticas de projeto: responsabilidade única e God Class (Riel), Long Method e Switch Statements (Fowler), inversão de dependência e dependências acíclicas (Martin).

**Como a ferramenta ajudou.** Reduziu 1.085 tipos e 7.339 métodos a poucos candidatos em segundos, com números que dá para comparar. A ferramenta não diz se o valor alto faz sentido no contexto: foi a leitura do código que descartou o RTFChars e a Localization e que mostrou que o LCOM3 do BracketedPattern não refletia o problema.

**Prioridade que definimos.**

| Alvo | Impacto | Esforço | Prioridade |
| --- | --- | --- | --- |
| JabRefPreferences | Arquitetura inteira, 131 dependentes | Alto, em etapas | 1 |
| RisImporter.importDatabase | Importação de dados, alto risco de regressão | Baixo a médio, isolado | 2 |
| BracketedPattern | Geração de chaves | Médio | 3 |

## 7. Limites e o que mudou no projeto

A análise é estática e foi feita sobre uma versão de 2020. As refatorações são propostas e não foram aplicadas nem testadas. A coluna NBD do methods.csv trouxe valor 6 até para métodos de três linhas, como RisImporter.getName(), então não usamos essa métrica. O número de contribuidores depende de como o GitHub conta contas e e-mails.

Conferimos a main atual do JabRef. As preferências foram divididas em JabRefCliPreferences, na biblioteca e sem imports da GUI, e JabRefGuiPreferences, no módulo de interface. É a mesma direção da nossa proposta. O RisImporter continua com os mesmos 39 ramos de tag, e o BracketedPattern ainda tem cerca de 1.360 linhas.

## Referências

CHIDAMBER, S. R.; KEMERER, C. F. A metrics suite for object oriented design. IEEE Transactions on Software Engineering, v. 20, n. 6, 1994.

FOWLER, M. Refactoring: improving the design of existing code. 2. ed. Addison-Wesley, 2018.

LACERDA, G. S. drtools-metric. Disponível em: https://github.com/guilhermeslacerda/drtools-metric. Acesso em: set. 2026.

MARTIN, R. C. Clean Architecture. Prentice Hall, 2017.

MCCABE, T. J. A complexity measure. IEEE Transactions on Software Engineering, v. SE-2, n. 4, 1976.

RIEL, A. J. Object-oriented design heuristics. Addison-Wesley, 1996.

JABREF. JabRef 5.0. Disponível em: https://github.com/JabRef/jabref/tree/v5.0. Acesso em: set. 2026.
