import { Injectable, NotFoundException } from '@nestjs/common';
import type { WorkingHours } from '../appointments/domain/working-day';
import { Dentist, DentistsRepository } from './dentists.repository';

export interface DentistWithSchedule extends Dentist {
  workingHours: WorkingHours[];
}

@Injectable()
export class DentistsService {
  constructor(private readonly repository: DentistsRepository) {}

  list(): DentistWithSchedule[] {
    return this.repository.findAll().map((dentist) => ({
      ...dentist,
      workingHours: this.repository.findWorkingHours(dentist.id),
    }));
  }

  getOrFail(id: number): Dentist {
    const dentist = this.repository.findById(id);
    if (!dentist) {
      throw new NotFoundException('Dentista não encontrado.');
    }
    return dentist;
  }

  workingHoursOf(dentistId: number): WorkingHours[] {
    return this.repository.findWorkingHours(dentistId);
  }
}
