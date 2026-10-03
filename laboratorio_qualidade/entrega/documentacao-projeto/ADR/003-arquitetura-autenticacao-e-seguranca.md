# ADR 003 - Arquitetura de Autenticação e Segurança (Local JWT)

## Status
Aprovado

## Contexto
O projeto SmileTech requer um mecanismo robusto de autenticação e segurança para gerenciar o acesso de profissionais (Administradores, Dentistas e Recepcionistas) às clínicas (isolamento multi-tenant, regras RBAC). Anteriormente, havia uma estrutura preliminar integrando o Supabase Auth. Para simplificar a infraestrutura de desenvolvimento, remover dependências externas e centralizar o controle de regras de negócio complexas (como bloqueio automático após 5 tentativas de login falhas e contas inativas), optamos por implementar uma autenticação autônoma e puramente local usando JSON Web Tokens (JWT).

## Decisão
Decidimos remover completamente o Supabase da arquitetura do SmileTech e adotar uma autenticação local no backend NestJS baseada em JWT:

1. **Persistência de Usuários e Senhas:**
   As credenciais de acesso (`email` e `passwordHash`) serão salvas diretamente na tabela `User` do banco de dados PostgreSQL, gerenciadas via Prisma ORM. O hash de senhas utilizará o algoritmo `pbkdf2` nativo do módulo `crypto` do Node.js, dispensando dependências extras em C/C++ (como `bcrypt` nativo) que costumam gerar incompatibilidades em ambientes Docker/Dev Containers.

2. **JWT Autônomo:**
   O backend emitirá tokens JWT assinados com uma chave secreta (`JWT_SECRET`) local e algoritmo `HS256`. Esses tokens conterão o `userId`, `email`, `role` e `clinicId`.

3. **Estratégia de Guarda:**
   O NestJS utilizará o Passport-JWT (através do pacote `@nestjs/passport` e `passport-jwt`) para validar os tokens nos cabeçalhos `Authorization: Bearer <token>` das requisições para rotas protegidas.

4. **Regras de Bloqueio e Inatividade:**
   * Uma tabela `LoginAttempt` registrará todas as tentativas de autenticação.
   * O backend interceptará as tentativas de login e consultará o histórico recente da tabela `LoginAttempt` (últimos 30 minutos). Ao identificar 5 falhas consecutivas para um e-mail, a conta do usuário será marcada como bloqueada por 30 minutos via campo `blockedUntil`.
   * Contas inativas (`active = false`) serão bloqueadas na origem do login.

5. **Recuperação de Senha local:**
   Implementaremos o fluxo de geração de tokens temporários salvos na tabela `PasswordRecoveryToken` vinculados a um tempo de expiração de 1 hora.

## Consequências

### Pontos Positivos
* **Infraestrutura Independente:** O projeto roda de forma 100% autônoma localmente, sem requisições de rede externas ou dependência de serviços em nuvem (Supabase).
* **Controle Total:** Regras corporativas rígidas de segurança (bloqueio de IP/conta, auditoria de tentativas falhas) são programadas diretamente no código, facilitando testes automatizados de ponta a ponta.
* **Segurança Reforçada:** Utilização de criptografia padrão PBKDF2 para hash e tokens JWT seguros assinados localmente.

### Pontos Negativos / Desafios
* **Responsabilidade pelo Armazenamento de Senhas:** O SmileTech passa a ser responsável direto pela guarda de hashes de senha, exigindo cuidado contínuo com segurança de dados de credenciais.
* **Falta de Recursos Out-of-the-Box:** Recursos prontos do Supabase (como login social via Google e envio de e-mails automatizados) precisam ser codificados ou mockados no projeto. O envio de e-mails será simulado/exibido no console no ambiente de desenvolvimento local.
