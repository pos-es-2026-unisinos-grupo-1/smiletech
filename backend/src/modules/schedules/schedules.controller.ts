import { Controller, Get, Put, Body, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminRoleGuard } from '../auth/guards/admin-role.guard';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { SchedulesService } from './schedules.service';
import { UpsertScheduleDto } from './dto/upsert-schedule.dto';

@Controller('schedules')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
export class SchedulesController {
  constructor(private readonly schedulesService: SchedulesService) {}

  @Get('dentists')
  async listDentists(@GetUser('clinicId') clinicId: string) {
    return this.schedulesService.listDentists(clinicId);
  }

  @Get(':dentistId')
  async getSchedule(
    @GetUser('clinicId') clinicId: string,
    @Param('dentistId') dentistId: string,
  ) {
    return this.schedulesService.getSchedule(clinicId, dentistId);
  }

  @Put(':dentistId')
  async upsertSchedule(
    @GetUser('clinicId') clinicId: string,
    @Param('dentistId') dentistId: string,
    @Body() body: UpsertScheduleDto,
  ) {
    return this.schedulesService.upsertSchedule(
      clinicId,
      dentistId,
      body.days,
    );
  }
}
