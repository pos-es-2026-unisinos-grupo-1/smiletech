# UNISINOS · PÓS-GRADUAÇÃO

Cultura e Práticas DevOps e DevSecOps

LT96005-00040-1000024

Estudo de caso integrador

SmileTech: do desenvolvimento local a uma esteira DevSecOps

Grupo 1

Eduardo Souza Brochado

Luiz Eduardo Gallas

Marcelo Caurrinhos Jr.

Cássio Fiuza

Setembro de 2026

<!-- page -->

# 1. O projeto e o ponto de partida

O SmileTech é o sistema de gestão de clínicas odontológicas que estamos desenvolvendo ao longo da pós. Ele reúne cadastro de clínicas, usuários e pacientes, agenda, check-in, fila de atendimento e financeiro. Também existe um aplicativo para o paciente. Como uma mesma aplicação atende várias clínicas, uma falha de acesso pode expor informações de outra clínica. Por isso, segurança faz parte do funcionamento esperado do sistema.

O código fica em um monorepo com NPM Workspaces. O backend usa NestJS 11, TypeScript, Prisma 6 e PostgreSQL 16. A aplicação web usa React 19 e Vite. O mobile usa Ionic React e Capacitor 8. Redis e RabbitMQ aparecem no Compose original, mas ainda não participam dos fluxos implementados. O Mailpit recebe os e-mails de desenvolvimento.

Antes deste trabalho, o repositório já usava Git e tinha instruções para instalar dependências, aplicar migrations e iniciar os serviços. O Compose subia serviços auxiliares, enquanto a aplicação era iniciada por comandos npm. Não encontramos workflows de CI/CD, imagens próprias da aplicação ou um processo automatizado de promoção entre ambientes. Pelo repositório local também não conseguimos confirmar regras de aprovação de pull requests no GitHub.

Já havia testes de autenticação, pacientes, clínicas e do BFF, além de testes pequenos na web e no mobile. Isso é uma base útil, mas não demonstra cobertura suficiente dos fluxos principais. Sem execução obrigatória a cada mudança, um teste pode deixar de funcionar sem que o grupo perceba. A instalação limpa revelou problemas que não eram visíveis apenas lendo os scripts.

O sistema já validava JWT, senhas e alguns bloqueios de conta. Mesmo assim, encontramos CORS aberto, chaves de fallback para desenvolvimento e uma rota de simulação de login sem restrição de ambiente. Também não havia SAST, SCA, secrets scanning ou DAST integrados. Nosso diagnóstico foi simples: existia código de segurança na aplicação, mas faltava um processo repetível para conferir a entrega.

<!-- page -->

# 2. O que vamos mudar na forma de trabalhar

Não faria sentido montar uma estrutura grande para quatro pessoas. Escolhemos três melhorias que resolvem problemas do projeto: uma esteira com testes e segurança, um ambiente de demonstração em containers e verificações de saúde e configuração da aplicação. A ideia é conseguir repetir a entrega e saber por que uma versão foi aprovada ou bloqueada.

A estratégia proposta é manter a main pronta para entrega e usar branches curtas, como feature/agenda e fix/login. Cada mudança entra por pull request, com revisão de outra pessoa. Antes do merge, o check final da esteira precisa passar. A proteção da branch deve ser ativada no GitHub; criar o arquivo YAML, sozinho, não impede push direto. Esse ajuste ainda depende da configuração do repositório remoto.

O autor da mudança fica responsável por acompanhar os testes e corrigir os problemas encontrados. O revisor olha também migrations, permissões e configuração, não apenas a tela funcionando. Na apresentação e nas primeiras entregas, propomos rodízio: uma pessoa conduz o deploy, outra revisa, uma acompanha os alertas e a quarta registra os resultados. Assim o processo não fica preso a um integrante.

Segurança entra desde a discussão da mudança. Por exemplo, em uma alteração no prontuário, precisamos perguntar quem pode acessar o registro e como o isolamento por clínica será testado. Um scanner ajuda a encontrar padrões perigosos, mas não sabe sozinho se a regra de negócio está correta. O mesmo vale para dados de pacientes: a demonstração deve usar somente dados fictícios.

Também propomos uma revisão semanal de quinze minutos para olhar falhas da esteira, alertas pendentes e tempo de entrega. Se um deploy falhar, registramos o que aconteceu, como foi recuperado e qual teste ou ajuste pode evitar a repetição. O foco é corrigir o processo, sem procurar culpados.

Esse é o lado de cultura DevOps que queremos aplicar: mudanças menores, responsabilidade compartilhada e feedback rápido. A automação ajuda a sustentar o combinado. Ela não substitui a revisão, nem resolve um alerta que ninguém acompanha.

<!-- page -->

# 3. Do commit ao staging

Escolhemos GitHub Actions porque o projeto já está no GitHub e o workflow fica junto do código. Não precisamos manter um servidor de CI. O arquivo criado executa em pull requests para a main, pushes na main, acionamento manual e uma verificação semanal. A execução agendada permite encontrar vulnerabilidades novas mesmo quando o código não muda.

A esteira começa com dois jobs independentes. O de qualidade instala as versões do lockfile com npm ci, gera o Prisma Client, executa testes e compila backend, web e mobile. O lint dos novos módulos de operação e configuração bloqueia erros. O lint legado fica informativo neste primeiro passo, porque há dívida técnica anterior; o relatório continua disponível para revisão.

Em paralelo, o job de segurança verifica o histórico com Gitleaks, analisa código com Semgrep, gera o SBOM e consulta vulnerabilidades com npm audit. Se algum controle obrigatório falhar, a etapa seguinte não é liberada. Erro de ferramenta ou relatório ausente também não pode ser tratado como resultado seguro.

Com qualidade e segurança aprovadas, são construídas imagens do backend, da web e da ferramenta de migration. O Trivy verifica as imagens de execução. Depois o Compose sobe um PostgreSQL isolado, aplica as migrations e inicia a aplicação. A web encaminha as chamadas de /api ao backend, mantendo uma única origem para o navegador.

O staging desta atividade é temporário, dentro do runner. Nele são executados smoke tests, testes HTTP com banco real e o ZAP Baseline. Ao terminar, o ambiente é removido. Isso demonstra o caminho completo até um deploy de teste, mas não oferece uma homologação permanente para usuários externos. O mobile passa pelo build web; assinatura de APK e publicação em loja ficaram fora deste recorte.

Um push aprovado da main guarda as imagens identificadas pelo SHA do commit, junto com um checksum. Os relatórios ficam como artifacts por quatorze dias. O check final, chamado gate, só passa quando os três jobs anteriores passam. O desenho da esteira e trechos do workflow estão nos anexos.

<!-- page -->

# 4. Segurança e critérios de bloqueio

O secrets scanning usa Gitleaks em todo o histórico. Qualquer achado não revisado bloqueia a esteira. A primeira execução encontrou dois placeholders antigos e um badge do template público do NestJS. As exceções foram registradas pelos fingerprints dessas três ocorrências, sem excluir arquivos inteiros. Se aparecer uma credencial real, a ação é revogar e substituir a chave; apagar a linha do código não resolve a exposição anterior.

O SAST usa Semgrep com cinco regras locais versionadas. As regras ERROR bloqueiam padrões como execução dinâmica de código, consultas raw inseguras no Prisma e chamadas de shell. As regras WARNING pedem revisão de HTML inserido diretamente e de leitura de JWT sem verificação. Esse conjunto é um começo de cobertura, não uma auditoria completa de JavaScript e TypeScript.

O SCA usa npm audit no monorepo, incluindo dependências de desenvolvimento. Severidades high e critical bloqueiam; low e moderate geram alertas. O SBOM em CycloneDX registra os componentes do lockfile, permitindo identificar versões quando surgir um aviso novo. O Trivy complementa a análise nas imagens: high e critical bloqueiam mesmo quando ainda não existe correção disponível. Nesse caso, a promoção fica pendente de tratamento do risco.

O DAST inicial usa ZAP Baseline depois do deploy e do smoke. Ele descobre páginas e analisa passivamente as respostas, sem autenticação. Achados de risco alto bloqueiam; os demais ficam no relatório. Não estamos chamando isso de pentest completo: fluxos autenticados, autorização entre clínicas e ataques à lógica de negócio ainda precisam de testes específicos. O script do gate também rejeita relatório inválido ou sem alvo analisado.

Além dos scanners, corrigimos o endpoint de simulação: agora ele só funciona em development e com habilitação explícita. Em produção, a inicialização exige chave JWT de pelo menos 32 caracteres, rejeita placeholders conhecidos, exige origens de CORS explícitas e impede o simulador. A API recebe headers de segurança pelo Helmet e a web pelo Nginx.

O Dependabot foi configurado para propor atualizações. Elas devem passar pela mesma revisão e pelos mesmos gates. Não adotamos a ideia de atualizar automaticamente qualquer dependência e torcer para o sistema continuar funcionando.

<!-- page -->

# 5. Ambientes, operação e recuperação

Mantivemos o ambiente de desenvolvimento existente e adicionamos um Compose separado para a demonstração. Ele tem banco e volume próprios, credenciais geradas localmente e migrations automáticas. Não executa o seed destrutivo do projeto. O frontend fica disponível apenas em localhost; o banco e o SMTP não ganham portas públicas. Os containers da aplicação executam sem usuário root.

Foram criados dois endpoints operacionais. O liveness confirma que a API responde. O readiness consulta o PostgreSQL e retorna 503 se o banco não estiver disponível, com limite de espera de dois segundos na resposta. Essa separação ajuda a distinguir processo vivo de aplicação pronta para uso. As respostas não revelam detalhes do banco ou dados de pacientes.

O smoke verifica a web, os dois health checks, a rejeição de acesso sem token, o bloqueio do simulador e os headers de segurança. Também confere que uma origem externa não recebe autorização de CORS. Isso dá um retorno rápido após o deploy, mas não substitui testar agendamento, financeiro e atendimento de ponta a ponta.

Para este trabalho não foi necessário provisionar AWS. O ambiente temporário permite demonstrar a automação sem criar conta, custo ou dependência de acesso à nuvem. Uma evolução possível seria usar ECR para as imagens, ECS/Fargate para a aplicação e RDS para o PostgreSQL, com HTTPS, banco privado, Secrets Manager e autenticação do GitHub por OIDC. Essa parte permanece como proposta.

A promoção para produção também é uma próxima etapa. Nossa escolha é continuous delivery: a versão fica pronta, mas alguém do grupo aprova a publicação. O critério seria promover exatamente as imagens aprovadas, identificadas por digest, depois de backup e confirmação de compatibilidade das migrations. Não reconstruiríamos outra imagem na hora de publicar.

Se a entrega falhar, a primeira opção é voltar às imagens anteriores, desde que o schema continue compatível. Uma migration destrutiva exige outro cuidado: correção à frente ou restauração de backup previamente ensaiada. Não implementamos rollback automático nem alta disponibilidade. Na demonstração, desligar e subir os containers preserva o volume, mas isso não é backup e não comprova recuperação de desastre.

<!-- page -->

# 6. Como vamos medir e continuar

Não temos uma série histórica confiável de entregas ou incidentes. Por isso, o ponto de partida das métricas é “não medido”, e não zero. A proposta é acompanhar quatro semanas de uso, separar homologação de produção e registrar o tamanho da amostra. Com poucos deploys, uma única falha muda bastante o percentual.

Frequência de deploy: contar releases distintos concluídos por semana em um ambiente definido. A meta inicial é duas entregas de homologação por semana. Execuções de pull requests e reexecuções do mesmo release não entram como novas entregas de produção.

Lead time para mudanças: medir do primeiro commit de cada mudança até sua entrega bem-sucedida e acompanhar a mediana. A meta inicial é até um dia. O workflow já registra o intervalo do último commit ao staging, mas esse dado é apenas um indicador inicial e não substitui a medição completa por mudança.

MTTD: calcular a média entre o início de uma indisponibilidade e sua detecção. A meta é até quinze minutos durante o período acompanhado. MTTR: calcular a média entre detecção e restauração, com meta de até uma hora. Um exercício controlado deve ser identificado como exercício. Não há monitor externo contínuo implantado; health checks sozinhos não garantem que alguém recebeu um alerta.

Taxa de falha de mudanças: dividir releases que causaram incidente pelo total de releases do período, contando cada release uma vez. A meta inicial é até 15%, acompanhando também os números absolutos. Sem entregas no período, o indicador fica sem amostra. As datas, SHAs e incidentes podem ser registrados no CSV incluído no repositório.

As três melhorias ficaram materializadas em código e configuração. As evidências locais e suas limitações estão nos anexos. Ainda falta publicar as mudanças, executar o workflow hospedado e ativar a proteção da main. Também ficam para evolução o monitoramento externo, DAST autenticado, testes mais completos dos fluxos de negócio e deploy permanente.

O ganho esperado é bem prático: descobrir problemas antes do merge, repetir o ambiente de execução e conseguir explicar por que uma versão pode ou não avançar. Para o tamanho atual do SmileTech, esse já é um avanço útil sem transformar a manutenção da esteira em outro projeto.
