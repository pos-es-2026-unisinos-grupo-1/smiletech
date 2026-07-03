# ADR 004 - Cadastro e Gestão de Usuários (UC_024)

## Status
Aprovado

## Contexto
O sistema SmileTech requer a capacidade de gerenciar os profissionais de saúde (Dentistas), recepcionistas e administradores que operam nas clínicas odontológicas. É fundamental garantir a segurança, regras estritas de permissões (RBAC) e o isolamento completo de dados (Multi-tenancy por clínica) para que os dados de uma clínica não sejam visíveis ou modificáveis por usuários de outras clínicas.

Anteriormente, o caso de uso `UC_024` previa a criação de usuários diretamente integrada ao Supabase Auth. Contudo, em consonância com a decisão tomada no [ADR 003](file:///home/cassiofiuza/Projetos/smiletech/ADR/003-arquitetura-autenticacao-e-seguranca.md) de adotar autenticação local via JWT com banco de dados próprio, a gestão de usuários precisou ser reformulada para operar de forma 100% autônoma e segura no ecossistema local do NestJS e React.

## Decisão
Decidimos implementar o fluxo de cadastro e gestão de usuários (UC_024) integrado à autenticação local e ao banco de dados do projeto:

1. **Isolamento Multi-tenant Obrigatório:**
   Todo usuário possui um campo `clinicId` obrigatório associado ao seu cadastro. As requisições de listagem (`GET /users`), criação (`POST /users`), edição (`PUT /users/:id`) e alternância de status ativo/inativo (`PATCH /users/:id/toggle`) no backend utilizam o `clinicId` extraído do token JWT do usuário logado (via decorator `@GetUser('clinicId')`), garantindo o isolamento total de dados entre diferentes clínicas.

2. **Fluxo de Criação Inativa e Convite por E-mail:**
   Para garantir que senhas não trafeguem em texto limpo criadas por terceiros, adotamos o seguinte fluxo de convite:
   * O Administrador insere apenas `email`, `name` e `role` do novo usuário.
   * O usuário é persistido no banco de dados com `active = false` (novos usuários iniciam inativos).
   * Uma senha temporária aleatória e segura é gerada via `crypto.randomBytes(16).toString('hex') + 'A1'` e seu hash (`pbkdf2`) é salvo no campo `passwordHash`.
   * Um token de ativação/configuração é gerado e salvo na tabela `PasswordRecoveryToken` com expiração de **24 horas** (ao contrário do fluxo de recuperação de senha comum que expira em 1 hora).
   * Um e-mail de boas-vindas contendo o token de configuração é enviado via `MailService`.

3. **Integração SMTP com Mailpit:**
   No ambiente de desenvolvimento local e em Dev Containers, configuramos o envio de e-mails para conectar diretamente ao serviço **Mailpit** rodando como container auxiliar no Docker Compose. O Mailpit captura as mensagens SMTP, permitindo aos desenvolvedores inspecionarem o e-mail de boas-vindas e obterem o token de ativação facilmente através do painel Web do Mailpit na porta `8025`.

4. **Níveis de Acesso (RBAC) e Guarda de Rotas:**
   * Apenas administradores (`role === 'ADMIN'`) podem listar todos os usuários da clínica, convidar novos membros ou desativá-los. Isso é garantido no NestJS pelo guard `@UseGuards(AdminRoleGuard)`.
   * Qualquer usuário autenticado pode atualizar seu próprio perfil (`name`), mas a alteração de perfil de terceiros ou alteração de cargo (`role`) é permitida apenas para o Administrador da clínica.

5. **Prevenção de Lockout (Bloqueio de Auto-desativação):**
   Para evitar que o único administrador de uma clínica desative sua própria conta acidentalmente e cause um travamento de acesso permanente (lockout), adicionamos uma trava lógica:
   * **No Backend:** O método `toggleActive` lança uma exceção `BadRequestException` se o `currentUserId` for igual ao `id` do usuário que está sendo desativado.
   * **No Frontend:** O botão de desativação na tabela de gestão de usuários é desabilitado visualmente para a conta correspondente ao usuário logado, e o modal de confirmação exibe um bloqueio explícito.

---

## Consequências

### Pontos Positivos
* **Segurança na Origem:** O usuário recém-criado define sua própria senha de forma privada ao acessar o link do e-mail.
* **Prevenção de Erros Humanos:** A restrição de autodesativação garante a resiliência administrativa do sistema.
* **Isolamento de Dados Garantido:** Toda busca e mutação de usuários é fortemente tipada e escopada ao `clinicId` da sessão ativa, blindando o multi-tenant.
* **Simulação Realista em Dev:** O uso do Mailpit evita o disparo de e-mails reais para os usuários durante os testes de desenvolvimento e agiliza a captura dos tokens de ativação.

### Pontos Negativos / Desafios
* **Complexidade do Fluxo de Primeiro Acesso:** A conta do usuário permanece pendente de ativação até que ele abra a interface de e-mail e redefina a senha, o que introduz etapas adicionais de UX em comparação a uma criação direta com senha pré-definida.
* **Poluição da Tabela de Tokens:** Tokens gerados e não utilizados expiram em 24h, exigindo rotinas futuras de limpeza (jobs ou triggers no banco de dados).
