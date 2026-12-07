import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { IdPipe } from '../common/validators';
import {
  AppointmentDto,
  CancelAppointmentDto,
  CreateAppointmentDto,
  ListAppointmentsQueryDto,
} from './appointments.dto';
import { AppointmentsService } from './appointments.service';

@ApiTags('consultas')
@ApiUnauthorizedResponse({ description: 'Chave de API ausente ou inválida' })
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  @Post()
  @ApiOperation({ summary: 'Agenda uma consulta' })
  @ApiCreatedResponse({ type: AppointmentDto })
  @ApiBadRequestResponse({ description: 'Entrada inválida' })
  @ApiNotFoundResponse({ description: 'Dentista ou paciente não encontrado' })
  @ApiConflictResponse({ description: 'O dentista já tem consulta nesse horário' })
  @ApiUnprocessableEntityResponse({ description: 'Horário no passado ou fora da grade' })
  create(@Body() body: CreateAppointmentDto): AppointmentDto {
    return this.appointments.create(body);
  }

  @Patch(':id/confirm')
  @ApiOperation({ summary: 'Confirma uma consulta' })
  @ApiOkResponse({ type: AppointmentDto })
  @ApiBadRequestResponse({ description: 'Identificador inválido' })
  @ApiNotFoundResponse({ description: 'Consulta não encontrada' })
  @ApiConflictResponse({ description: 'A consulta está cancelada' })
  confirm(@Param('id', IdPipe) id: number): AppointmentDto {
    return this.appointments.confirm(id);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancela uma consulta, com motivo' })
  @ApiOkResponse({ type: AppointmentDto })
  @ApiBadRequestResponse({ description: 'Id ou motivo inválido' })
  @ApiNotFoundResponse({ description: 'Consulta não encontrada' })
  @ApiConflictResponse({ description: 'Consulta já cancelada ou com horário que já passou' })
  cancel(@Param('id', IdPipe) id: number, @Body() body: CancelAppointmentDto): AppointmentDto {
    return this.appointments.cancel(id, body.reason);
  }

  @Get()
  @ApiOperation({ summary: 'Lista consultas, com filtros opcionais' })
  @ApiOkResponse({ type: [AppointmentDto] })
  @ApiBadRequestResponse({ description: 'Filtro inválido' })
  list(@Query() query: ListAppointmentsQueryDto): AppointmentDto[] {
    return this.appointments.list(query);
  }
}
