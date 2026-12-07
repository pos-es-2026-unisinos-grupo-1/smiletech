import { ArgumentsHost, BadRequestException, NotFoundException } from '@nestjs/common';
import {
  AppointmentConflictError,
  OutsideScheduleError,
  PastTimeError,
  ScheduleNotConfiguredError,
} from '../../app/src/appointments/domain/scheduling-errors';
import { AllExceptionsFilter } from '../../app/src/common/all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();
  jest.spyOn(filter['logger'], 'error').mockImplementation(() => undefined);

  it.each([
    ['conflito', new AppointmentConflictError([]), 409, 'Conflict', 'já possui agendamento'],
    ['horário no passado', new PastTimeError(), 422, 'Unprocessable Entity', 'já passou'],
    ['fora da grade', new OutsideScheduleError(), 422, 'Unprocessable Entity', 'fora da grade'],
    ['grade não configurada', new ScheduleNotConfiguredError(), 422, 'Unprocessable Entity', 'não configurada'],
  ])('traduz erro de agendamento: %s', (_caso, error, statusCode, label, trecho) => {
    const body = filter.toBody(error);
    expect(body).toEqual({ statusCode, error: label, message: error.message });
    expect(body.message).toContain(trecho);
  });

  it('mantém status e mensagem de erros HTTP', () => {
    expect(filter.toBody(new NotFoundException('Dentista não encontrado.'))).toEqual({
      statusCode: 404,
      error: 'Not Found',
      message: 'Dentista não encontrado.',
    });
  });

  it('junta lista de mensagens num texto só', () => {
    const body = filter.toBody(new BadRequestException(['a: inválido.', 'b: inválido.']));
    expect(body.message).toBe('a: inválido.; b: inválido.');
  });

  it('traduz corpo grande demais', () => {
    expect(filter.toBody({ status: 413 })).toEqual({
      statusCode: 413,
      error: 'Payload Too Large',
      message: 'Corpo da requisição grande demais.',
    });
  });

  it.each([new Error('segredo interno'), 'texto solto', null, undefined])(
    'esconde o detalhe de erro inesperado: %p',
    (error) => {
      expect(filter.toBody(error)).toEqual({
        statusCode: 500,
        error: 'Internal Server Error',
        message: 'Erro interno. Tente de novo em instantes.',
      });
    },
  );

  it('escreve a resposta com o status do corpo', () => {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({ getResponse: () => ({ status }) }),
    } as unknown as ArgumentsHost;

    filter.catch(new PastTimeError(), host);

    expect(status).toHaveBeenCalledWith(422);
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 422 }));
  });
});
