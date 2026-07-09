import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { PatientsModule } from '../patients/patients.module';
// Futuramente
// import { AppointmentsModule } from '../appointments/appointments.module';
// import { InvoicesModule } from '../invoices/invoices.module';

@Module({
  imports: [
    PatientsModule,
    // AppointmentsModule,
    // InvoicesModule,
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}