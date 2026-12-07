import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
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
import {
  AppointmentDto,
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

  @Post(':id/confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Confirma uma consulta' })
  @ApiOkResponse({ type: AppointmentDto })
  @ApiBadRequestResponse({ description: 'Identificador inválido' })
  @ApiNotFoundResponse({ description: 'Consulta não encontrada' })
  @ApiConflictResponse({ description: 'A consulta está cancelada' })
  @ApiUnprocessableEntityResponse({ description: 'O horário da consulta já passou' })
  confirm(@Param('id', ParseIntPipe) id: number): AppointmentDto {
    return this.appointments.confirm(id);
  }

  @Get()
  @ApiOperation({ summary: 'Lista consultas, com filtros opcionais' })
  @ApiOkResponse({ type: [AppointmentDto] })
  @ApiBadRequestResponse({ description: 'Filtro inválido' })
  list(@Query() query: ListAppointmentsQueryDto): AppointmentDto[] {
    return this.appointments.list(query);
  }
}
