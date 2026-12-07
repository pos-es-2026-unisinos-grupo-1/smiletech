import { ApiProperty } from '@nestjs/swagger';

export class WorkingHoursDto {
  @ApiProperty({ example: 2, description: '0 = domingo … 6 = sábado' })
  dayOfWeek: number;

  @ApiProperty({ example: '13:00' })
  startTime: string;

  @ApiProperty({ example: '19:00' })
  endTime: string;

  @ApiProperty({ example: 60, description: 'Duração de cada horário, em minutos' })
  slotIntervalMinutes: number;
}

export class DentistDto {
  @ApiProperty({ example: 2 })
  id: number;

  @ApiProperty({ example: 'Dr. Bruno Souza' })
  name: string;

  @ApiProperty({ example: 'Endodontia' })
  specialty: string;

  @ApiProperty({ type: [WorkingHoursDto] })
  workingHours: WorkingHoursDto[];
}
