# PRD - Documento de Requisitos do Produto: Módulos do SmileTech (MVP)

Este documento descreve os requisitos funcionais, regras de negócio e o roteiro de testes de aceitação para os módulos do **SmileTech** (Autenticação, Segurança, Gestão de Usuários e Gestão de Pacientes). A autenticação é realizada localmente por meio de JSON Web Tokens (JWT), e todas as demais operações (usuários, pacientes, anamnese e documentos) são executadas sob isolamento de clínica (multi-tenant) e regras de controle de acesso (RBAC).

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
* **Objetivo:** Permitir ao Administrador da clínica gerenciar de forma completa (listar, criar, atualizar e ativar/desativar) as contas dos usuários pertencentes à sua clínica ou sob sua alçada administrativa.
* **Regras:**
  * **RG_01 (Isolamento Multi-tenant e Múltiplas Clínicas):** Toda operação de listagem de usuários exibe os usuários vinculados à clínica ativa no momento. Os administradores podem associar os usuários a uma ou mais clínicas ativas.
  * **RG_02 (Perfil Inativo na Criação):** Novos usuários criados iniciam obrigatoriamente com o status `active = false` (pendente).
  * **RG_03 (E-mail de Boas-vindas):** O cadastro de um usuário gera uma senha temporária segura, cria um token de ativação na tabela `PasswordRecoveryToken` válido por 24 horas e dispara um e-mail de boas-vindas com o link de ativação.
  * **RG_04 (Bloqueio de Auto-desativação):** O Administrador logado não pode desativar seu próprio cadastro (`currentUserId !== id`), prevenindo a perda total de acesso (lockout) da clínica.
  * **RG_05 (Permissão de Edição):** Usuários comuns (Dentistas/Recepcionistas) só podem alterar seu próprio nome. O cargo (`role`), o status ativo e as clínicas associadas de qualquer usuário só podem ser modificados por Administradores.
  * **RG_06 (Associação Obrigatória de Clínicas):** Todo usuário novo ou atualizado deve obrigatoriamente estar associado a pelo menos uma clínica ativa no sistema.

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
2. Preencha o formulário informando Nome, E-mail (não utilizado), selecione a Função (Dentista, Recepcionista ou Administrador) e selecione uma ou mais Clínicas ativas às quais o usuário será associado.
3. Clique em "Criar Usuário".
4. **Resultado esperado:** O usuário é inserido no banco com status `active = false` vinculado às clínicas selecionadas, e a tabela atualiza adicionando o novo registro. Um aviso de sucesso informa que o e-mail com as instruções de definição de senha foi disparado.

### Cenário 10: Recebimento do Convite e Ativação do Novo Usuário
1. Acesse o painel de visualização de e-mails locais do Mailpit em `http://localhost:8025`.
2. Localize o e-mail de boas-vindas enviado para o endereço cadastrado no cenário 9.
3. Copie o token ou clique no link fornecido na mensagem.
4. Acesse a rota de redefinição utilizando o token obtido. Defina uma senha de acesso válida.
5. **Resultado esperado:** O sistema redefine a senha, marca o usuário como `active = true` e permite o login do novo usuário com a senha cadastrada.

### Cenário 11: Edição de Usuário (UC_024 - Variante "alterar")
1. Na lista de usuários, clique no botão de edição (ícone de lápis) correspondente a um dos membros.
2. Modifique o Nome, altere sua Função ou modifique a associação de suas Clínicas (adicionando ou removendo de clínicas). Observe que o campo E-mail está desabilitado para edição.
3. Confirme as alterações.
4. **Resultado esperado:** Os dados atualizados aparecem instantaneamente na listagem. Se você modificou a função ou os acessos de clínica, as atualizações são aplicadas imediatamente.

### Cenário 12: Prevenção de Auto-desativação (UC_024 - Variante "desativar" / FE_02)
1. Na listagem de usuários, identifique a linha correspondente ao usuário administrador logado (marcado com a tag `(Você)`).
2. **Resultado esperado:** O botão de alternância de status ativo/inativo (ícone de Power) para o usuário administrador logado deve estar desabilitado (opacidade reduzida e cursor não permitido).
3. Se houver tentativa de contornar a interface e fazer a requisição direta de desativação ao backend para o próprio ID, a API deve recusar a operação e retornar erro `BadRequestException` com a mensagem `"Não é possível desativar sua própria conta."`.

### Cenário 13: Desativação de Outro Usuário (UC_024 - Variante "desativar" / Fluxo Principal)
1. Na listagem de usuários, clique no botão de Power de outro usuário ativo.
2. No modal de confirmação, clique em "Desativar".
3. **Resultado esperado:** O status do usuário é atualizado na listagem para "Pendente" ou "Inativo", e caso ele tente realizar login, o acesso será negado (Cenário 4).

---

## 3. Gestão de Pacientes (UC_004, UC_005, UC_006)

Este módulo trata do ciclo de vida dos dados cadastrais dos pacientes, do upload e histórico de fichas de anamnese, e do gerenciamento de arquivos de exames e radiografias vinculados aos prontuários.

### UC_004 – Gerenciar Pacientes
* **Objetivo:** Listar, cadastrar, consultar, atualizar e inativar (soft delete) pacientes em conformidade com o isolamento multi-tenant da clínica.
* **Regras de Negócio:**
  - **RG_01 (Multi-tenancy):** Toda listagem e mutação de pacientes deve ser estritamente filtrada pelo `clinicId` obtido da sessão do usuário autenticado.
  - **RG_02 (Unicidade de CPF Ativo):** Um CPF só pode ser registrado uma única vez para pacientes *ativos* (`active = true`) na mesma clínica. CPFs duplicados são permitidos caso os registros anteriores estejam desativados (`active = false`).
  - **RG_03 (Validação de CPF):** CPFs informados na criação ou edição devem passar pelo algoritmo brasileiro de validação de dígitos verificadores (módulo 11).
  - **RG_04 (Inativação Lógica):** A remoção de pacientes é lógica (`active = false`). O histórico clínico, financeiro e documentos são preservados intactos no banco de dados.

### UC_005 – Registrar Anamnese
* **Objetivo:** Permitir ao profissional clínico registrar e manter o histórico de anamnese de um paciente por meio do upload de arquivos em PDF.
* **Regras de Negócio:**
  - **RG_01 (Histórico e Versão Ativa):** O paciente possui no máximo uma anamnese ativa (`active = true`) por vez. Ao fazer o upload de uma nova anamnese, a atual é alterada para `active = false` (histórico) e o novo registro é persistido como ativo.
  - **RG_02 (Limites de Arquivo):** Apenas arquivos no formato PDF e com tamanho máximo de 10 MB são aceitos.
  - **RG_03 (Controle de Acesso - RBAC):** Apenas usuários com papel `DENTIST` ou `ADMIN` podem enviar/substituir anamneses. Usuários com papel `RECEPTIONIST` têm acesso estritamente de download e visualização.
  - **RG_04 (Registro de Autoria):** Todo upload armazena automaticamente o ID do usuário que realizou a operação e a data/hora exata.

### UC_006 – Anexar Documentos/Exames
* **Objetivo:** Anexar exames, radiografias e documentos gerais ao prontuário do paciente.
* **Regras de Negócio:**
  - **RG_01 (Limites de Arquivo):** Formatos suportados: PDF, JPG, PNG. O tamanho máximo por arquivo é de 10 MB.
  - **RG_02 (Tipagem e Metadados):** O documento deve possuir obrigatoriamente um tipo definido (`EXAME`, `RADIOGRAFIA`, `DOCUMENTO_PESSOAL`, `OUTRO`) e uma descrição opcional.
  - **RG_03 (Gerenciamento Geral):** Recepcionistas, Dentistas e Administradores podem anexar, visualizar, baixar e excluir documentos. Ao excluir no banco, o arquivo físico no disco também deve ser removido.

---

## 4. Roteiro de Testes de Aceitação - Gestão de Pacientes

### Cenário 14: Listagem e Filtro de Pacientes (UC_004 - Variante "listar")
1. Logado no sistema, navegue até a tela de Pacientes (`http://localhost:5173/patients`).
2. A tela deve exibir uma tabela com os pacientes cadastrados na clínica atual, com paginação e campos de busca.
3. Digite um nome parcial no campo de busca.
4. **Resultado esperado:** A listagem é filtrada instantaneamente exibindo apenas os pacientes correspondentes ao nome digitado.
5. Limpe o campo e digite um CPF ou telefone de teste.
6. **Resultado esperado:** O filtro funciona de forma análoga.

### Cenário 15: Cadastro de Paciente com Validação de CPF (UC_004 - Variante "inserir")
1. Na tela de Pacientes, clique no botão "Novo Paciente" (abre o modal de cadastro na mesma tela).
2. Tente preencher o formulário informando um CPF inválido (ex: `111.111.111-11` ou com dígitos errados).
3. Preencha os outros campos obrigatórios e clique em "Salvar".
4. **Resultado esperado:** O formulário exibe um erro visual de validação informando `"CPF inválido."` e impede a submissão.
5. Corrija para um CPF válido (ex: gerado por algoritmo oficial) e envie.
6. **Resultado esperado:** O paciente é cadastrado com sucesso, o modal se fecha automaticamente, a lista de pacientes é atualizada e exibe o novo registro cadastrado.

### Cenário 16: Impedimento de CPF Duplicado Ativo (UC_004 - FE_01)
1. Tente cadastrar um novo paciente utilizando o mesmo CPF de um paciente ativo existente na mesma clínica.
2. Clique em "Salvar".
3. **Resultado esperado:** O backend rejeita a transação e o frontend exibe a mensagem de erro: `"Já existe um paciente cadastrado com este CPF."`
4. Desative o primeiro paciente (soft delete), retorne e tente cadastrar o novo paciente com o mesmo CPF novamente.
5. **Resultado esperado:** O cadastro ocorre com sucesso, permitindo o CPF pois o registro anterior está inativo.

### Cenário 17: Upload e Histórico de Anamnese (UC_005)
1. Na tela de detalhes do paciente (`/patients/:id`), selecione a aba **Anamnese**.
2. Estando logado como `DENTIST` ou `ADMIN`, localize a área de upload de Anamnese.
3. Tente enviar um arquivo `.txt` ou `.png`.
4. **Resultado esperado:** O sistema exibe um erro informando que apenas arquivos PDF são aceitos.
5. Selecione um arquivo PDF válido de anamnese e clique em "Enviar Anamnese".
6. **Resultado esperado:** O arquivo é carregado, a lista de histórico de anamneses é atualizada exibindo o novo arquivo com o badge de status **"Atual (Ativa)"** e o nome do dentista responsável pelo upload.
7. Faça o upload de um segundo PDF de anamnese para o mesmo paciente.
8. **Resultado esperado:** O segundo PDF torna-se o **"Atual (Ativa)"**, e o primeiro é mantido na listagem com o status **"Histórico (Inativo)"**.

### Cenário 18: Restrição de Perfil de Recepcionista na Anamnese (UC_005 - RBAC)
1. Logue com uma conta de papel `RECEPTIONIST`.
2. Acesse a rota de detalhes de um paciente e selecione a aba **Anamnese**.
3. **Resultado esperado:** A área de upload de anamnese/substituição de arquivo deve estar totalmente oculta ou desabilitada. O histórico de anamneses deve exibir apenas o botão de baixar/visualizar as anamneses já existentes.
4. Se o usuário recepcionista tentar fazer uma requisição POST direta de upload de anamnese para a API do backend, a requisição deve ser bloqueada retornando erro `403 Forbidden`.

### Cenário 19: Anexar e Gerenciar Documentos/Exames (UC_006)
1. Na tela de detalhes do paciente, selecione a aba **Documentos**.
2. Clique em "Anexar Novo Documento".
3. O modal de envio deve abrir. Selecione um arquivo JPG ou PDF de exames e selecione a categoria correspondente (ex: `RADIOGRAFIA`). Digite uma descrição (ex: "Radiografia panorâmica - pré-tratamento").
4. Clique em "Salvar".
5. **Resultado esperado:** O documento é listado na tabela de documentos anexados com a categoria correspondente, descrição e data de upload.
6. Clique no botão de download na linha do documento inserido.
7. **Resultado esperado:** O download do arquivo original inicia.
8. Clique no botão de excluir (ícone de lixeira) do documento.
9. **Resultado esperado:** Após confirmação no modal, o documento é removido da lista e o arquivo físico é deletado do servidor.


## 5. Gestão Multi-Clínicas e Controle de Acesso Hierárquico

Este módulo estende a arquitetura multi-tenant para permitir que usuários pertençam a múltiplas clínicas, alternem de contexto de clínica ativa, e que administradores gerenciem todas as unidades sob sua hierarquia de criação.

### UC_026 – Gerenciar Clínicas
* **Objetivo:** Permitir que administradores gerenciem (listar, criar, atualizar, ativar/desativar) todas as clínicas sob seu escopo de acesso hierárquico.
* **Regras de Negócio:**
  - **RG_01 (Mínimo de Clínica Ativa):** O sistema deve manter sempre pelo menos uma clínica ativa. A tentativa de desativação da última clínica ativa deve ser bloqueada.
  - **RG_02 (CNPJ Inalterável):** Uma clínica cadastrada não pode ter seu CNPJ modificado. A alteração de CNPJ exige a inativação da clínica e o cadastro de uma nova unidade.
  - **RG_03 (Controle de Acesso Hierárquico):** Um administrador logado tem permissão para visualizar e gerenciar:
    1. Clínicas nas quais ele é empossado como membro.
    2. Clínicas que ele próprio criou.
    3. Clínicas criadas por outros administradores criados por ele (recursivamente).
  - **RG_04 (Associação Obrigatória na Criação de Usuário):** Todo usuário novo ou atualizado deve obrigatoriamente estar associado a pelo menos uma clínica ativa.

### UC_027 – Alternar Contexto de Clínica
* **Objetivo:** Permitir que usuários associados a múltiplas clínicas alternem de contexto de trabalho em tempo de execução.
* **Regras de Negócio:**
  - **RG_01 (Token Stateless):** A troca de contexto é realizada através do endpoint `/auth/switch-clinic`. O servidor emite um novo token JWT com a `clinicId` correspondente ao novo tenant, isolando os dados de forma transparente.
  - **RG_02 (Verificação de Acesso):** O backend valida se o usuário possui direito de acesso à clínica antes de emitir o novo JWT.

---

## 6. Roteiro de Testes de Aceitação - Multi-Clínicas

### Cenário 20: Alternância de Clínica Ativa (Switch Clinic - UC_027)
1. Efetue login com uma conta que esteja associada a mais de uma clínica (ex: `admin@smiletech.com`).
2. O cabeçalho da página (`AppHeader`) deve exibir um dropdown com as opções das clínicas acessíveis.
3. Alterne o dropdown de "Clínica SmileTech Central" para "Clínica SmileTech Filial".
4. **Resultado esperado:** O sistema executa o switch de clínica no backend, atualiza o token de sessão local no navegador e recarrega a página automaticamente. Ao carregar, todas as consultas (como a tabela de pacientes) passam a filtrar as informações exclusivas da "Clínica SmileTech Filial" (exibindo apenas o paciente "Juliana Ferreira").

### Cenário 21: Painel de Clínicas (Gerenciamento Global - UC_026)
1. Logado como Administrador, acesse o menu de configurações lateral e clique em "Clínicas".
2. **Resultado esperado:** A tela carrega a listagem de todas as clínicas sob o escopo hierárquico do administrador (Nome, CNPJ formatado, Contatos, Endereço e Status).
3. Clique em "Nova Clínica" e preencha Razão Social, CNPJ (válido), Telefone, E-mail e Endereço. Clique em "Criar".
4. **Resultado esperado:** A nova clínica é cadastrada, aparece na listagem e fica disponível para associação com novos usuários.
5. Tente editar a clínica criada. Verifique que o campo CNPJ está desabilitado para edição (CNPJ inalterável).
6. Tente desativar a única clínica ativa restante no sistema (se houver apenas uma).
7. **Resultado esperado:** O sistema exibe uma mensagem de erro e bloqueia a ação, mantendo a regra de que sempre deve haver no mínimo uma clínica ativa.

---

## 7. Roadmap do Produto

### MVP (Escopo Ativo)

* **Autenticação e Segurança**: Login, logout, recuperação/redefinição de senha, bloqueio por tentativas, multi-clínica, RBAC por roles.
* **Gestão de Pacientes**: Cadastro, busca, ficha clínica, upload de **Anamnese (PDF)** e documentos/exames.
* **Agenda Inteligente**: Grade de horários por dentista, bloqueios, agendamento/reagendamento/cancelamento, fila de atendimento com check-in.
* **Prontuário Clínico**: Notas de sessão por atendimento (campo `sessionNotes`).
* **Financeiro Básico**: Cobranças (Pix/Boleto/Cartão/Dinheiro), despesas por categoria, reenvio de e-mail de cobrança, indicadores financeiros.
* **Dashboard**: Resumo executivo com indicadores por role (ADMIN/DENTIST/RECEPTIONIST).
* **App Mobile do Paciente (BFF)**: Login por OTP e biometria, agendamento próprio, visualização de agenda, documentos, cobranças e notificações in-app.

### Fase 2 (Expansões Futuras)

* **Multiunidades**: Gestão hierárquica de filiais sob o mesmo tenant.
* **Controle de Estoque**: Insumos, materiais, lotes e validade.
* **Controle Protético**: Rastreamento de ordens para laboratórios externos.
* **Integração WhatsApp**: Lembretes e confirmações automáticas.
* **Uso de Redis**: Cache de sessões, rate limiting avançado.
* **Uso de RabbitMQ**: Filas de notificações e processamento assíncrono.

### Fase 3 (Maturação)

* **Business Intelligence**: Dashboards profundos, projeções de DRE.
* **Odontograma Digital**: Mapa interativo dos dentes com histórico visual.
* **Prescrições Digitais**: Receituário com assinatura digital (e-CPF/ICP-Brasil).
* **Termos de Consentimento**: Assinatura eletrônica e armazenamento automático.
* **Automações de Marketing**: Reengajamento de pacientes inativos.

---

## 8. Visão Geral das Funcionalidades por Perfil de Usuário

### Para Dentistas e Equipe Clínica

* Cadastro e busca de pacientes da clínica.
* Histórico clínico e notas de sessão por atendimento.
* Agenda inteligente com detecção de conflitos de horários.
* Calendário visual de agendamentos (dia, semana, mês).
* Fila de atendimento com check-in por QR Code nativo ou geolocalização.
* Upload de anamnese em PDF e documentos de exames.
* Visualização e gestão de cobranças.

### Para Proprietários e Administradores

* Dashboard executivo com KPIs em tempo real.
* Indicadores financeiros e econômicos integrados (BrasilAPI).
* Gestão de usuários e permissões por papel (RBAC).
* Gestão de múltiplas clínicas e alternância de contexto.
* Controle de despesas operacionais por categoria.

### Para Pacientes (Aplicativo Móvel)

* Login por OTP (código por e-mail) ou biometria (ECDSA).
* Visualização e solicitação de agendamento de consultas.
* Check-in físico por scanner de QR Code nativo (câmera) ou aproximação GPS.
* Acesso a documentos, exames e fichas de anamnese.
* Visualização de cobranças e códigos Pix/Boleto.
* Notificações em tempo real de chamada para o consultório.




