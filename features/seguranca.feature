# language: pt
Funcionalidade: Proteger a API com chave
  Para que só sistemas autorizados usem a agenda
  Como responsável pela clínica
  Quero exigir uma chave de API em todas as rotas de negócio

  Contexto:
    Dado a carga inicial de dentistas e pacientes

  Cenário: Requisição sem chave é recusada
    Dado que nenhuma chave de API é enviada
    Quando eu listo os dentistas
    Então a resposta tem status 401

  Cenário: Requisição com chave errada é recusada
    Dado que a chave de API enviada é "chave-errada"
    Quando eu listo os dentistas
    Então a resposta tem status 401

  Cenário: Verificação de saúde não exige chave
    Dado que nenhuma chave de API é enviada
    Quando eu verifico a saúde da API
    Então a resposta tem status 200
