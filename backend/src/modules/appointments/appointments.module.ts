import { Module } from '@nestjs/common';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { Clock, SystemClock } from './providers/clock.provider';

@Module({
  imports: [PrismaModule],
  controllers: [AppointmentsController],
  providers: [AppointmentsService, { provide: Clock, useClass: SystemClock }],
  exports: [AppointmentsService],
})
export class AppointmentsModule {}
