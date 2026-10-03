# ADR 006 - Arquitetura Multi-Clínicas e Controle de Acesso Hierárquico

## Status
Proposto

## Contexto
O SmileTech foi concebido inicialmente sob a premissa de que cada usuário pertencia a apenas uma clínica de forma estática (relação 1:N entre Clínicas e Usuários). Com a evolução dos requisitos do sistema, surgiu a necessidade de:
1. Permitir que um mesmo usuário (como dentistas e recepcionistas) possa atuar e prestar serviços em múltiplas clínicas.
2. Permitir que administradores gerenciem de forma centralizada múltiplas clínicas a partir de um painel de administração (`/settings/clinics`).
3. Impedir a alteração do CNPJ de clínicas já existentes, exigindo a inativação da clínica atual e o cadastro de uma nova unidade.
4. Garantir que sempre exista pelo menos uma clínica ativa no sistema para evitar um estado corrompido sem nenhum inquilino ativo.
5. Permitir que administradores tenham visibilidade e controle sobre clínicas por eles criadas ou por outros administradores criados por eles (recursão na árvore de criação de administradores).

## Decisão

1. **Alteração de Relacionamentos no Prisma (Muitos-para-Muitos):**
   - Removemos a coluna `clinicId` diretamente na tabela `User`.
   - Adicionamos uma relação implicit Muitos-para-Muitos entre `User` e `Clinic` (`User.clinics` <-> `Clinic.users`).
   - Introduzimos a coluna `createdById` (opcional) nas tabelas `Clinic` e `User` para rastreamento de autoria e construção do grafo de criação para fins de segurança hierárquica.

2. **Modelo de Contexto Ativo Stateless (Switch Clinic via JWT):**
   - A clínica ativa sob a qual o usuário opera é mantida no payload do token JWT (`clinicId`). Todas as consultas do backend usam esse `clinicId` extraído do JWT para isolamento multi-tenant.
   - Criamos o endpoint `POST /auth/switch-clinic` no `AuthController` para troca de contexto. O backend valida se o usuário possui vínculo com a clínica alvo ou se está na hierarquia de criação de administradores dessa clínica.
   - Caso seja válido, um novo token JWT contendo o `clinicId` atualizado é emitido. O frontend substitui o token local e força o recarregamento da página (`window.location.reload()`) para limpar estados e atualizar todas as requisições sob o novo escopo do inquilino.

3. **Validação Hierárquica Baseada em Rastreamento de Criação:**
   - Implementamos a função recursiva/iterativa de validação `hasAccessToClinic` no backend:
     - Um usuário comum (dentista/recepcionista) tem acesso se estiver vinculado diretamente à clínica no mapeamento N:N.
     - Um administrador tem acesso se estiver vinculado diretamente à clínica, se for o criador direto da clínica (`clinic.createdById === admin.id`), ou se a clínica tiver sido criada por outro administrador que descende (foi criado por) este administrador.
   - Isso evita consultas profundas no banco usando o algoritmo recursivo direto de travessia na tabela de usuários e clínicas.

4. **Imutabilidade de CNPJ e Mínimo de Clínicas Ativas:**
   - Adicionamos uma validação no `UpdateClinicDto` que impede a edição da propriedade `cnpj` no backend. A interface do frontend desabilita o campo visualmente na edição.
   - Implementamos uma cláusula na deleção lógica/desativação de clínicas: o backend realiza um count de clínicas ativas no banco e rejeita a operação com erro `BadRequestException` se restar apenas uma clínica ativa global.

5. **Interface de Usuário (Frontend):**
   - **Seletor de Clínicas:** No `AppHeader`, se o usuário autenticado estiver vinculado a mais de uma clínica ativa, é exibido um dropdown contendo a listagem das clínicas acessíveis.
   - **Painel de Clínicas:** Nova rota `/settings/clinics` exibida no painel de administração lateral (`AppSidebar`) para administradores. Ela gerencia o ciclo de vida completo das clínicas (L-CRUD).
   - **Gestão de Usuários (UserManagement):** Adaptado o modal de criação e edição para exibir uma lista de checkboxes de clínicas ativas. O administrador deve associar o usuário a pelo menos uma clínica ativa para validar a operação.

---

## Consequências

### Pontos Positivos
- **Flexibilidade Multitenancy:** O suporte a múltiplos inquilinos por usuário permite que o SmileTech atenda a profissionais que trabalham em diferentes filiais da mesma rede ou clínicas parceiras sem criar contas separadas.
- **Segurança Robusta e Sem Estado (Stateless):** Ao injetar a clínica ativa no JWT, a troca de contexto permanece simples de validar no middleware/guards e elimina a necessidade de manter o estado da clínica na sessão do servidor.
- **Rastreabilidade Hierárquica:** A cadeia de criação permite delegar permissões administrativas de forma lógica, sem expor clínicas de outros administradores não relacionados.
- **Consistência do Banco:** A regra de no mínimo uma clínica ativa e a imutabilidade do CNPJ previnem fraudes cadastrais e evitam a indisponibilidade total do sistema.

### Pontos Negativos / Desafios
- **Desempenho da Travessia Hierárquica:** Embora a travessia ascendente resolva a validação em poucos saltos na maioria dos casos práticos, se a cadeia de criação de administradores for excessivamente longa, pode causar impacto em consultas repetidas na autenticação. No entanto, o tempo de resposta permanece sob limites adequados.
- **Forçar Reload da Página:** Para mudar o tenant ativo no frontend, usamos o reload completo da aplicação. Embora isso garanta que caches de consultas antigas (React Query / Contexts) sejam completamente limpos, causa uma breve interrupção visual de 0.5s na experiência do usuário.
