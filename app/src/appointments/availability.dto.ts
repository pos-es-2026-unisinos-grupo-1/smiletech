import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { IsLocalDate } from '../common/validators';
import { DAY_PERIODS } from './domain/day-period';
import type { DayPeriod } from './domain/day-period';

export class AvailableSlotsQueryDto {
  @ApiProperty({ example: '2026-12-15', description: 'Dia desejado, em hora local da clínica' })
  @IsLocalDate()
  date: string;

  @ApiPropertyOptional({ enum: DAY_PERIODS, description: 'Manhã (até 11:59), tarde (12:00–17:59) ou noite (18:00 em diante)' })
  @IsOptional()
  @IsIn(DAY_PERIODS, { message: 'period: use MORNING, AFTERNOON ou EVENING.' })
  period?: DayPeriod;
}

export class AvailableSlotsDto {
  @ApiProperty({ example: 2 })
  dentistId: number;

  @ApiProperty({ example: '2026-12-15' })
  date: string;

  @ApiProperty({ example: ['2026-12-15T13:00', '2026-12-15T14:00'] })
  slots: string[];
}
