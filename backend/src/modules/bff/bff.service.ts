import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class BffService {
  constructor(private readonly prisma: PrismaService) {}

  private formatPortugueseDate(date: Date, includeDayOfWeek = false): string {
    const days = ['dom.', 'seg.', 'ter.', 'qua.', 'qui.', 'sex.', 'sáb.'];
    const months = [
      'jan.',
      'fev.',
      'mar.',
      'abr.',
      'mai.',
      'jun.',
      'jul.',
      'ago.',
      'set.',
      'out.',
      'nov.',
      'dez.',
    ];
    const d = new Date(date);
    const dayVal = d.getDate();
    const monthVal = months[d.getMonth()];
    const yearVal = d.getFullYear();

    if (includeDayOfWeek) {
      return `${days[d.getDay()]}, ${dayVal} de ${monthVal} de ${yearVal}`;
    }
    return `${dayVal} de ${monthVal} de ${yearVal}`;
  }

  async getProfile(patientId: string) {
    const patient = await this.prisma.patient.findUnique({
      where: { id: patientId },
    });

    if (!patient) {
      throw new NotFoundException('Paciente não encontrado');
    }

    // Formata o endereço completo do paciente
    const addressParts = [];
    if (patient.street) addressParts.push(patient.street);
    if (patient.number) addressParts.push(patient.number);
    if (patient.complement) addressParts.push(patient.complement);
    if (patient.neighborhood) addressParts.push(patient.neighborhood);
    if (patient.city) addressParts.push(patient.city);
    if (patient.state) addressParts.push(patient.state);
    if (patient.cep) addressParts.push(`CEP ${patient.cep}`);

    const address =
      addressParts.length > 0
        ? addressParts.join(', ')
        : 'Endereço não cadastrado';

    return {
      name: patient.name,
      cpf: patient.cpf || 'Não informado',
      birthDate: patient.birthDate
        ? new Date(patient.birthDate).toLocaleDateString('pt-BR')
        : 'Não informado',
      phone: patient.phone || 'Não informado',
      email: patient.email || 'Não informado',
      address,
    };
  }

  async getAgenda(patientId: string) {
    const appointments = await this.prisma.appointment.findMany({
      where: { patientId },
      include: {
        dentist: true,
      },
      orderBy: {
        scheduledAt: 'desc',
      },
    });

    const now = new Date();

    return appointments.map((app) => {
      const scheduledDate = new Date(app.scheduledAt);

      // Formata a hora: HH:mm
      const hours = String(scheduledDate.getHours()).padStart(2, '0');
      const minutes = String(scheduledDate.getMinutes()).padStart(2, '0');
      const time = `${hours}:${minutes}`;

      // Determina o grupo (upcoming ou history)
      let group: 'upcoming' | 'history' = 'history';
      if (
        app.status !== 'CANCELLED' &&
        app.status !== 'ATTENDED' &&
        scheduledDate >= now
      ) {
        group = 'upcoming';
      }

      // Mapeia o status do backend para o exibido no frontend
      let status: 'Confirmado' | 'Agendado' | 'Atendido' | 'Cancelado' =
        'Agendado';
      if (app.status === 'CONFIRMED') status = 'Confirmado';
      else if (app.status === 'ATTENDED') status = 'Atendido';
      else if (app.status === 'CANCELLED') status = 'Cancelado';

      return {
        id: app.id,
        title: app.procedureType,
        dentist: app.dentist.name,
        dateLabel: this.formatPortugueseDate(scheduledDate, true),
        time,
        status,
        group,
      };
    });
  }

  async getFinanceiro(patientId: string) {
    const invoices = await this.prisma.invoice.findMany({
      where: {
        patientId,
        NOT: {
          status: 'CANCELLED',
        },
      },
      orderBy: {
        dueDate: 'asc',
      },
    });

    const now = new Date();

    return invoices.map((inv) => {
      const dueDate = new Date(inv.dueDate);

      let status: 'Em aberto' | 'Vencido' | 'Pago' = 'Em aberto';
      if (inv.status === 'PAID') {
        status = 'Pago';
      } else if (dueDate < now) {
        status = 'Vencido';
      }

      // Códigos fictícios de pagamento para fins de demonstração no app
      const pixCode =
        status !== 'Pago'
          ? `00020126580014br.gov.bcb.pix0136${inv.id}-smiletech-financeiro`
          : undefined;
      const boletoLine =
        status !== 'Pago'
          ? `23790.00100 10000.000001 00000.000000 1 00 ${String(inv.amountCents).padStart(10, '0')}`
          : undefined;

      return {
        id: inv.id,
        title: inv.description,
        amount: inv.amountCents / 100,
        dueDate: this.formatPortugueseDate(dueDate),
        status,
        installment: 'Parcela única', // Padrão
        pixCode,
        boletoLine,
      };
    });
  }

  async getDocumentos(patientId: string) {
    // 1. Obter exames/documentos gerais
    const dbDocs = await this.prisma.document.findMany({
      where: { patientId },
      orderBy: { createdAt: 'desc' },
    });

    // 2. Obter anamneses
    const dbAnamneses = await this.prisma.anamnese.findMany({
      where: { patientId, active: true },
      orderBy: { createdAt: 'desc' },
    });

    // Mapeia documentos gerais
    const documents = dbDocs.map((doc) => {
      let type: 'Exame' | 'Documento' = 'Documento';
      let icon: 'tooth' | 'folder' | 'camera' | 'clipboard' = 'folder';

      if (doc.fileType === 'EXAME') {
        type = 'Exame';
        icon = 'camera';
      } else if (doc.fileType === 'RADIOGRAFIA') {
        type = 'Exame';
        icon = 'tooth';
      } else if (doc.fileType === 'DOCUMENTO_PESSOAL') {
        type = 'Documento';
        icon = 'clipboard';
      }

      return {
        id: doc.id,
        title: doc.description || doc.fileName,
        type,
        date: this.formatPortugueseDate(new Date(doc.createdAt)),
        icon,
        fileUrl: doc.fileUrl,
      };
    });

    // Mapeia anamneses
    const anamneses = dbAnamneses.map((ana) => {
      return {
        id: ana.id,
        title: ana.fileName,
        date: this.formatPortugueseDate(new Date(ana.createdAt)),
        summary: 'Ficha de anamnese preenchida e assinada.',
        fileUrl: ana.fileUrl,
      };
    });

    return {
      documents,
      anamneses,
    };
  }
}
