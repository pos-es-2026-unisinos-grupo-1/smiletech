import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { MailModule } from './modules/mail/mail.module';
import { UsersModule } from './modules/users/users.module';
import { PatientsModule } from './modules/patients/patients.module';
import { ClinicsModule } from './modules/clinics/clinics.module';
import { AppointmentsModule } from './modules/appointments/appointments.module';
import { SchedulesModule } from './modules/schedules/schedules.module';
import { ScheduleBlocksModule } from './modules/schedule-blocks/schedule-blocks.module';
import { FinancialModule } from './modules/financial/financial.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { ClinicActiveGuard } from './common/guards/clinic-active.guard';
import { BffModule } from './modules/bff/bff.module';
import { validateEnvironment } from './config/environment';
import { HealthController } from './health/health.controller';
import { RedisModule } from './infrastructure/redis/redis.module';
import { MessagingModule } from './infrastructure/messaging/messaging.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnvironment,
      // Carrega o .env da raiz do monorepo. Não sobrescreve variáveis já
      // definidas no container (ex.: DATABASE_URL), apenas preenche as ausentes
      // como SMTP_HOST/SMTP_PORT usadas pelo envio de e-mail.
      envFilePath: ['../.env'],
    }),
    PrismaModule,
    RedisModule,
    MessagingModule,
    AuthModule,
    MailModule,
    UsersModule,
    PatientsModule,
    ClinicsModule,
    AppointmentsModule,
    SchedulesModule,
    ScheduleBlocksModule,
    FinancialModule,
    DashboardModule,
    BffModule,
  ],
  controllers: [AppController, HealthController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ClinicActiveGuard,
    },
  ],
})
export class AppModule {}
