import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { Prisma, Invoice, Expense } from '@prisma/client';

const VALID_METHODS = ['Pix', 'Boleto', 'Cartão', 'Dinheiro'];
const BRASILAPI_TAXAS_URL = 'https://brasilapi.com.br/api/taxas/v1';
const INDICATOR_NAMES = ['Selic', 'CDI', 'IPCA'];
const MONTH_LABELS_PT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

type InvoiceWithPatient = Invoice & { patient: { name: string } };

@Injectable()
export class FinancialService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  /**
   * Converte uma data para string YYYY-MM-DD (sem fuso), como o frontend espera.
   */
  private toIsoDate(date: Date | null): string | null {
    if (!date) return null;
    return date.toISOString().slice(0, 10);
  }

  /**
   * Deriva o status apresentado: PENDING vencida vira OVERDUE.
   */
  private displayStatus(invoice: Invoice): string {
    if (invoice.status === 'PENDING' && invoice.dueDate < new Date()) {
      return 'OVERDUE';
    }
    return invoice.status;
  }

  private serializeInvoice(invoice: InvoiceWithPatient) {
    return {
      id: invoice.id,
      patientId: invoice.patientId,
      patientName: invoice.patient.name,
      description: invoice.description,
      amountCents: invoice.amountCents,
      method: invoice.method,
      dueDate: this.toIsoDate(invoice.dueDate),
      status: this.displayStatus(invoice),
      paidAt: this.toIsoDate(invoice.paidAt),
    };
  }

  /**
   * Lista cobranças da clínica, com filtro opcional por status e busca textual.
   */
  async findAllInvoices(clinicId: string, status?: string, search?: string) {
    const where: Prisma.InvoiceWhereInput = { clinicId };

    if (search) {
      const clean = search.trim();
      where.OR = [
        { description: { contains: clean, mode: 'insensitive' } },
        { patient: { name: { contains: clean, mode: 'insensitive' } } },
      ];
    }

    const invoices = await this.prisma.invoice.findMany({
      where,
      include: { patient: { select: { name: true } } },
      orderBy: { dueDate: 'asc' },
    });

    let result = invoices.map((i) => this.serializeInvoice(i));

    // Filtro por status aplicado após derivar OVERDUE
    if (status && status !== 'ALL') {
      result = result.filter((i) => i.status === status);
    }

    return result;
  }

  /**
   * Cria uma cobrança. Se installments > 1, gera N parcelas mensais.
   */
  async createInvoice(clinicId: string, dto: CreateInvoiceDto) {
    if (!dto.patientId) {
      throw new BadRequestException('Paciente é obrigatório.');
    }
    if (!dto.description || !dto.description.trim()) {
      throw new BadRequestException('Descrição é obrigatória.');
    }
    if (!Number.isInteger(dto.amountCents) || dto.amountCents <= 0) {
      throw new BadRequestException('Valor inválido.');
    }
    if (!VALID_METHODS.includes(dto.method)) {
      throw new BadRequestException('Forma de pagamento inválida.');
    }

    // Garante que o paciente pertence à clínica (isolamento multi-tenant)
    const patient = await this.prisma.patient.findFirst({
      where: { id: dto.patientId, clinicId },
    });
    if (!patient) {
      throw new NotFoundException('Paciente não encontrado nesta clínica.');
    }

    const installments =
      dto.installments && dto.installments > 1
        ? Math.floor(dto.installments)
        : 1;
    const baseDue = new Date(dto.dueDate);
    if (isNaN(baseDue.getTime())) {
      throw new BadRequestException('Data de vencimento inválida.');
    }

    const installmentCents = Math.floor(dto.amountCents / installments);
    let allocated = 0;

    const data: Prisma.InvoiceCreateManyInput[] = [];
    for (let i = 0; i < installments; i++) {
      const isLast = i === installments - 1;
      const cents = isLast ? dto.amountCents - allocated : installmentCents;
      allocated += cents;

      const due = new Date(baseDue);
      due.setMonth(due.getMonth() + i);

      data.push({
        clinicId,
        patientId: dto.patientId,
        description:
          installments > 1
            ? `${dto.description.trim()} (${i + 1}/${installments})`
            : dto.description.trim(),
        amountCents: cents,
        method: dto.method,
        dueDate: due,
        status: 'PENDING',
      });
    }

    await this.prisma.invoice.createMany({ data });

    // Notifica o paciente por e-mail (se tiver e-mail cadastrado). Não bloqueia
    // nem falha a criação da cobrança se o envio der errado.
    if (patient.email) {
      await this.mailService.sendInvoiceEmail(patient.email, patient.name, {
        description: dto.description.trim(),
        totalCents: dto.amountCents,
        installments,
        firstDueDate: baseDue,
        method: dto.method,
      });
    }

    // Retorna as cobranças recém-criadas desta clínica/paciente
    const created = await this.prisma.invoice.findMany({
      where: { clinicId, patientId: dto.patientId },
      include: { patient: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: installments,
    });

    return created.map((i) => this.serializeInvoice(i));
  }

  /**
   * Consome a BrasilAPI (API externa pública) e retorna os indicadores
   * econômicos Selic, CDI e IPCA. Em caso de falha/timeout, retorna vazio.
   */
  async getIndicators(): Promise<{ nome: string; valor: number }[]> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(BRASILAPI_TAXAS_URL, {
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!res.ok) return [];
      const taxas = (await res.json()) as { nome: string; valor: number }[];
      return INDICATOR_NAMES.map((nome) =>
        taxas.find((t) => t.nome === nome),
      ).filter((t): t is { nome: string; valor: number } => Boolean(t));
    } catch {
      return [];
    }
  }

  /**
   * Edita os dados de UMA cobrança (correção de valor, paciente, etc.).
   * Não mexe em parcelamento — cada parcela é uma cobrança independente.
   */
  async updateInvoice(clinicId: string, id: string, dto: UpdateInvoiceDto) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id, clinicId },
    });
    if (!invoice) {
      throw new NotFoundException('Cobrança não encontrada.');
    }

    if (!dto.patientId) {
      throw new BadRequestException('Paciente é obrigatório.');
    }
    if (!dto.description || !dto.description.trim()) {
      throw new BadRequestException('Descrição é obrigatória.');
    }
    if (!Number.isInteger(dto.amountCents) || dto.amountCents <= 0) {
      throw new BadRequestException('Valor inválido.');
    }
    if (!VALID_METHODS.includes(dto.method)) {
      throw new BadRequestException('Forma de pagamento inválida.');
    }

    // Garante que o paciente pertence à clínica (isolamento multi-tenant)
    const patient = await this.prisma.patient.findFirst({
      where: { id: dto.patientId, clinicId },
    });
    if (!patient) {
      throw new NotFoundException('Paciente não encontrado nesta clínica.');
    }

    const dueDate = new Date(dto.dueDate);
    if (isNaN(dueDate.getTime())) {
      throw new BadRequestException('Data de vencimento inválida.');
    }

    const updated = await this.prisma.invoice.update({
      where: { id },
      data: {
        patientId: dto.patientId,
        description: dto.description.trim(),
        amountCents: dto.amountCents,
        method: dto.method,
        dueDate,
      },
      include: { patient: { select: { name: true } } },
    });

    return this.serializeInvoice(updated);
  }

  /**
   * Reenvia o e-mail de cobrança ao paciente (ex.: cobrança vencida).
   */
  async resendInvoiceEmail(clinicId: string, id: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id, clinicId },
      include: { patient: { select: { name: true, email: true } } },
    });
    if (!invoice) {
      throw new NotFoundException('Cobrança não encontrada.');
    }
    if (!invoice.patient.email) {
      throw new BadRequestException(
        'Este paciente não tem e-mail cadastrado para receber a cobrança.',
      );
    }

    const sent = await this.mailService.sendInvoiceEmail(
      invoice.patient.email,
      invoice.patient.name,
      {
        description: invoice.description,
        totalCents: invoice.amountCents,
        installments: 1,
        firstDueDate: invoice.dueDate,
        method: invoice.method,
      },
    );

    if (!sent) {
      throw new BadRequestException('Não foi possível enviar o e-mail agora.');
    }
    return { message: 'E-mail de cobrança reenviado com sucesso.' };
  }

  /**
   * Marca uma cobrança como paga.
   */
  async payInvoice(clinicId: string, id: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id, clinicId },
    });
    if (!invoice) {
      throw new NotFoundException('Cobrança não encontrada.');
    }

    const updated = await this.prisma.invoice.update({
      where: { id },
      data: { status: 'PAID', paidAt: new Date() },
      include: { patient: { select: { name: true } } },
    });

    return this.serializeInvoice(updated);
  }

  private serializeExpense(expense: Expense) {
    return {
      id: expense.id,
      category: expense.category,
      description: expense.description,
      amountCents: expense.amountCents,
      date: this.toIsoDate(expense.date),
    };
  }

  /**
   * Lista despesas da clínica (mais recentes primeiro).
   */
  async findAllExpenses(clinicId: string) {
    const expenses = await this.prisma.expense.findMany({
      where: { clinicId },
      orderBy: { date: 'desc' },
    });
    return expenses.map((e) => this.serializeExpense(e));
  }

  /**
   * Categorias de despesa já usadas pela clínica (distintas), para alimentar o
   * autocomplete. O frontend mescla estas com uma lista padrão.
   */
  async findExpenseCategories(clinicId: string): Promise<string[]> {
    const rows = await this.prisma.expense.findMany({
      where: { clinicId },
      distinct: ['category'],
      select: { category: true },
      orderBy: { category: 'asc' },
    });
    return rows.map((r) => r.category);
  }

  /**
   * Cria uma despesa.
   */
  async createExpense(clinicId: string, dto: CreateExpenseDto) {
    if (!dto.category || !dto.category.trim()) {
      throw new BadRequestException('Categoria é obrigatória.');
    }
    if (!dto.description || !dto.description.trim()) {
      throw new BadRequestException('Descrição é obrigatória.');
    }
    if (!Number.isInteger(dto.amountCents) || dto.amountCents <= 0) {
      throw new BadRequestException('Valor inválido.');
    }
    const date = new Date(dto.date);
    if (isNaN(date.getTime())) {
      throw new BadRequestException('Data inválida.');
    }

    const expense = await this.prisma.expense.create({
      data: {
        clinicId,
        category: dto.category.trim(),
        description: dto.description.trim(),
        amountCents: dto.amountCents,
        date,
      },
    });

    return this.serializeExpense(expense);
  }

  /**
   * Resumo financeiro: totais para os indicadores + série mensal para o gráfico.
   * Alimenta tanto a página Financeiro quanto o card de faturamento do Dashboard.
   */
  async getSummary(clinicId: string) {
    const now = new Date();
    const invoices = await this.prisma.invoice.findMany({
      where: { clinicId },
    });
    const expenses = await this.prisma.expense.findMany({
      where: { clinicId },
    });

    let totalReceivedCents = 0;
    let totalPendingCents = 0;
    let totalOverdueCents = 0;
    let paidCount = 0;
    let pendingCount = 0;
    let overdueCount = 0;

    for (const inv of invoices) {
      const status = this.displayStatus(inv);
      if (status === 'PAID') {
        totalReceivedCents += inv.amountCents;
        paidCount++;
      } else if (status === 'OVERDUE') {
        totalOverdueCents += inv.amountCents;
        overdueCount++;
      } else if (status === 'PENDING') {
        totalPendingCents += inv.amountCents;
        pendingCount++;
      }
    }

    const totalExpensesCents = expenses.reduce(
      (acc, e) => acc + e.amountCents,
      0,
    );

    // Série dos últimos 6 meses (receita = pagas no mês; despesa = lançadas no mês)
    const monthly: {
      label: string;
      revenueCents: number;
      expenseCents: number;
    }[] = [];
    for (let offset = 5; offset >= 0; offset--) {
      const ref = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const year = ref.getFullYear();
      const month = ref.getMonth();

      const revenueCents = invoices
        .filter(
          (i) =>
            i.status === 'PAID' &&
            i.paidAt &&
            i.paidAt.getFullYear() === year &&
            i.paidAt.getMonth() === month,
        )
        .reduce((acc, i) => acc + i.amountCents, 0);

      const expenseCents = expenses
        .filter(
          (e) => e.date.getFullYear() === year && e.date.getMonth() === month,
        )
        .reduce((acc, e) => acc + e.amountCents, 0);

      monthly.push({
        label: MONTH_LABELS_PT[month],
        revenueCents,
        expenseCents,
      });
    }

    return {
      totalReceivedCents,
      totalPendingCents,
      totalOverdueCents,
      totalExpensesCents,
      paidCount,
      pendingCount,
      overdueCount,
      expenseCount: expenses.length,
      monthly,
    };
  }
}
