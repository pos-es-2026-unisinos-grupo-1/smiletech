export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS dentists (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  specialty TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS working_hours (
  id INTEGER PRIMARY KEY,
  dentist_id INTEGER NOT NULL REFERENCES dentists(id),
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  slot_minutes INTEGER NOT NULL CHECK (slot_minutes > 0),
  UNIQUE (dentist_id, day_of_week)
);

CREATE TABLE IF NOT EXISTS patients (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS appointments (
  id INTEGER PRIMARY KEY,
  dentist_id INTEGER NOT NULL REFERENCES dentists(id),
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  starts_at TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  status TEXT NOT NULL CHECK (status IN ('SCHEDULED', 'CONFIRMED', 'CANCELLED')),
  notes TEXT,
  cancel_reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_appointments_dentist_start
  ON appointments (dentist_id, starts_at);
`;
