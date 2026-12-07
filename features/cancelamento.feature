# language: pt
Funcionalidade: Cancelar consulta
  Para liberar o horário a outro paciente
  Como recepcionista
  Quero cancelar uma consulta registrando o motivo

  Contexto:
    Dado a carga inicial de dentistas e pacientes
    E que agora é "2026-12-10T09:00"

  Cenário: Cancelar consulta agendada com motivo
    Dado uma consulta agendada para o paciente 1 com o dentista 2 em "2026-12-15T14:00"
    Quando eu cancelo essa consulta com o motivo "Paciente viajou"
    Então a resposta tem status 200
    E a consulta tem status "CANCELLED"
    E o motivo do cancelamento é "Paciente viajou"

  Cenário: Cancelar consulta confirmada
    Dado uma consulta confirmada para o paciente 1 com o dentista 2 em "2026-12-15T14:00"
    Quando eu cancelo essa consulta com o motivo "Dentista indisponível"
    Então a resposta tem status 200
    E a consulta tem status "CANCELLED"

  Cenário: Motivo é obrigatório
    Dado uma consulta agendada para o paciente 1 com o dentista 2 em "2026-12-15T14:00"
    Quando eu cancelo essa consulta sem motivo
    Então a resposta tem status 400
    E a consulta continua com status "SCHEDULED"

  Cenário: Motivo curto demais
    Dado uma consulta agendada para o paciente 1 com o dentista 2 em "2026-12-15T14:00"
    Quando eu cancelo essa consulta com o motivo "ok"
    Então a resposta tem status 400

  Cenário: Não cancelar consulta já cancelada
    Dado uma consulta cancelada para o paciente 1 com o dentista 2 em "2026-12-15T14:00"
    Quando eu cancelo essa consulta com o motivo "Paciente viajou"
    Então a resposta tem status 409

  Cenário: Não cancelar consulta cujo horário já passou
    Dado uma consulta agendada para o paciente 1 com o dentista 1 em "2026-12-10T08:00"
    Quando eu cancelo essa consulta com o motivo "Paciente não veio"
    Então a resposta tem status 409

  Cenário: Cancelamento libera o horário
    Dado uma consulta agendada para o paciente 1 com o dentista 2 em "2026-12-15T14:00"
    Quando eu cancelo essa consulta com o motivo "Paciente viajou"
    E eu consulto os horários livres do dentista 2 em "2026-12-15"
    Então os horários livres contêm "2026-12-15T14:00"

  Cenário: Horário liberado pode ser agendado de novo
    Dado uma consulta cancelada para o paciente 1 com o dentista 2 em "2026-12-15T14:00"
    Quando eu agendo o paciente 2 com o dentista 2 em "2026-12-15T14:00"
    Então a resposta tem status 201

  Cenário: Consulta inexistente
    Quando eu cancelo a consulta 999 com o motivo "Paciente viajou"
    Então a resposta tem status 404
