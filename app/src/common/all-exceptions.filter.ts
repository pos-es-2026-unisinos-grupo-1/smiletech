import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { STATUS_CODES } from 'node:http';

export interface ErrorBody {
  statusCode: number;
  error: string;
  message: string;
}

interface JsonResponse {
  status(code: number): { json(body: unknown): void };
}

/** Mensagens que o leitor de corpo e de rota do Express produz (JSON malformado, % inválido na URL). */
const PARSER_MESSAGE = /JSON|Unexpected (token|end|number|string)|URI malformed|Failed to decode/i;

/** Formato único de erro da SPEC (seção 5). */
export function errorBody(statusCode: number, message: string): ErrorBody {
  return { statusCode, error: STATUS_CODES[statusCode] ?? 'Error', message };
}

function messageOf(exception: HttpException): string {
  const response = exception.getResponse();
  if (typeof response === 'string') {
    return response;
  }
  const message = (response as { message?: unknown }).message;
  if (Array.isArray(message)) {
    return message.join('; ');
  }
  return typeof message === 'string' ? message : exception.message;
}

/**
 * Garante que toda resposta de erro saia como { statusCode, error, message },
 * em português, inclusive erros inesperados e erros do leitor de JSON.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Erro');

  catch(exception: unknown, host: ArgumentsHost): void {
    const body = this.toBody(exception);
    host.switchToHttp().getResponse<JsonResponse>().status(body.statusCode).json(body);
  }

  protected toBody(exception: unknown): ErrorBody {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const message = messageOf(exception);
      // O Nest responde "Cannot GET /x" para rota inexistente.
      if (status === 404 && message.startsWith('Cannot ')) {
        return errorBody(status, 'Rota não encontrada.');
      }
      // O Nest converte erro do leitor de JSON em BadRequestException com a mensagem original, em inglês.
      if (status === 400 && PARSER_MESSAGE.test(message)) {
        return errorBody(status, 'Corpo da requisição inválido: envie JSON bem formado.');
      }
      return errorBody(status, message);
    }

    // Erros do leitor de corpo (JSON malformado, corpo grande demais) chegam com status 4xx.
    const status = (exception as { status?: unknown } | null)?.status;
    if (typeof status === 'number' && status >= 400 && status < 500) {
      return errorBody(
        status,
        status === 413
          ? 'Corpo da requisição grande demais.'
          : 'Corpo da requisição inválido: envie JSON bem formado.',
      );
    }

    // O detalhe fica só no log; o cliente não recebe mensagem interna.
    this.logger.error(exception instanceof Error ? (exception.stack ?? exception.message) : String(exception));
    return errorBody(500, 'Erro interno. Tente de novo em instantes.');
  }
}
