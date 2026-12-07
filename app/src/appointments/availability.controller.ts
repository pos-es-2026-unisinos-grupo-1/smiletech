import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { parseLocalDate } from '../common/local-date-time';
import { IdPipe } from '../common/validators';
import { AvailabilityService } from './availability.service';
import { AvailableSlotsDto, AvailableSlotsQueryDto } from './availability.dto';

@ApiTags('dentistas')
@ApiUnauthorizedResponse({ description: 'Chave de API ausente ou inválida' })
@Controller('dentists')
export class AvailabilityController {
  constructor(private readonly availability: AvailabilityService) {}

  @Get(':id/available-slots')
  @ApiOperation({ summary: 'Horários livres do dentista num dia' })
  @ApiOkResponse({ type: AvailableSlotsDto })
  @ApiBadRequestResponse({ description: 'Data ou período inválido' })
  @ApiNotFoundResponse({ description: 'Dentista não encontrado' })
  availableSlots(
    @Param('id', IdPipe) id: number,
    @Query() query: AvailableSlotsQueryDto,
  ): AvailableSlotsDto {
    const day = parseLocalDate(query.date) as Date;
    return {
      dentistId: id,
      date: query.date,
      slots: this.availability.availableSlots(id, day, query.period),
    };
  }
}
