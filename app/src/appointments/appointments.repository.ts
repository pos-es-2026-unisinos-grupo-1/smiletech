import { Injectable } from '@nestjs/common';
import { parseLocalDateTime } from '../common/local-date-time';
import { DatabaseService } from '../database/database.service';
import type { BookedAppointment } from './domain/rules/scheduling-rule';

export type AppointmentStatus = 'SCHEDULED' | 'CONFIRMED' | 'CANCELLED';

export interface Appointment {
  id: number;
  dentistId: number;
  patientId: number;
  startsAt: string;
  durationMinutes: number;
  status: AppointmentStatus;
  notes: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NewAppointment {
  dentistId: number;
  patientId: number;
  startsAt: string;
  durationMinutes: number;
  status: AppointmentStatus;
  notes?: string | null;
  cancelReason?: string | null;
  now: string;
}

interface AppointmentRow {
  id: number;
  dentist_id: number;
  patient_id: number;
  starts_at: string;
  duration_minutes: number;
  status: AppointmentStatus;
  notes: string | null;
  cancel_reason: string | null;
  created_at: string;
  updated_at: string;
}

const COLUMNS =
  'id, dentist_id, patient_id, starts_at, duration_minutes, status, notes, cancel_reason, created_at, updated_at';

const toAppointment = (row: AppointmentRow): Appointment => ({
  id: row.id,
  dentistId: row.dentist_id,
  patientId: row.patient_id,
  startsAt: row.starts_at,
  durationMinutes: row.duration_minutes,
  status: row.status,
  notes: row.notes,
  cancelReason: row.cancel_reason,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

@Injectable()
export class AppointmentsRepository {
  constructor(private readonly database: DatabaseService) {}

  insert(data: NewAppointment): Appointment {
    const result = this.database.run(
      `INSERT INTO appointments (dentist_id, patient_id, starts_at, duration_minutes, status, notes, cancel_reason, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.dentistId,
        data.patientId,
        data.startsAt,
        data.durationMinutes,
        data.status,
        data.notes ?? null,
        data.cancelReason ?? null,
        data.now,
        data.now,
      ],
    );
    return this.findById(result.lastInsertRowid) as Appointment;
  }

  findById(id: number): Appointment | undefined {
    const row = this.database.get<AppointmentRow>(
      `SELECT ${COLUMNS} FROM appointments WHERE id = ?`,
      [id],
    );
    return row ? toAppointment(row) : undefined;
  }

  /** Consultas do dentista num dia (YYYY-MM-DD), em qualquer status, no formato que o domínio espera. */
  findBookedOnDay(dentistId: number, day: string): BookedAppointment[] {
    return this.database
      .all<AppointmentRow>(
        `SELECT ${COLUMNS} FROM appointments WHERE dentist_id = ? AND substr(starts_at, 1, 10) = ? ORDER BY starts_at`,
        [dentistId, day],
      )
      .map((row) => ({
        id: row.id,
        scheduledAt: parseLocalDateTime(row.starts_at) as Date,
        durationMinutes: row.duration_minutes,
        status: row.status,
      }));
  }
}
