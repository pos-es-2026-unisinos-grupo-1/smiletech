import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetUser } from '../../common/decorators/get-user.decorator';
import { FinancialService } from './financial.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { CreateExpenseDto } from './dto/create-expense.dto';

@Controller()
@UseGuards(JwtAuthGuard)
export class FinancialController {
  constructor(private readonly financialService: FinancialService) {}

  // ===== Cobranças =====

  @Get('invoices')
  async listInvoices(
    @GetUser('clinicId') clinicId: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.financialService.findAllInvoices(clinicId, status, search);
  }

  @Post('invoices')
  async createInvoice(
    @GetUser('clinicId') clinicId: string,
    @Body() body: CreateInvoiceDto,
  ) {
    return this.financialService.createInvoice(clinicId, body);
  }

  @Patch('invoices/:id')
  async updateInvoice(
    @GetUser('clinicId') clinicId: string,
    @Param('id') id: string,
    @Body() body: UpdateInvoiceDto,
  ) {
    return this.financialService.updateInvoice(clinicId, id, body);
  }

  @Patch('invoices/:id/pay')
  async payInvoice(
    @GetUser('clinicId') clinicId: string,
    @Param('id') id: string,
  ) {
    return this.financialService.payInvoice(clinicId, id);
  }

  @Post('invoices/:id/resend-email')
  async resendInvoiceEmail(
    @GetUser('clinicId') clinicId: string,
    @Param('id') id: string,
  ) {
    return this.financialService.resendInvoiceEmail(clinicId, id);
  }

  // ===== Despesas =====

  @Get('expenses/categories')
  async listExpenseCategories(@GetUser('clinicId') clinicId: string) {
    return this.financialService.findExpenseCategories(clinicId);
  }

  @Get('expenses')
  async listExpenses(@GetUser('clinicId') clinicId: string) {
    return this.financialService.findAllExpenses(clinicId);
  }

  @Post('expenses')
  async createExpense(
    @GetUser('clinicId') clinicId: string,
    @Body() body: CreateExpenseDto,
  ) {
    return this.financialService.createExpense(clinicId, body);
  }

  // ===== Resumo (indicadores + gráfico) =====

  @Get('financial/summary')
  async summary(@GetUser('clinicId') clinicId: string) {
    return this.financialService.getSummary(clinicId);
  }

  // ===== Indicadores econômicos (consome API externa: BrasilAPI) =====

  @Get('financial/indicators')
  async indicators() {
    return this.financialService.getIndicators();
  }
}
