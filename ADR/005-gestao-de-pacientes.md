# ADR 005 - Gestão de Pacientes (UC_004, UC_005, UC_006)

## Status
Proposto

## Contexto
O SmileTech necessita de um módulo robusto para a gestão de pacientes (UC_004), o registro e histórico de suas fichas de anamnese em formato PDF (UC_005) e a capacidade de anexar múltiplos documentos/exames clínicos (UC_006). A implementação deve respeitar as regras globais de isolamento de clínicas (Multi-tenancy), o controle de acesso por perfis (RBAC), e tratar o upload e armazenamento local de arquivos em desenvolvimento com preparação arquitetural para futuros provedores (como S3/Supabase Storage).

## Decisão

1. **Modelagem de Dados e Relacionamentos no Prisma:**
   - Estenderemos o modelo `Patient` no banco de dados para incluir as relações com os novos modelos de `Anamnese` e `Document`.
   - Criaremos a tabela `Anamnese` contendo `id`, `patientId`, `fileUrl` (caminho local do arquivo no disco), `fileName` (nome original para download), `uploadedById` (ID do profissional clínico), `active` (booleano) e timestamps.
   - Criaremos a tabela `Document` com uma estrutura semelhante, adicionando `fileType` (enum/string contendo `EXAME`, `RADIOGRAFIA`, `DOCUMENTO_PESSOAL`, `OUTRO`) e `description` (texto descritivo opcional).
   - O histórico de anamneses será mantido: quando uma nova anamnese for cadastrada para o paciente, os registros anteriores deste paciente terão seu campo `active` alterado para `false`, e o novo será criado como `active: true`.

2. **Interface e Abstração do Serviço de Storage:**
   - Criaremos uma interface/classe abstrata `StorageProvider` para gerenciar a escrita, leitura e deleção de arquivos físicos.
   - Implementaremos um `LocalStorageProvider` que salva os arquivos na pasta local `.uploads/` do backend.
   - No `StorageProvider`, o design facilitará a troca rápida para `SupabaseStorageProvider` ou `S3StorageProvider` apenas alterando a classe injetada no módulo (princípio Open/Closed e Dependency Inversion).

3. **Validação de CPF Reutilizável:**
   - Criaremos uma biblioteca/função utilitária `validateCpf` contendo o algoritmo padrão brasileiro de verificação de dígitos calculados (11 dígitos, cálculo dos pesos e verificação dos dígitos de controle).
   - Essa validação será executada no backend (em um DTO de validação e na camada de serviço) e no frontend (no componente de formulário de inserção/edição).
   - Manteremos a unicidade do CPF ativo: o banco de dados permitirá o mesmo CPF se o registro anterior estiver desativado (`active = false`), porém impedirá o cadastro se houver um paciente ativo (`active = true` e mesmo `cpf`) na mesma clínica.

4. **Controle de Acesso por Papel (RBAC):**
   - **UC_004 (L-CRUD Pacientes):** Recepcionistas, Dentistas e Administradores podem listar, cadastrar e atualizar pacientes. A exclusão física é proibida; o sistema executa desativação lógica (soft delete via `active = false`).
   - **UC_005 (Anamnese):** Apenas Dentistas (`DENTIST`) e Administradores (`ADMIN`) possuem permissão para fazer o upload/registro de novas anamneses (alterando o histórico). Recepcionistas (`RECEPTIONIST`) têm permissão restrita para baixar/visualizar a anamnese cadastrada, sem privilégios de escrita.
   - **UC_006 (Anexar Documentos/Exames):** Recepcionistas, Dentistas e Administradores podem anexar novos documentos, baixar e deletar arquivos anexos comuns.

5. **Interface de Usuário (Frontend):**
   - A listagem de pacientes terá filtros em tempo real por Nome, CPF e Telefone, e paginação de dados.
   - A ficha do paciente (`/patients/:id`) funcionará como uma área central (Dashboard do Paciente) contendo abas para:
     - **Dados Pessoais & Editar:** Edição de dados básicos (com validação de CPF e formato de telefone/e-mail).
     - **Anamnese (UC_005):** Histórico de anamneses em lista, destacando a atual (ativa) com botão de download/visualização para todos os perfis autorizados, e área de upload restrita a Dentistas/Admins.
     - **Documentos & Exames (UC_006):** Upload drag-and-drop de arquivos (PDF, JPG, PNG até 10MB), seleção de tipo de documento (Radiografia, Exame, etc.), descrição opcional e tabela de arquivos listando metadados, criador e ação de download/exclusão.

---

## Consequências

### Pontos Positivos
- **Flexibilidade de Infraestrutura:** A abstração do storage permite que o SmileTech mude para nuvem a qualquer momento sem afetar a lógica de negócios de anamnese ou documentos.
- **Rastreabilidade e Segurança:** O histórico completo de anamnese é blindado, impedindo a perda de dados clínicos anteriores e registrando quem e quando efetuou cada alteração.
- **Conformidade de Acesso:** O bloqueio de modificações de anamnese por recepcionistas garante integridade clínica e segurança de dados de saúde.
- **UX Premium:** Uma ficha de paciente centralizada por abas oferece uma experiência intuitiva e unificada ao profissional de saúde e à recepção.

### Pontos Negativos / Desafios
- **Gerenciamento Local de Arquivos:** O armazenamento local em container Docker pode ser volátil se volumes de persistência não forem configurados corretamente no ambiente de deploy. No entanto, é ideal para desenvolvimento e demonstração local rápida.
- **Limpeza de Disco:** A deleção de registros de documentos no banco de dados deve disparar a exclusão física do arquivo correspondente no sistema de arquivos para evitar acúmulo de lixo.
