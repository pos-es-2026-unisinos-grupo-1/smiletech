# PRD - Documento de Requisitos do Produto: Autenticação e Segurança (UC_001, UC_002, UC_003)

Este documento descreve os requisitos funcionais, regras de negócio e o roteiro de testes de aceitação para o módulo de Autenticação e Segurança do **SmileTech**. A autenticação é realizada localmente por meio de JSON Web Tokens (JWT) e o roteamento é gerenciado declarativamente através do **TanStack Router**.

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
