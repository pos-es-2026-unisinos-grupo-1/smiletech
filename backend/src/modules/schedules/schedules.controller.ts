import { Controller, Get, Put, Body, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ScheduleStaffGuard } from './guards/schedule-staff.guard';
import { ScheduleAccessGuard } from './guards/schedule-access.guard';
import { ScheduleEditGuard } from './guards/schedule-edit.guard';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { SchedulesService } from './schedules.service';
import { UpsertScheduleDto } from './dto/upsert-schedule.dto';

@Controller('schedules')
@UseGuards(JwtAuthGuard)
export class SchedulesController {
  constructor(private readonly schedulesService: SchedulesService) {}

  @Get('dentists')
  @UseGuards(ScheduleStaffGuard)
  async listDentists(@GetUser('clinicId') clinicId: string) {
    return this.schedulesService.listDentists(clinicId);
  }

  @Get(':dentistId')
  @UseGuards(ScheduleAccessGuard)
  async getSchedule(
    @GetUser('clinicId') clinicId: string,
    @Param('dentistId') dentistId: string,
  ) {
    return this.schedulesService.getSchedule(clinicId, dentistId);
  }

  @Put(':dentistId')
  @UseGuards(ScheduleEditGuard)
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
