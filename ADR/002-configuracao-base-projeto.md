# ADR 002: Configuração da Base do Projeto, Monorepo com NPM Workspaces e Padronização do Linter

## Status
**Aceito** (Essencial para produtividade, onboarding de desenvolvedores e consistência do código)

## Contexto
O ecossistema do SmileTech é composto por um backend em **NestJS 11** com **Prisma ORM** e um frontend em **React 19** com **Vite**. Durante a estruturação inicial da base do projeto e da conteinerização com o **VS Code Dev Containers**, identificamos os seguintes pontos de atrito no fluxo de desenvolvimento:

1. **Fragmentação de Comandos**: A necessidade de acessar os diretórios `backend/` e `frontend/` individualmente para rodar `npm install`, iniciar servidores de desenvolvimento (`npm run start:dev` e `npm run dev`) e executar builds de produção.
2. **Criação de Conexões Supabase e Travamentos**: A inicialização síncrona do cliente Supabase (`createClient`) com variáveis de ambiente ausentes gerava exceções fatais que quebravam a aplicação frontend antes de renderizar (gerando uma tela em branco). Isso ocorreu porque o Vite rodava no subdiretório `frontend/` e não carregava as variáveis do `.env` na raiz do projeto.
3. **Bloqueio de Porta no Dev Container**: O servidor de desenvolvimento padrão do Vite escutava apenas na interface de loopback (`127.0.0.1`) do container, impedindo o redirecionamento de portas e acesso externo através do navegador do host.
4. **Erros de Linter e Tipagem Suja**: Presença de erros de tipagem implícita `any` no backend (estratégias de autenticação e decorators de parâmetros) e no frontend, além de re-renderizações desnecessárias por chamadas de `setState` síncronas em blocos de `useEffect`.

## Decisão
Para mitigar os problemas acima e simplificar a infraestrutura, tomamos as seguintes decisões de arquitetura e configuração:

1. **Adoção de NPM Workspaces**:
   * Estabelecido um monorepo gerenciado na raiz do projeto contendo um arquivo [package.json](file:///home/cassiofiuza/Projetos/smiletech/package.json) com a chave `"workspaces": ["backend", "frontend"]`.
   * Adição da dependência `concurrently` na raiz para rodar processos simultâneos.
   * Criação de scripts unificados de execução na raiz:
     * `npm run dev`: Executa simultaneamente as duas aplicações com tags coloridas no console.
     * `npm run dev:backend` / `npm run dev:frontend`: Inicia individualmente os servidores de desenvolvimento.
     * `npm run build`: Executa o build sequencial de produção em ambos os workspaces.
     * `npm run lint`: Executa a validação estrita do ESLint em ambos os projetos.

2. **Ajuste de Variáveis de Ambiente e Host no Vite**:
   * Adição da propriedade `envDir: '../'` no [vite.config.ts](file:///home/cassiofiuza/Projetos/smiletech/frontend/vite.config.ts) do frontend, apontando para o arquivo `.env` localizado na raiz do monorepo e fornecendo as chaves do Supabase na inicialização.
   * Modificação do script `"dev"` em `frontend/package.json` para rodar `vite --host`, escutando na interface `0.0.0.0` para permitir redirecionamento do Dev Container para o navegador físico.

3. **Validação Estrita e Refatoração no ESLint**:
   * Substituição de tipos `any` por tipos fortes (ex: `Record<string, unknown>`, `Session` do `@supabase/supabase-js` e interfaces customizadas como `SupabaseJwtPayload`).
   * Substituição de re-renderização em `useEffect` por propriedades derivadas calculadas diretamente no render body para a variável `supabaseConfigured`, corrigindo a regra `react-hooks/set-state-in-effect`.
   * Correção de expressões TSX utilizando conversão booleana `{!!apiResult && ...}` para permitir checagem estrita de tipos `unknown`.
   * Remoção de todos os comentários não-essenciais e óbvios das regras de negócio, conforme as diretrizes de código limpo.

4. **Identidade Visual Temática**:
   * Configuração de uma paleta de cores voltada ao segmento médico/odontológico em [index.css](file:///home/cassiofiuza/Projetos/smiletech/frontend/src/index.css), adotando o **Azul Petróleo** como tom principal (`--primary: 190 90% 40%`) e um tema escuro suavizado com matiz azulada (`--background: 200 30% 6%`).

---

## Consequências
* **Onboarding Simplificado**: Novo desenvolvedor precisa apenas clonar o projeto e rodar `npm install` e `npm run dev` na raiz para ter a infraestrutura local inteira ativa.
* **Ambiente Isento de Avisos (Linter Clean)**: O pipeline de CI e lint local roda com 100% de sucesso (status `0`), reduzindo a margem para bugs sintáticos.
* **Melhor Manutenibilidade**: Um único arquivo de variáveis de ambiente `.env` na raiz controla as configurações de ambos os subprojetos para desenvolvimento local.
* **Layout Fluido e Coerente**: Estética do painel inicial condizente com a proposta de valor clínica/estética do produto.
