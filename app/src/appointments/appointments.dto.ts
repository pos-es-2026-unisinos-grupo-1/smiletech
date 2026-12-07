import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Length, MaxLength, Min } from 'class-validator';
import { IsLocalDate, IsLocalDateTime } from '../common/validators';
import { APPOINTMENT_STATUSES } from './appointments.repository';
import type { AppointmentStatus } from './appointments.repository';

export class CreateAppointmentDto {
  @ApiProperty({ example: 2 })
  @IsInt({ message: 'dentistId: informe um número inteiro.' })
  @Min(1, { message: 'dentistId: informe um número inteiro positivo.' })
  dentistId: number;

  @ApiProperty({ example: 1 })
  @IsInt({ message: 'patientId: informe um número inteiro.' })
  @Min(1, { message: 'patientId: informe um número inteiro positivo.' })
  patientId: number;

  @ApiProperty({ example: '2026-12-15T14:00', description: 'Hora local da clínica' })
  @IsLocalDateTime()
  startsAt: string;

  @ApiPropertyOptional({ example: 'Primeira consulta', maxLength: 500 })
  @IsOptional()
  @IsString({ message: 'notes: informe um texto.' })
  @MaxLength(500, { message: 'notes: use no máximo 500 caracteres.' })
  notes?: string;
}

export class CancelAppointmentDto {
  @ApiProperty({ example: 'Paciente viajou', minLength: 3, maxLength: 200 })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'reason: informe o motivo do cancelamento.' })
  @Length(3, 200, { message: 'reason: use de 3 a 200 caracteres.' })
  reason: string;
}

export class ListAppointmentsQueryDto {
  @ApiPropertyOptional({ example: '2026-12-15' })
  @IsOptional()
  @IsLocalDate()
  date?: string;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'dentistId: informe um número inteiro.' })
  @Min(1, { message: 'dentistId: informe um número inteiro positivo.' })
  dentistId?: number;

  @ApiPropertyOptional({ enum: APPOINTMENT_STATUSES })
  @IsOptional()
  @IsIn(APPOINTMENT_STATUSES, { message: 'status: use SCHEDULED, CONFIRMED ou CANCELLED.' })
  status?: AppointmentStatus;
}

export class AppointmentDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 2 })
  dentistId: number;

  @ApiProperty({ example: 1 })
  patientId: number;

  @ApiProperty({ example: '2026-12-15T14:00' })
  startsAt: string;

  @ApiProperty({ example: 60 })
  durationMinutes: number;

  @ApiProperty({ enum: APPOINTMENT_STATUSES })
  status: AppointmentStatus;

  @ApiProperty({ nullable: true, type: String, example: null })
  notes: string | null;

  @ApiProperty({ nullable: true, type: String, example: null })
  cancelReason: string | null;

  @ApiProperty({ example: '2026-12-10T09:00' })
  createdAt: string;

  @ApiProperty({ example: '2026-12-10T09:00' })
  updatedAt: string;
}
