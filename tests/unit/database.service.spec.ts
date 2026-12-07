import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseService } from '../../app/src/database/database.service';
import { TEST_CONFIG } from '../support/test-app';

describe('DatabaseService', () => {
  let database: DatabaseService;

  beforeEach(() => {
    database = new DatabaseService(TEST_CONFIG);
  });

  afterEach(() => database.onModuleDestroy());

  it('cria o esquema e a carga inicial da SPEC', () => {
    const count = (table: string) =>
      database.get<{ total: number }>(`SELECT COUNT(*) AS total FROM ${table}`)?.total;

    expect(count('dentists')).toBe(4);
    expect(count('patients')).toBe(5);
    expect(count('working_hours')).toBe(5 + 2 + 3 + 4);
    expect(count('appointments')).toBe(0);
  });

  it('guarda a grade do Dr. Bruno só em terça e quinta', () => {
    const days = database
      .all<{ day_of_week: number }>(
        'SELECT day_of_week FROM working_hours WHERE dentist_id = ? ORDER BY day_of_week',
        [2],
      )
      .map((row) => row.day_of_week);
    expect(days).toEqual([2, 4]);
  });

  it('devolve o id gerado e o número de linhas afetadas', () => {
    const result = database.run('INSERT INTO patients (name, phone) VALUES (?, ?)', [
      'Paciente Seis',
      '(51) 90000-0006',
    ]);
    expect(result).toEqual({ changes: 1, lastInsertRowid: 6 });
  });

  it('recusa função assíncrona na transação e não grava nada', () => {
    const asyncWork = (async () => {
      database.run('INSERT INTO patients (name, phone) VALUES (?, ?)', ['Temporário', 'x']);
    }) as unknown as () => void;

    expect(() => database.transaction(asyncWork)).toThrow(/não aceita função assíncrona/);
    expect(database.get<{ total: number }>('SELECT COUNT(*) AS total FROM patients')?.total).toBe(5);
  });

  it('desfaz a transação quando há erro', () => {
    expect(() =>
      database.transaction(() => {
        database.run('INSERT INTO patients (name, phone) VALUES (?, ?)', ['Temporário', 'x']);
        throw new Error('falha no meio');
      }),
    ).toThrow('falha no meio');

    expect(database.get<{ total: number }>('SELECT COUNT(*) AS total FROM patients')?.total).toBe(5);
  });

  it('recusa status fora do domínio', () => {
    expect(() =>
      database.run(
        `INSERT INTO appointments (dentist_id, patient_id, starts_at, duration_minutes, status, created_at, updated_at)
         VALUES (1, 1, '2026-12-15T08:00', 30, 'INVALIDO', 'x', 'x')`,
      ),
    ).toThrow();
  });

  it('não repete a carga inicial ao reabrir um banco em arquivo', () => {
    const dir = mkdtempSync(join(tmpdir(), 'agenda-ia-'));
    const config = { ...TEST_CONFIG, databasePath: join(dir, 'sub', 'agenda.db') };
    let second: DatabaseService | undefined;
    try {
      new DatabaseService(config).onModuleDestroy();
      second = new DatabaseService(config);
      expect(second.get<{ total: number }>('SELECT COUNT(*) AS total FROM dentists')?.total).toBe(4);
    } finally {
      // Fechar antes de apagar: no Windows, arquivo aberto faz o rmSync falhar e esconde o erro real.
      second?.onModuleDestroy();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
