import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AllowPatient } from '../auth/decorators/allow-patient.decorator';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { BffService } from './bff.service';

@Controller('v1/bff')
@UseGuards(JwtAuthGuard)
@AllowPatient()
export class BffController {
  constructor(private readonly bffService: BffService) {}

  @Get('profile')
  getProfile(@GetUser('userId') patientId: string) {
    return this.bffService.getProfile(patientId);
  }

  @Get('agenda')
  getAgenda(@GetUser('userId') patientId: string) {
    return this.bffService.getAgenda(patientId);
  }

  @Get('financeiro')
  getFinanceiro(@GetUser('userId') patientId: string) {
    return this.bffService.getFinanceiro(patientId);
  }

  @Get('documentos')
  getDocumentos(@GetUser('userId') patientId: string) {
    return this.bffService.getDocumentos(patientId);
  }
}
