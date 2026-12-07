import { Module } from '@nestjs/common';
import { DentistsModule } from '../dentists/dentists.module';
import { AppointmentsRepository } from './appointments.repository';
import { AvailabilityController } from './availability.controller';
import { AvailabilityService } from './availability.service';

@Module({
  imports: [DentistsModule],
  controllers: [AvailabilityController],
  providers: [AppointmentsRepository, AvailabilityService],
  exports: [AppointmentsRepository, AvailabilityService],
})
export class AppointmentsModule {}
