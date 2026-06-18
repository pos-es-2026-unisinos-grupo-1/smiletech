import { Module } from '@nestjs/common';
import { PatientsController } from './patients.controller';
import { PatientsService } from './patients.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { StorageProvider } from './providers/storage.provider';
import { LocalStorageProvider } from './providers/local-storage.provider';

@Module({
  imports: [PrismaModule],
  controllers: [PatientsController],
  providers: [
    PatientsService,
    {
      provide: StorageProvider,
      useClass: LocalStorageProvider,
    },
  ],
})
export class PatientsModule {}
