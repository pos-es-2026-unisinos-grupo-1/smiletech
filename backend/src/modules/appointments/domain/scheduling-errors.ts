import type { BookedAppointment } from './rules/scheduling-rule';

export class SchedulingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class ScheduleNotConfiguredError extends SchedulingError {
  constructor() {
    super('Grade de horários não configurada para o dentista selecionado.');
  }
}

export class OutsideScheduleError extends SchedulingError {
  constructor() {
    super('Horário fora da grade de atendimento do dentista selecionado.');
  }
}

export class PastTimeError extends SchedulingError {
  constructor() {
    super('Não é possível agendar consultas em horário que já passou.');
  }
}

export class BlockedTimeError extends SchedulingError {
  constructor() {
    super('Horário bloqueado pelo dentista. Escolha outro horário.');
  }
}

export class AppointmentConflictError extends SchedulingError {
  constructor(readonly conflicts: readonly BookedAppointment[]) {
    super(
      'Conflito detectado: o dentista já possui agendamento neste horário. Deseja agendar mesmo assim?',
    );
  }
}
