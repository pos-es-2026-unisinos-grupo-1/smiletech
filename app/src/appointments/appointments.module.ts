import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { DentistsModule } from '../dentists/dentists.module';
import { PatientsRepository } from '../patients/patients.repository';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsRepository } from './appointments.repository';
import { AppointmentsService } from './appointments.service';
import { AvailabilityController } from './availability.controller';
import { AvailabilityService } from './availability.service';
import { SchedulingErrorFilter } from './scheduling-error.filter';

@Module({
  imports: [DentistsModule],
  controllers: [AvailabilityController, AppointmentsController],
  providers: [
    AppointmentsRepository,
    PatientsRepository,
    AvailabilityService,
    AppointmentsService,
    { provide: APP_FILTER, useClass: SchedulingErrorFilter },
  ],
  exports: [AppointmentsRepository, AvailabilityService, AppointmentsService],
})
export class AppointmentsModule {}
