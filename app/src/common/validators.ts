import { BadRequestException, PipeTransform } from '@nestjs/common';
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

/**
 * Valida o texto do id como veio na rota: só dígitos, sem zero à esquerda.
 * "2.0", "0x2", "2e0" e " 2" são recusados (um Number() os aceitaria como 2).
 */
export class PositiveIntPipe implements PipeTransform<unknown, number> {
  transform(value: unknown): number {
    if (typeof value !== 'string' || !/^[1-9]\d{0,14}$/.test(value)) {
      throw new BadRequestException('O id deve ser um número inteiro positivo.');
    }
    return Number(value);
  }
}

export const IdPipe = new PositiveIntPipe();
