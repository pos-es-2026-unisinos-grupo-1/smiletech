import {
  Controller,
  Get,
  UseGuards,
  Post,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  Query,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AllowPatient } from '../auth/decorators/allow-patient.decorator';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { BffService, CreateAppointmentBody } from './bff.service';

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

  @Get('notifications')
  getPendingNotifications(@GetUser('userId') patientId: string) {
    return this.bffService.getPendingNotifications(patientId);
  }

  @Post('notifications/:id/consume')
  @HttpCode(HttpStatus.OK)
  consumeNotification(
    @GetUser('userId') patientId: string,
    @Param('id') notificationId: string,
  ) {
    return this.bffService.consumeNotification(patientId, notificationId);
  }

  @Get('agenda/dentistas')
  getDentists(@GetUser('userId') patientId: string) {
    return this.bffService.getDentists(patientId);
  }

  @Get('agenda/slots')
  getAvailableSlots(
    @GetUser('userId') patientId: string,
    @Query('dentistId') dentistId: string,
    @Query('date') date: string,
  ) {
    return this.bffService.getAvailableSlots(patientId, dentistId, date);
  }

  @Post('agenda')
  createAppointment(
    @GetUser('userId') patientId: string,
    @Body() body: CreateAppointmentBody,
  ) {
    return this.bffService.createAppointment(patientId, body);
  }

  @Get('agenda/:id')
  getAppointmentDetail(
    @GetUser('userId') patientId: string,
    @Param('id') id: string,
  ) {
    return this.bffService.getAppointmentDetail(patientId, id);
  }

  @Get('financeiro')
  getFinanceiro(@GetUser('userId') patientId: string) {
    return this.bffService.getFinanceiro(patientId);
  }

  @Get('documentos')
  getDocumentos(@GetUser('userId') patientId: string) {
    return this.bffService.getDocumentos(patientId);
  }

  @Post('checkin')
  @HttpCode(HttpStatus.OK)
  checkin(
    @GetUser('userId') patientId: string,
    @Body()
    body: {
      latitude?: number;
      longitude?: number;
      clinicId?: string;
      type: 'proximity' | 'qr';
    },
  ) {
    return this.bffService.checkin(patientId, body);
  }

  @Post('biometrics/register')
  @HttpCode(HttpStatus.OK)
  registerBiometrics(
    @GetUser('userId') patientId: string,
    @Body('publicKey') publicKey: string,
    @Body('deviceName') deviceName?: string,
  ) {
    return this.bffService.registerBiometrics(patientId, publicKey, deviceName);
  }
}
