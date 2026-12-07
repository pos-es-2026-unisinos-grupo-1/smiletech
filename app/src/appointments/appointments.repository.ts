import { Injectable } from '@nestjs/common';
import { parseLocalDateTime } from '../common/local-date-time';
import { DatabaseService, SqlValue } from '../database/database.service';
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

export const APPOINTMENT_STATUSES = ['SCHEDULED', 'CONFIRMED', 'CANCELLED'] as const;

export interface AppointmentFilters {
  /** Dia, no formato YYYY-MM-DD. */
  date?: string;
  dentistId?: number;
  status?: AppointmentStatus;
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

  markConfirmed(id: number, now: string): Appointment {
    this.database.run(
      "UPDATE appointments SET status = 'CONFIRMED', updated_at = ? WHERE id = ?",
      [now, id],
    );
    return this.findById(id) as Appointment;
  }

  /** Marca a consulta como cancelada e devolve o registro atualizado. */
  cancel(id: number, reason: string, now: string): Appointment {
    this.database.run(
      `UPDATE appointments SET status = 'CANCELLED', cancel_reason = ?, updated_at = ? WHERE id = ?`,
      [reason, now, id],
    );
    return this.findById(id) as Appointment;
  }

  findById(id: number): Appointment | undefined {
    const row = this.database.get<AppointmentRow>(
      `SELECT ${COLUMNS} FROM appointments WHERE id = ?`,
      [id],
    );
    return row ? toAppointment(row) : undefined;
  }

  list(filters: AppointmentFilters = {}): Appointment[] {
    // Os trechos de SQL são fixos; os valores entram sempre como parâmetros.
    const conditions: string[] = [];
    const params: SqlValue[] = [];
    if (filters.date !== undefined) {
      conditions.push('substr(starts_at, 1, 10) = ?');
      params.push(filters.date);
    }
    if (filters.dentistId !== undefined) {
      conditions.push('dentist_id = ?');
      params.push(filters.dentistId);
    }
    if (filters.status !== undefined) {
      conditions.push('status = ?');
      params.push(filters.status);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    return this.database
      .all<AppointmentRow>(
        `SELECT ${COLUMNS} FROM appointments ${where} ORDER BY starts_at, id`,
        params,
      )
      .map(toAppointment);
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
