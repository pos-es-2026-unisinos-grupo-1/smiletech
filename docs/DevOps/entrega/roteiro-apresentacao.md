# Apresentação — Grupo 1

Tempo sugerido: 12 minutos. Eduardo cerca de 2 minutos, Luiz cerca de 3, Marcelo cerca de 4 e Cássio cerca de 3. A troca acontece na passagem do slide.

## Eduardo — abertura (slides 1 e 2)

Slide 1. “Somos o grupo 1. O trabalho usa o SmileTech, o sistema de clínicas odontológicas que já desenvolvemos na pós. Vamos mostrar como a entrega deixou de depender de comando manual e passou a ter uma esteira que confere qualidade e segurança antes de a versão avançar.”

Slide 2. “O que ficou pronto são três entregas. Uma esteira no GitHub Actions, com testes, build e segurança. Um ambiente de teste em containers, isolado do desenvolvimento. E health checks com uma validação que recusa subir a aplicação com configuração insegura. Cada controle deixa resultado registrado, e esse resultado decide se a versão passa no gate.”

Passa a palavra para o Luiz no slide 3.

## Luiz — ponto de partida e entrada da mudança (slides 3 e 4)

Slide 3. “A aplicação já existia: backend em NestJS e Prisma, web em React e aplicativo em Ionic. Já havia testes, mas nada obrigava a executá-los a cada mudança. Não havia pipeline, imagem da aplicação nem promoção entre ambientes. O CORS estava aberto e existia um simulador de login sem restrição de ambiente. Havia código de segurança, e faltava um processo repetível para conferir a entrega. Isso importa porque várias clínicas usam o mesmo sistema: uma falha de acesso pode expor dado de outra clínica.”

Slide 4. “A mudança entra por branch curta e pull request, com revisão de outra pessoa. O check da esteira precisa passar antes do merge. Qualidade e segurança rodam em paralelo já no pull request. Quem altera acompanha o teste e corrige o que a esteira apontar. Quem revisa olha permissão, migration e configuração, não só a tela. O scanner aponta padrão perigoso. A regra de negócio, como quem pode ver um prontuário, continua na revisão.”

Passa a palavra para o Marcelo no slide 5.

## Marcelo — esteira, bloqueio e correções (slides 5, 6 e 7)

Slide 5. “A esteira tem cinco passos. Qualidade e segurança andam juntas: de um lado, testes, lint do código novo e build; do outro, busca de segredos, análise de código, dependências e o inventário SBOM. Com os dois aprovados, construímos as imagens e o Trivy as analisa. Depois sobe um staging temporário, com banco, migrations, smoke e ZAP. O gate só passa se tudo isso passou. Esse ambiente existe só durante a execução e é removido no fim. Quando a main é aprovada, as imagens daquele commit ficam guardadas com checksum.”

Slide 6. “O bloqueio tem critério de severidade. O Gitleaks para a esteira se aparecer um segredo que ainda não foi revisado. O Semgrep bloqueia as regras ERROR. O npm audit e o Trivy bloqueiam severidade high e critical. O ZAP olha a aplicação já no ar e bloqueia risco alto. Se a ferramenta quebrar ou o relatório vier inválido, isso também não conta como aprovação. O lint antigo e os achados menores continuam visíveis, sem travar esta primeira versão da esteira. O ZAP desta etapa é passivo e sem login: não é um pentest.”

Slide 7. “A aplicação também mudou. O simulador de login só responde em development, e só se estiver habilitado de propósito. Em produção, a inicialização exige JWT de pelo menos 32 caracteres, uma lista explícita de origens no CORS, e o simulador não sobe. O liveness confirma que o processo responde. O readiness consulta o banco e devolve 503 se o Postgres não estiver disponível. A API envia headers de segurança pelo Helmet; a web, pelo Nginx.”

Passa a palavra para o Cássio no slide 8.

## Cássio — prova, métricas e limite (slides 8 a 10)

Slide 8. “O ambiente de teste sobe com banco próprio e aplica as migrations sozinho. Os containers da aplicação não rodam como root, e o banco não fica publicado. O smoke confere a web, os dois health checks, o 401 de uma rota privada sem token, o simulador bloqueado e a recusa de CORS para uma origem externa. Isso mostra que o caminho do deploy funciona. Não substitui testar agenda, financeiro e atendimento de ponta a ponta.”

Slide 9. “Ainda não há histórico de deploys. Por isso o ponto de partida das métricas é ‘não medido’, e não zero. As metas para as primeiras quatro semanas são dois deploys de homologação por semana, lead time mediano de até um dia, taxa de falha de até 15%, detecção em até 15 minutos e restauração em até uma hora. Reexecutar o mesmo release não conta como entrega nova.”

Slide 10. “O ganho prático é conseguir ver teste, segredo e vulnerabilidade antes do merge, e explicar por que uma versão parou ou seguiu. A main aprovada conserva as imagens e o checksum para uma promoção futura. Isolamento entre clínicas testado de ponta a ponta, DAST autenticado e produção ainda são evolução. A esteira sustenta o combinado. Ela não substitui a revisão humana.”

## Perguntas prováveis

- Por que não Kubernetes? O tamanho atual do projeto não exige operar um cluster.
- Por que não AWS? O fluxo já aparece no runner e no Compose. ECR, ECS e RDS ficam como proposta, sem conta nem custo nesta entrega.
- Já está tudo seguro? Há cobertura inicial. Lint legado, fluxos autenticados e isolamento entre clínicas ainda pedem teste próprio.
- Já mediram melhora no lead time? Não há série histórica. Há ponto de partida, registro e metas.
- O ZAP substitui um pentest? Não. Ele faz análise passiva, sem login. Risco alto bloqueia; o resto fica no relatório.
