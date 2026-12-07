import { BadRequestException, ParseIntPipe } from '@nestjs/common';
import { registerDecorator, ValidationOptions } from 'class-validator';
import { parseLocalDate, parseLocalDateTime } from './local-date-time';

function localDecorator(
  name: string,
  parse: (value: unknown) => Date | null,
  defaultMessage: string,
) {
  return (options?: ValidationOptions) =>
    (target: object, propertyName: string): void => {
      registerDecorator({
        name,
        target: target.constructor,
        propertyName,
        options: { message: `${propertyName}: ${defaultMessage}`, ...options },
        validator: { validate: (value: unknown) => parse(value) !== null },
      });
    };
}

/** Valida "YYYY-MM-DD" e recusa datas que não existem. */
export const IsLocalDate = localDecorator(
  'isLocalDate',
  parseLocalDate,
  'use uma data válida no formato YYYY-MM-DD.',
);

/** Valida "YYYY-MM-DDTHH:mm" em hora local da clínica. */
export const IsLocalDateTime = localDecorator(
  'isLocalDateTime',
  parseLocalDateTime,
  'use data e hora válidas no formato YYYY-MM-DDTHH:mm.',
);

/** Pipe para ids na rota, com mensagem em português. */
export const IdPipe = new ParseIntPipe({
  exceptionFactory: () => new BadRequestException('O id deve ser um número inteiro.'),
});
