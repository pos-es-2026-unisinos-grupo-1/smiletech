import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AppointmentManagerGuard } from './guards/appointment-manager.guard';
import { CalendarViewerGuard } from './guards/calendar-viewer.guard';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { AppointmentsService } from './appointments.service';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { CancelAppointmentDto } from './dto/cancel-appointment.dto';

@Controller('appointments')
@UseGuards(JwtAuthGuard)
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Get('calendar')
  @UseGuards(CalendarViewerGuard)
  async calendar(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('dentistId') dentistId?: string,
    @Query('viewAll') viewAll?: string,
  ) {
    return this.appointmentsService.findForCalendar(clinicId, userId, role, {
      startDate,
      endDate,
      dentistId,
      viewAll: viewAll === 'true',
    });
  }

  @Get('dentists')
  @UseGuards(CalendarViewerGuard)
  async listDentists(@GetUser('clinicId') clinicId: string) {
    return this.appointmentsService.listDentists(clinicId);
  }

  @Get()
  @UseGuards(AppointmentManagerGuard)
  async list(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('dentistId') dentistId?: string,
    @Query('status') status?: string,
  ) {
    const effectiveDentistId = role === 'DENTIST' ? userId : dentistId;

    return this.appointmentsService.findAll(clinicId, {
      startDate,
      endDate,
      dentistId: effectiveDentistId,
      status,
    });
  }

  @Get('available-slots')
  @UseGuards(AppointmentManagerGuard)
  async availableSlots(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @Query('dentistId') dentistId: string,
    @Query('date') date: string,
    @Query('excludeAppointmentId') excludeAppointmentId?: string,
  ) {
    return this.appointmentsService.getAvailableSlots(
      clinicId,
      dentistId,
      date,
      excludeAppointmentId,
      role,
      userId,
    );
  }

  @Get('queue')
  @UseGuards(CalendarViewerGuard)
  async getQueue(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
  ) {
    return this.appointmentsService.getQueue(clinicId, userId, role);
  }

  @Get(':id')
  @UseGuards(AppointmentManagerGuard)
  async retrieve(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @Param('id') id: string,
  ) {
    return this.appointmentsService.findOne(clinicId, id, role, userId);
  }

  @Post(':id/notification')
  @UseGuards(AppointmentManagerGuard)
  async queueNotification(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @Param('id') id: string,
  ) {
    const notification = await this.appointmentsService.queueNotification(
      clinicId,
      id,
      role,
      userId,
    );

    return {
      message: 'Notificação enviada para o aplicativo do paciente.',
      notification,
    };
  }

  @Patch(':id/call')
  @UseGuards(CalendarViewerGuard)
  async callPatient(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @Param('id') id: string,
  ) {
    const appointment = await this.appointmentsService.callPatient(
      clinicId,
      id,
      userId,
      role,
    );
    return {
      message: 'Paciente chamado para atendimento.',
      appointment,
    };
  }

  @Patch(':id/conclude')
  @UseGuards(CalendarViewerGuard)
  async conclude(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @Param('id') id: string,
    @Body('sessionNotes') sessionNotes?: string,
  ) {
    const appointment = await this.appointmentsService.concludeAppointment(
      clinicId,
      id,
      userId,
      role,
      sessionNotes,
    );
    return {
      message: 'Atendimento concluído com sucesso.',
      appointment,
    };
  }

  @Post()
  @UseGuards(AppointmentManagerGuard)
  async create(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @Body() body: CreateAppointmentDto,
  ) {
    const appointment = await this.appointmentsService.create(
      clinicId,
      userId,
      role,
      body,
    );
    return {
      message: 'Agendamento criado com sucesso.',
      appointment,
    };
  }

  @Put(':id')
  @UseGuards(AppointmentManagerGuard)
  async update(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @Param('id') id: string,
    @Body() body: UpdateAppointmentDto,
  ) {
    const appointment = await this.appointmentsService.update(
      clinicId,
      userId,
      role,
      id,
      body,
    );
    return {
      message: 'Agendamento reagendado com sucesso.',
      appointment,
    };
  }

  @Patch(':id/cancel')
  @UseGuards(AppointmentManagerGuard)
  async cancel(
    @GetUser('clinicId') clinicId: string,
    @GetUser('userId') userId: string,
    @GetUser('role') role: string,
    @Param('id') id: string,
    @Body() body: CancelAppointmentDto,
  ) {
    const appointment = await this.appointmentsService.cancel(
      clinicId,
      userId,
      role,
      id,
      body.cancelReason,
    );
    return {
      message: 'Agendamento cancelado.',
      appointment,
    };
  }
}
