# PRD - Documento de Requisitos do Produto: Autenticação, Segurança e Gestão de Usuários (UC_001, UC_002, UC_003, UC_024)

Este documento descreve os requisitos funcionais, regras de negócio e o roteiro de testes de aceitação para os módulos de Autenticação, Segurança e Gestão de Usuários do **SmileTech**. A autenticação é realizada localmente por meio de JSON Web Tokens (JWT), e a gestão de usuários é realizada sob o isolamento de clinica (multi-tenant) e regras de controle de acesso (RBAC).

---

## 1. Escopo e Regras de Negócio

### UC_001 – Realizar Login
* **Objetivo:** Autenticar um usuário cadastrado no sistema, gerando um token JWT de sessão.
* **Regras Globais:**
  * **RG_01:** Usuário deve fornecer e-mail e senha cadastrados.
  * **RG_02 (Inatividade):** Usuários marcados como `active = false` não podem logar (FE_04).
  * **RG_03 (Bloqueio Temporário):** Se houver 5 tentativas falhas de login nos últimos 30 minutos para um determinado e-mail, a conta será bloqueada temporariamente (FE_02/FE_03). O bloqueio dura 30 minutos a partir do último erro ou até a liberação manual pelo administrador.
  * **RG_04 (Auditoria):** Cada tentativa de login (sucesso ou falha) deve ser registrada.

### UC_002 – Realizar Logout
* **Objetivo:** Encerrar a sessão do usuário logado.
* **Comportamento:** O frontend descarta o token JWT local e redireciona o usuário para a página `/login` do TanStack Router.

### UC_003 – Recuperar Senha
* **Objetivo:** Permitir ao usuário redefinir sua senha caso a tenha esquecido.
* **Regras:**
  * Solicitação envia um token único com validade de 1 hora.
  * Por segurança, a API retorna uma mensagem de sucesso genérica mesmo se o e-mail não existir (FA_01).
  * A redefinição de senha exige que a nova senha possua no mínimo 8 caracteres, contendo pelo menos uma letra e um número (FE_02).

### UC_024 – Gerenciar Usuários
* **Objetivo:** Permitir ao Administrador da clínica gerenciar de forma completa (listar, criar, atualizar e ativar/desativar) as contas dos usuários pertencentes à sua clínica.
* **Regras:**
  * **RG_01 (Isolamento Multi-tenant):** Toda operação de listagem, criação, edição e desativação é obrigatoriamente filtrada e isolada pelo `clinicId` do Administrador logado.
  * **RG_02 (Perfil Inativo na Criação):** Novos usuários criados iniciam obrigatoriamente com o status `active = false` (pendente).
  * **RG_03 (E-mail de Boas-vindas):** O cadastro de um usuário gera uma senha temporária segura, cria um token de ativação na tabela `PasswordRecoveryToken` válido por 24 horas e dispara um e-mail de boas-vindas com o link de ativação.
  * **RG_04 (Bloqueio de Auto-desativação):** O Administrador logado não pode desativar seu próprio cadastro (`currentUserId !== id`), prevenindo a perda total de acesso (lockout) da clínica.
  * **RG_05 (Permissão de Edição):** Usuários comuns (Dentistas/Recepcionistas) só podem alterar seu próprio nome. O cargo (`role`) e o status ativo de qualquer usuário só podem ser modificados por Administradores.

---

## 2. Roteiro de Testes de Aceitação (UAT)

Para validar a correta implementação visual e lógica no navegador, utilize o seguinte roteiro:

### Cenário 1: Login bem-sucedido (UC_001 - Fluxo Principal)
1. Abra o navegador em `http://localhost:5173/login` (ou acesse `http://localhost:5173/` e observe o redirecionamento automático do Guard para `/login`).
2. A tela de Login deve ser exibida com visual moderno e de alta fidelidade.
3. Insira o e-mail de um usuário ativo (ex: `dentista@smiletech.com`) e a senha correta (ex: `Senha123`).
4. Clique em "Entrar".
5. **Resultado esperado:** O login ocorre instantaneamente, o token JWT é guardado no armazenamento do navegador e você é redirecionado para a rota `/dashboard`.

### Cenário 2: Erro de credenciais inválidas (UC_001 - FE_01)
1. Na rota `/login`, insira um e-mail válido, mas uma senha incorreta.
2. Clique em "Entrar".
3. **Resultado esperado:** O sistema exibe a mensagem amigável: `"E-mail ou senha incorretos."`
4. O campo correspondente deve indicar o erro visualmente.

### Cenário 3: Bloqueio automático por tentativas excessivas (UC_001 - FE_02)
1. Na rota `/login`, insira uma senha errada para o e-mail cadastrado 5 vezes seguidas.
2. Na 5ª tentativa, clique em "Entrar".
3. **Resultado esperado:** O sistema bloqueia a conta e exibe a mensagem de erro específica: `"Conta bloqueada por excesso de tentativas. Contate o administrador da clínica."`
4. Tentativas subsequentes de login para esta conta, mesmo com a senha correta, devem retornar que a conta está bloqueada (FE_03).

### Cenário 4: Usuário inativo (UC_001 - FE_04)
1. Tente logar com um e-mail de um usuário configurado como inativo (`active = false`).
2. Clique em "Entrar".
3. **Resultado esperado:** O sistema impede o login e exibe a mensagem: `"Conta desativada. Contate o administrador da clínica."`

### Cenário 5: Logout de sessão (UC_002)
1. Estando logado em `/dashboard`, clique no botão "Fazer Logout (UC_002)".
2. **Resultado esperado:** A sessão é limpa no navegador (remoção do token), e você é redirecionado imediatamente de volta para a rota `/login`. 
3. Tente acessar a rota interna `/dashboard` diretamente digitando a URL na barra de endereço. O Guard do roteador deve interceptar a ação e redirecionar você para `/login`.

### Cenário 6: Recuperação de Senha - Fluxo de Envio (UC_003 - Fluxo Principal)
1. Na rota `/login`, clique no link "Esqueceu a senha?" (redireciona para `/forgot-password`).
2. Insira um e-mail.
3. Clique em "Enviar instruções".
4. **Resultado esperado:** O sistema exibe a mensagem genérica: `"Se o e-mail estiver cadastrado, as instruções de redefinição foram enviadas."`
5. No modo de simulação local, o botão **Redefinir Senha Usando Token** aparecerá para facilitar o teste.

### Cenário 7: Recuperação de Senha - Alteração (UC_003 - Fluxo de Redefinição)
1. Clique no botão de simulação para acessar a rota `/reset-password?token=SEU_TOKEN`.
2. Insira uma senha fraca (ex: `12345` ou `apenasletras`).
3. Clique em "Salvar Nova Senha".
4. **Resultado esperado:** O sistema exibe a mensagem de erro: `"A senha deve ter no mínimo 8 caracteres e conter pelo menos uma letra e um número."` (FE_02).
5. Insira uma nova senha válida (ex: `NovaSenha123`), confirme a senha e clique em "Salvar Nova Senha".
6. **Resultado esperado:** O sistema exibe `"Senha Alterada!"` e redireciona de volta para `/login`.
7. Faça o login com a nova senha para confirmar que a alteração foi persistida no banco e que o login funciona normalmente na rota `/dashboard`.

### Cenário 8: Listagem de Usuários da Clínica (UC_024 - Variante "listar")
1. Logado como Administrador, navegue até a tela de Gestão de Usuários (ex: `http://localhost:5173/dashboard/users`).
2. **Resultado esperado:** A tela carrega a tabela exibindo todos os usuários vinculados à sua clínica contendo Nome, E-mail, Papel/Função e Status. Usuários criados recentemente exibem status "Pendente" com animação indicativa. O usuário atual logado exibe a tag `(Você)`.

### Cenário 9: Criação de Usuário (UC_024 - Variante "inserir")
1. Na tela de Gestão de Usuários, clique em "Novo Usuário".
2. Preencha o formulário informando Nome, E-mail (não utilizado) e selecione a Função (Dentista, Recepcionista ou Administrador).
3. Clique em "Criar Usuário".
4. **Resultado esperado:** O usuário é inserido no banco com status `active = false` e a tabela atualiza adicionando o novo registro. Um aviso de sucesso informa que o e-mail com as instruções de definição de senha foi disparado.

### Cenário 10: Recebimento do Convite e Ativação do Novo Usuário
1. Acesse o painel de visualização de e-mails locais do Mailpit em `http://localhost:8025`.
2. Localize o e-mail de boas-vindas enviado para o endereço cadastrado no cenário 9.
3. Copie o token ou clique no link fornecido na mensagem.
4. Acesse a rota de redefinição utilizando o token obtido. Defina uma senha de acesso válida.
5. **Resultado esperado:** O sistema redefine a senha, marca o usuário como `active = true` e permite o login do novo usuário com a senha cadastrada.

### Cenário 11: Edição de Usuário (UC_024 - Variante "alterar")
1. Na lista de usuários, clique no botão de edição (ícone de lápis) correspondente a um dos membros.
2. Modifique o Nome ou mude sua Função. Observe que o campo E-mail está desabilitado para edição.
3. Confirme as alterações.
4. **Resultado esperado:** Os dados atualizados aparecem instantaneamente na listagem. Se você modificou a função, o badge com o papel do usuário exibe a nova cor e descrição correspondentes.

### Cenário 12: Prevenção de Auto-desativação (UC_024 - Variante "desativar" / FE_02)
1. Na listagem de usuários, identifique a linha correspondente ao usuário administrador logado (marcado com a tag `(Você)`).
2. **Resultado esperado:** O botão de alternância de status ativo/inativo (ícone de Power) para o usuário administrador logado deve estar desabilitado (opacidade reduzida e cursor não permitido).
3. Se houver tentativa de contornar a interface e fazer a requisição direta de desativação ao backend para o próprio ID, a API deve recusar a operação e retornar erro `BadRequestException` com a mensagem `"Não é possível desativar sua própria conta."`.

### Cenário 13: Desativação de Outro Usuário (UC_024 - Variante "desativar" / Fluxo Principal)
1. Na listagem de usuários, clique no botão de Power de outro usuário ativo.
2. No modal de confirmação, clique em "Desativar".
3. **Resultado esperado:** O status do usuário é atualizado na listagem para "Pendente" ou "Inativo", e caso ele tente realizar login, o acesso será negado (Cenário 4).

