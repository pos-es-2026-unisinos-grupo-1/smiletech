import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, Length } from 'class-validator';
import { DAY_PERIODS } from '../appointments/domain/day-period';
import type { DayPeriod } from '../appointments/domain/day-period';
import { IsLocalDate } from '../common/validators';
import { MAX_TEXT_LENGTH, MIN_TEXT_LENGTH } from './interpretation.service';

export class InterpretRequestDto {
  @ApiProperty({
    example: 'terça à tarde com a Dra. Ana',
    minLength: MIN_TEXT_LENGTH,
    maxLength: MAX_TEXT_LENGTH,
    description: 'Pedido de agendamento em texto livre',
  })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'text: informe o pedido em texto.' })
  @Length(MIN_TEXT_LENGTH, MAX_TEXT_LENGTH, {
    message: `text: informe de ${MIN_TEXT_LENGTH} a ${MAX_TEXT_LENGTH} caracteres.`,
  })
  text: string;

  @ApiPropertyOptional({
    example: '2026-12-10',
    description: 'Data usada para calcular "amanhã", "terça" etc. Padrão: hoje',
  })
  @IsOptional()
  @IsLocalDate()
  referenceDate?: string;
}

export class IntentDto {
  @ApiProperty({ example: 1, nullable: true, type: Number })
  dentistId: number | null;

  @ApiProperty({ example: 'Dra. Ana Lima', nullable: true, type: String })
  dentistName: string | null;

  @ApiProperty({ example: '2026-12-15', nullable: true, type: String })
  date: string | null;

  @ApiProperty({ enum: DAY_PERIODS, nullable: true, example: 'AFTERNOON' })
  period: DayPeriod | null;

  @ApiProperty({ example: null, nullable: true, type: String, description: 'HH:mm' })
  time: string | null;
}

export class InterpretationDto {
  @ApiProperty({ enum: ['llm', 'fallback'], description: 'Quem interpretou: o modelo ou as regras' })
  source: 'llm' | 'fallback';

  @ApiProperty({ example: 'qwen2.5:3b', nullable: true, type: String })
  model: string | null;

  @ApiProperty({ type: IntentDto })
  intent: IntentDto;

  @ApiProperty({ example: ['2026-12-15T12:00', '2026-12-15T12:30'], description: 'Até 5 horários livres' })
  suggestedSlots: string[];

  @ApiProperty({ example: [], description: 'O que não foi possível identificar' })
  warnings: string[];
}
