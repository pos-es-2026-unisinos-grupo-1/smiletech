# language: pt
Funcionalidade: Consultar dentistas e horários livres
  Para oferecer opções ao paciente
  Como recepcionista
  Quero ver os horários livres de um dentista em um dia

  Contexto:
    Dado a carga inicial de dentistas e pacientes
    E que agora é "2026-12-10T09:00"

  Cenário: Listar dentistas com especialidade e grade
    Quando eu listo os dentistas
    Então a resposta tem status 200
    E a lista tem 4 dentistas
    E o dentista 1 tem a especialidade "Ortodontia"

  Cenário: Horários livres em dia de atendimento
    Quando eu consulto os horários livres do dentista 2 em "2026-12-15"
    Então a resposta tem status 200
    E os horários livres são exatamente:
      | 2026-12-15T13:00 |
      | 2026-12-15T14:00 |
      | 2026-12-15T15:00 |
      | 2026-12-15T16:00 |
      | 2026-12-15T17:00 |
      | 2026-12-15T18:00 |

  Cenário: Dia sem atendimento não tem horários
    Quando eu consulto os horários livres do dentista 2 em "2026-12-16"
    Então a resposta tem status 200
    E não há horários livres

  Cenário: Horário ocupado não aparece
    Dado uma consulta agendada para o paciente 1 com o dentista 2 em "2026-12-15T14:00"
    Quando eu consulto os horários livres do dentista 2 em "2026-12-15"
    Então os horários livres não contêm "2026-12-15T14:00"
    E os horários livres contêm "2026-12-15T15:00"

  Cenário: Filtrar horários por período
    Quando eu consulto os horários livres do dentista 2 em "2026-12-15" no período "EVENING"
    Então os horários livres são exatamente:
      | 2026-12-15T18:00 |

  Cenário: Horários que já passaram não aparecem
    Quando eu consulto os horários livres do dentista 1 em "2026-12-10"
    Então os horários livres não contêm "2026-12-10T08:30"
    E os horários livres não contêm "2026-12-10T09:00"
    E os horários livres contêm "2026-12-10T09:30"

  Cenário: Dentista inexistente
    Quando eu consulto os horários livres do dentista 99 em "2026-12-15"
    Então a resposta tem status 404

  Cenário: Data em formato inválido
    Quando eu consulto os horários livres do dentista 1 em "15/12/2026"
    Então a resposta tem status 400
