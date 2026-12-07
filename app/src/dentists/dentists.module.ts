import { Module } from '@nestjs/common';
import { DentistsController } from './dentists.controller';
import { DentistsRepository } from './dentists.repository';
import { DentistsService } from './dentists.service';

@Module({
  controllers: [DentistsController],
  providers: [DentistsRepository, DentistsService],
  exports: [DentistsService],
})
export class DentistsModule {}
