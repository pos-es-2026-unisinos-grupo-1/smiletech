import { Module } from '@nestjs/common';
import { DentistsModule } from '../dentists/dentists.module';
import { PatientsRepository } from '../patients/patients.repository';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsRepository } from './appointments.repository';
import { AppointmentsService } from './appointments.service';
import { AvailabilityController } from './availability.controller';
import { AvailabilityService } from './availability.service';

@Module({
  imports: [DentistsModule],
  controllers: [AvailabilityController, AppointmentsController],
  providers: [
    AppointmentsRepository,
    PatientsRepository,
    AvailabilityService,
    AppointmentsService,
  ],
  exports: [AppointmentsRepository, AvailabilityService, AppointmentsService],
})
export class AppointmentsModule {}
