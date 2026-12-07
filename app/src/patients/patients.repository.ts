import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

export interface Patient {
  id: number;
  name: string;
  phone: string;
}

/** Pacientes vêm da carga inicial; o projeto só os consulta. */
@Injectable()
export class PatientsRepository {
  constructor(private readonly database: DatabaseService) {}

  findById(id: number): Patient | undefined {
    return this.database.get<Patient>('SELECT id, name, phone FROM patients WHERE id = ?', [id]);
  }
}
