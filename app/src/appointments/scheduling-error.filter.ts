import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { AppointmentConflictError, SchedulingError } from './domain/scheduling-errors';

interface JsonResponse {
  status(code: number): { json(body: unknown): void };
}

/** Traduz erros do domínio de agendamento para o formato de erro da SPEC (seção 5). */
@Catch(SchedulingError)
export class SchedulingErrorFilter implements ExceptionFilter {
  catch(error: SchedulingError, host: ArgumentsHost): void {
    const conflict = error instanceof AppointmentConflictError;
    const statusCode = conflict ? HttpStatus.CONFLICT : HttpStatus.UNPROCESSABLE_ENTITY;

    host
      .switchToHttp()
      .getResponse<JsonResponse>()
      .status(statusCode)
      .json({
        statusCode,
        error: conflict ? 'Conflict' : 'Unprocessable Entity',
        message: error.message,
      });
  }
}
