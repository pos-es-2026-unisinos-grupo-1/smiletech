import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { AppointmentsModule } from './appointments/appointments.module';
import { AllExceptionsFilter } from './common/all-exceptions.filter';
import { ApiKeyGuard } from './common/api-key.guard';
import { CommonModule } from './common/common.module';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { DentistsModule } from './dentists/dentists.module';
import { HealthController } from './health/health.controller';
import { InterpretationModule } from './interpretation/interpretation.module';

@Module({
  imports: [
    ConfigModule,
    CommonModule,
    DatabaseModule,
    DentistsModule,
    AppointmentsModule,
    InterpretationModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: ApiKeyGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
