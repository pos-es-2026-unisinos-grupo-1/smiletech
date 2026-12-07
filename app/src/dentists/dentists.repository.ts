import { Injectable } from '@nestjs/common';
import type { WorkingHours } from '../appointments/domain/working-day';
import { DatabaseService } from '../database/database.service';

export interface Dentist {
  id: number;
  name: string;
  specialty: string;
}

interface WorkingHoursRow {
  dentist_id: number;
  day_of_week: number;
  start_time: string;
  end_time: string;
  slot_minutes: number;
}

const toWorkingHours = (row: WorkingHoursRow): WorkingHours => ({
  dayOfWeek: row.day_of_week,
  startTime: row.start_time,
  endTime: row.end_time,
  slotIntervalMinutes: row.slot_minutes,
});

@Injectable()
export class DentistsRepository {
  constructor(private readonly database: DatabaseService) {}

  findAll(): Dentist[] {
    return this.database.all<Dentist>('SELECT id, name, specialty FROM dentists ORDER BY id');
  }

  findById(id: number): Dentist | undefined {
    return this.database.get<Dentist>('SELECT id, name, specialty FROM dentists WHERE id = ?', [id]);
  }

  findWorkingHours(dentistId: number): WorkingHours[] {
    return this.database
      .all<WorkingHoursRow>(
        'SELECT dentist_id, day_of_week, start_time, end_time, slot_minutes FROM working_hours WHERE dentist_id = ? ORDER BY day_of_week',
        [dentistId],
      )
      .map(toWorkingHours);
  }
}
