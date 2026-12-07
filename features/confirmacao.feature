# language: pt
Funcionalidade: Confirmar consulta
  Para reduzir faltas
  Como recepcionista
  Quero registrar que o paciente confirmou a presença

  Contexto:
    Dado a carga inicial de dentistas e pacientes
    E que agora é "2026-12-10T09:00"

  Cenário: Confirmar consulta agendada
    Dado uma consulta agendada para o paciente 1 com o dentista 2 em "2026-12-15T14:00"
    Quando eu confirmo essa consulta
    Então a resposta tem status 200
    E a consulta tem status "CONFIRMED"

  Cenário: Confirmar consulta já confirmada não muda nada
    Dado uma consulta confirmada para o paciente 1 com o dentista 2 em "2026-12-15T14:00"
    Quando eu confirmo essa consulta
    Então a resposta tem status 200
    E a consulta tem status "CONFIRMED"

  Cenário: Não confirmar consulta cancelada
    Dado uma consulta cancelada para o paciente 1 com o dentista 2 em "2026-12-15T14:00"
    Quando eu confirmo essa consulta
    Então a resposta tem status 409

  Cenário: Consulta inexistente
    Quando eu confirmo a consulta 999
    Então a resposta tem status 404
