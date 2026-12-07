# language: pt
Funcionalidade: Agendar e listar consultas
  Para organizar o atendimento da clínica
  Como recepcionista
  Quero agendar consultas respeitando a grade do dentista

  Contexto:
    Dado a carga inicial de dentistas e pacientes
    E que agora é "2026-12-10T09:00"

  Cenário: Agendar em horário livre
    Quando eu agendo o paciente 1 com o dentista 2 em "2026-12-15T14:00"
    Então a resposta tem status 201
    E a consulta tem status "SCHEDULED"
    E a consulta tem duração de 60 minutos

  Cenário: Consulta agendada aparece na listagem do dia
    Dado uma consulta agendada para o paciente 1 com o dentista 2 em "2026-12-15T14:00"
    E uma consulta agendada para o paciente 2 com o dentista 1 em "2026-12-16T10:00"
    Quando eu listo as consultas de "2026-12-15"
    Então a resposta tem status 200
    E a lista de consultas tem 1 itens

  Cenário: Recusar horário no passado
    Quando eu agendo o paciente 1 com o dentista 1 em "2026-12-09T10:00"
    Então a resposta tem status 422
    E a mensagem de erro contém "já passou"

  Cenário: Recusar dia fora da grade do dentista
    Quando eu agendo o paciente 1 com o dentista 2 em "2026-12-16T14:00"
    Então a resposta tem status 422
    E a mensagem de erro contém "fora da grade"

  Cenário: Recusar horário desalinhado com o intervalo da grade
    Quando eu agendo o paciente 1 com o dentista 2 em "2026-12-15T13:30"
    Então a resposta tem status 422

  Cenário: Recusar conflito com outra consulta
    Dado uma consulta agendada para o paciente 1 com o dentista 2 em "2026-12-15T14:00"
    Quando eu agendo o paciente 2 com o dentista 2 em "2026-12-15T14:00"
    Então a resposta tem status 409
    E a mensagem de erro contém "já possui agendamento"

  Cenário: Paciente inexistente
    Quando eu agendo o paciente 99 com o dentista 2 em "2026-12-15T14:00"
    Então a resposta tem status 404

  Cenário: Dentista inexistente
    Quando eu agendo o paciente 1 com o dentista 99 em "2026-12-15T14:00"
    Então a resposta tem status 404

  Cenário: Campo obrigatório ausente
    Quando eu envio um agendamento sem o campo "startsAt"
    Então a resposta tem status 400
