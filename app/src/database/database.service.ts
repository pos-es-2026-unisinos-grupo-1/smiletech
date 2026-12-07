import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { APP_CONFIG } from '../config/app-config';
import type { AppConfig } from '../config/app-config';
import { SCHEMA_SQL } from './schema';
import { SEED_DENTISTS, SEED_PATIENTS } from './seed';

export type SqlValue = string | number | bigint | null;

export interface RunResult {
  changes: number;
  lastInsertRowid: number;
}

/**
 * Único ponto do projeto que conhece o node:sqlite (ADR 0001).
 * Toda consulta usa parâmetros; nunca concatene valores no SQL.
 */
@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly db: DatabaseSync;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    if (config.databasePath !== ':memory:') {
      mkdirSync(dirname(config.databasePath), { recursive: true });
    }
    this.db = new DatabaseSync(config.databasePath);
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec(SCHEMA_SQL);
    this.seedIfEmpty();
  }

  all<T>(sql: string, params: SqlValue[] = []): T[] {
    return this.db.prepare(sql).all(...params) as T[];
  }

  get<T>(sql: string, params: SqlValue[] = []): T | undefined {
    return this.db.prepare(sql).get(...params) as T | undefined;
  }

  run(sql: string, params: SqlValue[] = []): RunResult {
    const result = this.db.prepare(sql).run(...params);
    return {
      changes: Number(result.changes),
      lastInsertRowid: Number(result.lastInsertRowid),
    };
  }

  /**
   * Executa fn numa transação; desfaz tudo se fn lançar erro.
   * fn precisa ser síncrona: com uma função async o COMMIT rodaria antes do fim dela.
   */
  transaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      const result = fn();
      if (result instanceof Promise) {
        throw new TypeError('DatabaseService.transaction não aceita função assíncrona.');
      }
      this.db.exec('COMMIT;');
      return result;
    } catch (error) {
      try {
        this.db.exec('ROLLBACK;');
      } catch {
        // O SQLite já pode ter desfeito a transação; o erro que importa é o original.
      }
      throw error;
    }
  }

  onModuleDestroy(): void {
    this.db.close();
  }

  private seedIfEmpty(): void {
    const row = this.get<{ total: number }>('SELECT COUNT(*) AS total FROM dentists');
    if (row && row.total > 0) {
      return;
    }
    this.transaction(() => {
      for (const dentist of SEED_DENTISTS) {
        this.run('INSERT INTO dentists (id, name, specialty) VALUES (?, ?, ?)', [
          dentist.id,
          dentist.name,
          dentist.specialty,
        ]);
        for (const day of dentist.days) {
          this.run(
            'INSERT INTO working_hours (dentist_id, day_of_week, start_time, end_time, slot_minutes) VALUES (?, ?, ?, ?, ?)',
            [dentist.id, day, dentist.startTime, dentist.endTime, dentist.slotMinutes],
          );
        }
      }
      for (const patient of SEED_PATIENTS) {
        this.run('INSERT INTO patients (id, name, phone) VALUES (?, ?, ?)', [
          patient.id,
          patient.name,
          patient.phone,
        ]);
      }
    });
  }
}
