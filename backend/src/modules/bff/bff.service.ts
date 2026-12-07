import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AppointmentsService } from '../appointments/appointments.service';

export class CreateAppointmentBody {
  dentist!: string;
  date!: string;
  time!: string;
  procedure!: string;
  notes?: string;
}

type MobileAppointmentInput = {
  id: string;
  clinicId: string;
  procedureType: string;
  scheduledAt: Date;
  status: string;
  dentist: { name: string };
};

@Injectable()
export class BffService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly appointmentsService: AppointmentsService,
  ) {}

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
      biometricEnabled: !!patient.biometricPublicKey,
      biometricDeviceName: patient.biometricDeviceName || null,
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

    return appointments.map((appointment) =>
      this.toMobileAppointment(appointment),
    );
  }

  async getPendingNotifications(patientId: string) {
    const notifications = await this.prisma.appointmentNotification.findMany({
      where: {
        consumedAt: null,
        appointment: {
          patientId,
          status: { in: ['SCHEDULED', 'CONFIRMED'] },
        },
      },
      include: {
        appointment: { include: { dentist: true } },
      },
      orderBy: { createdAt: 'asc' },
    });

    return notifications.map((notification) => ({
      id: notification.id,
      createdAt: notification.createdAt.toISOString(),
      appointment: this.toMobileAppointment(notification.appointment),
    }));
  }

  async consumeNotification(patientId: string, notificationId: string) {
    const notification = await this.prisma.appointmentNotification.findFirst({
      where: {
        id: notificationId,
        consumedAt: null,
        appointment: { patientId },
      },
    });

    if (!notification) {
      throw new NotFoundException('Notificação pendente não encontrada.');
    }

    await this.prisma.appointmentNotification.update({
      where: { id: notification.id },
      data: { consumedAt: new Date() },
    });

    return { message: 'Notificação consumida com sucesso.' };
  }

  private toMobileAppointment(app: MobileAppointmentInput) {
    const now = new Date();
    const scheduledDate = new Date(app.scheduledAt);
    const hours = String(scheduledDate.getHours()).padStart(2, '0');
    const minutes = String(scheduledDate.getMinutes()).padStart(2, '0');

    let group: 'upcoming' | 'history' = 'history';
    if (
      app.status !== 'CANCELLED' &&
      app.status !== 'ATTENDED' &&
      (scheduledDate >= now ||
        app.status === 'WAITING' ||
        app.status === 'IN_PROGRESS')
    ) {
      group = 'upcoming';
    }

    let status:
      | 'Confirmado'
      | 'Agendado'
      | 'Atendido'
      | 'Cancelado'
      | 'Aguardando'
      | 'Em atendimento' = 'Agendado';
    if (app.status === 'CONFIRMED') status = 'Confirmado';
    else if (app.status === 'ATTENDED') status = 'Atendido';
    else if (app.status === 'CANCELLED') status = 'Cancelado';
    else if (app.status === 'WAITING') status = 'Aguardando';
    else if (app.status === 'IN_PROGRESS') status = 'Em atendimento';

    return {
      id: app.id,
      title: app.procedureType,
      dentist: app.dentist.name,
      dateLabel: this.formatPortugueseDate(scheduledDate, true),
      time: `${hours}:${minutes}`,
      status,
      group,
      clinicId: app.clinicId,
      scheduledAt: app.scheduledAt.toISOString(),
    };
  }

  async getAppointmentDetail(patientId: string, id: string) {
    const app = await this.prisma.appointment.findFirst({
      where: { id, patientId },
      include: {
        dentist: true,
        clinic: true,
      },
    });

    if (!app) {
      throw new NotFoundException('Agendamento não encontrado.');
    }

    const scheduledDate = new Date(app.scheduledAt);
    const hours = String(scheduledDate.getHours()).padStart(2, '0');
    const minutes = String(scheduledDate.getMinutes()).padStart(2, '0');
    const time = `${hours}:${minutes}`;

    const now = new Date();
    let group: 'upcoming' | 'history' = 'history';
    if (
      app.status !== 'CANCELLED' &&
      app.status !== 'ATTENDED' &&
      (scheduledDate >= now ||
        app.status === 'WAITING' ||
        app.status === 'IN_PROGRESS')
    ) {
      group = 'upcoming';
    }

    let status:
      | 'Confirmado'
      | 'Agendado'
      | 'Atendido'
      | 'Cancelado'
      | 'Aguardando'
      | 'Em atendimento' = 'Agendado';
    if (app.status === 'CONFIRMED') status = 'Confirmado';
    else if (app.status === 'ATTENDED') status = 'Atendido';
    else if (app.status === 'CANCELLED') status = 'Cancelado';
    else if (app.status === 'WAITING') status = 'Aguardando';
    else if (app.status === 'IN_PROGRESS') status = 'Em atendimento';

    return {
      id: app.id,
      title: app.procedureType,
      dentist: app.dentist.name,
      dateLabel: this.formatPortugueseDate(scheduledDate, true),
      time,
      status,
      group,
      clinicName: app.clinic.name,
      clinicAddress: app.clinic.address || '',
      notes: app.notes || '',
      sessionNotes: app.sessionNotes || '',
      clinicId: app.clinicId,
      scheduledAt: app.scheduledAt.toISOString(),
    };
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

  private getDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const R = 6371e3; // Raio da Terra em metros
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // em metros
  }

  async checkin(
    patientId: string,
    body: {
      latitude?: number;
      longitude?: number;
      clinicId?: string;
      type: 'proximity' | 'qr';
    },
  ) {
    const { latitude, longitude, clinicId, type } = body;

    // 1. Encontrar o agendamento de hoje para o paciente que está ativo (SCHEDULED ou CONFIRMED)
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const appointment = await this.prisma.appointment.findFirst({
      where: {
        patientId,
        scheduledAt: {
          gte: todayStart,
          lte: todayEnd,
        },
        status: {
          in: ['SCHEDULED', 'CONFIRMED'],
        },
      },
      include: {
        clinic: true,
      },
    });

    if (!appointment) {
      throw new BadRequestException(
        'Nenhum agendamento ativo encontrado para o dia de hoje.',
      );
    }

    const clinic = appointment.clinic;

    if (type === 'proximity') {
      if (latitude === undefined || longitude === undefined) {
        throw new BadRequestException(
          'Coordenadas de latitude e longitude são obrigatórias para check-in por aproximação.',
        );
      }

      if (clinic.latitude === null || clinic.longitude === null) {
        throw new BadRequestException(
          'Esta clínica não possui coordenadas cadastradas. Por favor, faça o check-in via QR Code.',
        );
      }

      const distance = this.getDistance(
        latitude,
        longitude,
        clinic.latitude,
        clinic.longitude,
      );

      if (distance > 100) {
        throw new BadRequestException(
          `Você está a ${Math.round(distance)} metros da clínica. O limite máximo é 100 metros para o check-in por aproximação.`,
        );
      }
    } else if (type === 'qr') {
      if (!clinicId) {
        throw new BadRequestException(
          'O ID da clínica é obrigatório para check-in por QR Code.',
        );
      }

      if (clinic.id !== clinicId) {
        throw new BadRequestException(
          'O QR Code lido pertence a outra clínica diferente da qual você possui agendamento.',
        );
      }
    } else {
      throw new BadRequestException('Tipo de check-in inválido.');
    }

    // Realizar o check-in: alterar status para WAITING e gravar checkedInAt
    await this.prisma.appointment.update({
      where: { id: appointment.id },
      data: {
        status: 'WAITING',
        checkedInAt: new Date(),
      },
    });

    return {
      message: 'Check-in realizado com sucesso!',
      appointmentId: appointment.id,
    };
  }

  async registerBiometrics(
    patientId: string,
    publicKey: string,
    deviceName?: string,
  ) {
    const patient = await this.prisma.patient.findUnique({
      where: { id: patientId },
    });

    if (!patient || !patient.active) {
      throw new NotFoundException('Paciente não encontrado ou inativo.');
    }

    await this.prisma.patient.update({
      where: { id: patientId },
      data: {
        biometricPublicKey: publicKey,
        biometricDeviceName: deviceName || 'Meu Dispositivo',
      },
    });

    return { message: 'Biometria registrada com sucesso.' };
  }

  
  async getDentists(patientId: string) {
    const patient = await this.prisma.patient.findUnique({
      where: { id: patientId },
    });
    if (!patient) throw new NotFoundException('Paciente não encontrado.');

    const dentistsList = await this.appointmentsService.listDentists(
      patient.clinicId,
    );
    return dentistsList.map((d) => d.name);
  }

  async getAvailableSlots(patientId: string, dentistId: string, date: string) {
    const patient = await this.prisma.patient.findUnique({
      where: { id: patientId },
    });
    if (!patient) throw new NotFoundException('Paciente não encontrado.');

    // Encontrar o dentista correspondente pelo nome se o app enviar o nome dele
    let resolvedDentistId = dentistId;
    const dentistByName = await this.prisma.user.findFirst({
      where: {
        name: dentistId,
        role: 'DENTIST',
        clinics: { some: { id: patient.clinicId } },
      },
    });
    if (dentistByName) {
      resolvedDentistId = dentistByName.id;
    }

    const response = await this.appointmentsService.getAvailableSlots(
      patient.clinicId,
      resolvedDentistId,
      date,
      undefined,
      'PATIENT',
      patientId,
    );

    return response.slots;
  }

  async createAppointment(patientId: string, body: CreateAppointmentBody) {
    const patient = await this.prisma.patient.findUnique({
      where: { id: patientId },
    });
    if (!patient) throw new NotFoundException('Paciente não encontrado.');

    const creator = await this.prisma.user.findFirst({
      where: {
        clinics: { some: { id: patient.clinicId } },
        role: 'ADMIN',
        active: true,
      },
    });
    if (!creator) {
      throw new BadRequestException(
        'Nenhum administrador ativo nesta clínica.',
      );
    }

    // Encontrar o dentista correspondente pelo nome
    const dentist = await this.prisma.user.findFirst({
      where: {
        name: body.dentist,
        role: 'DENTIST',
        clinics: { some: { id: patient.clinicId } },
      },
    });
    if (!dentist) {
      throw new BadRequestException('Dentista não encontrado.');
    }

    // Parse date & time to ISO scheduledAt
    // Ex: date = '2026-07-15', time = '09:00' -> '2026-07-15T09:00:00'
    const scheduledAtStr = `${body.date}T${body.time}:00`;
    const scheduledAt = new Date(scheduledAtStr);
    if (isNaN(scheduledAt.getTime())) {
      throw new BadRequestException('Data ou horário inválidos.');
    }

    // A região crítica distribuída (exclusão mútua no Redis via chave
    // `lock:agenda:{clinicId}:{dentistId}:{YYYY-MM-DD}`, validação de conflito e
    // publicação assíncrona no RabbitMQ) é executada dentro de `appointmentsService.create`.
    // No BFF de paciente `forceConflict` é sempre `false` (proibido encaixe pelo app),
    // garantindo serialização segura entre requisições concorrentes do Web e do Mobile.
    return this.appointmentsService.create(
      patient.clinicId,
      creator.id,
      'ADMIN',
      {
        patientId,
        dentistId: dentist.id,
        scheduledAt: scheduledAt.toISOString(),
        procedureType: body.procedure,
        notes: body.notes || undefined,
        forceConflict: false,
      },
    );
  }
}
