import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ScheduleBlockGuard } from './guards/schedule-block.guard';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { ScheduleBlocksService } from './schedule-blocks.service';
import { CreateScheduleBlockDto } from './dto/create-schedule-block.dto';

@Controller('schedule-blocks')
@UseGuards(JwtAuthGuard, ScheduleBlockGuard)
export class ScheduleBlocksController {
  constructor(private readonly scheduleBlocksService: ScheduleBlocksService) {}

  @Get()
  async list(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('dentistId') dentistId?: string,
    @Query('viewAll') viewAll?: string,
  ) {
    return this.scheduleBlocksService.findAll(clinicId, userId, role, {
      startDate,
      endDate,
      dentistId,
      viewAll: viewAll === 'true',
    });
  }

  @Post()
  async create(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @Body() body: CreateScheduleBlockDto,
  ) {
    const block = await this.scheduleBlocksService.create(
      clinicId,
      userId,
      role,
      body,
    );
    return {
      message: 'Horário bloqueado com sucesso.',
      block,
    };
  }

  @Delete(':id')
  async remove(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @Param('id') id: string,
  ) {
    return this.scheduleBlocksService.remove(clinicId, userId, role, id);
  }
}
