import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { InterpretationDto, InterpretRequestDto } from './interpretation.dto';
import { InterpretationService } from './interpretation.service';

@ApiTags('interpretação')
@ApiUnauthorizedResponse({ description: 'Chave de API ausente ou inválida' })
@Controller('appointments')
export class InterpretationController {
  constructor(private readonly interpretation: InterpretationService) {}

  @Post('interpret')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Interpreta um pedido em texto livre e sugere horários',
    description:
      'Somente leitura: não cria consulta. Usa o LLM quando disponível e, se ele falhar, um interpretador por regras.',
  })
  @ApiOkResponse({ type: InterpretationDto })
  @ApiBadRequestResponse({ description: 'Texto fora de 3 a 500 caracteres ou data de referência inválida' })
  interpret(@Body() body: InterpretRequestDto): Promise<InterpretationDto> {
    return this.interpretation.interpret(body);
  }
}
