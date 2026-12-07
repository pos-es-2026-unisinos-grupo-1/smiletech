import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { DentistDto } from './dentists.dto';
import { DentistsService } from './dentists.service';

@ApiTags('dentistas')
@ApiUnauthorizedResponse({ description: 'Chave de API ausente ou inválida' })
@Controller('dentists')
export class DentistsController {
  constructor(private readonly dentists: DentistsService) {}

  @Get()
  @ApiOperation({ summary: 'Lista dentistas com especialidade e grade' })
  @ApiOkResponse({ type: [DentistDto] })
  list(): DentistDto[] {
    return this.dentists.list();
  }
}
