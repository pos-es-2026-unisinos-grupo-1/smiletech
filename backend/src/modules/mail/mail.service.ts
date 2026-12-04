import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private transporter: nodemailer.Transporter;
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('SMTP_HOST') || 'localhost';
    const port = Number(this.configService.get<number>('SMTP_PORT')) || 1025;
    const user = this.configService.get<string>('SMTP_USER') || '';
    const pass = this.configService.get<string>('SMTP_PASS') || '';

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: false, // false for 1025 (local Mailpit/development)
      auth: user || pass ? { user, pass } : undefined,
    });
  }

  /**
   * Envia um e-mail de boas-vindas com o link de definição de senha.
   * @param email E-mail de destino do usuário.
   * @param name Nome do usuário.
   * @param token Token de redefinição de senha.
   */
  async sendWelcomeEmail(
    email: string,
    name: string,
    token: string,
  ): Promise<boolean> {
    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') || 'http://localhost:5173';
    const resetLink = `${frontendUrl}/reset-password?token=${token}`;

    const mailOptions = {
      from: '"SmileTech" <noreply@smiletech.com.br>',
      to: email,
      subject: 'Bem-vindo ao SmileTech! Defina sua senha de acesso',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; rounded-lg">
          <h2 style="color: #0d9488; text-align: center;">Bem-vindo ao SmileTech, ${name}!</h2>
          <p style="font-size: 16px; color: #334155; line-height: 1.5;">
            Sua conta de acesso à clínica foi criada pelo administrador. Para começar a utilizar o sistema, é necessário definir sua senha clicando no botão abaixo:
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetLink}" style="background-color: #0d9488; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Definir Minha Senha</a>
          </div>
          <p style="font-size: 14px; color: #64748b; line-height: 1.5;">
            Se o botão acima não funcionar, copie e cole o link a seguir no seu navegador:
          </p>
          <p style="font-size: 14px; color: #0d9488; word-break: break-all;">
            ${resetLink}
          </p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
          <p style="font-size: 12px; color: #94a3b8; text-align: center;">
            Este é um e-mail automático. Por favor, não responda a esta mensagem.
          </p>
        </div>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      this.logger.log(
        `E-mail de boas-vindas enviado com sucesso para: ${email}`,
      );
      return true;
    } catch (error) {
      this.logger.error(
        `Falha ao enviar e-mail de boas-vindas para: ${email}`,
        error,
      );
      return false;
    }
  }

  /**
   * Envia um e-mail de aviso de nova cobrança ao paciente.
   */
  async sendInvoiceEmail(
    email: string,
    name: string,
    invoice: {
      description: string;
      totalCents: number;
      installments: number;
      firstDueDate: Date;
      method: string;
    },
  ): Promise<boolean> {
    const brl = new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    });
    const total = brl.format(invoice.totalCents / 100);
    const dueStr = invoice.firstDueDate.toLocaleDateString('pt-BR');
    const parcelaInfo =
      invoice.installments > 1
        ? `<p style="font-size: 15px; color: #334155;">Parcelado em <strong>${invoice.installments}x</strong> de aprox. <strong>${brl.format(invoice.totalCents / invoice.installments / 100)}</strong>.</p>`
        : '';

    const mailOptions = {
      from: '"SmileTech" <financeiro@smiletech.com.br>',
      to: email,
      subject: `Nova cobrança: ${invoice.description}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #0d9488; text-align: center;">SmileTech — Nova Cobrança</h2>
          <p style="font-size: 16px; color: #334155; line-height: 1.5;">
            Olá, ${name}! Uma nova cobrança foi emitida em seu nome:
          </p>
          <div style="background-color: #f1f5f9; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <p style="margin: 4px 0; font-size: 15px; color: #334155;"><strong>Descrição:</strong> ${invoice.description}</p>
            <p style="margin: 4px 0; font-size: 15px; color: #334155;"><strong>Valor total:</strong> ${total}</p>
            <p style="margin: 4px 0; font-size: 15px; color: #334155;"><strong>1º vencimento:</strong> ${dueStr}</p>
            <p style="margin: 4px 0; font-size: 15px; color: #334155;"><strong>Forma de pagamento:</strong> ${invoice.method}</p>
            ${parcelaInfo}
          </div>
          <p style="font-size: 14px; color: #64748b; line-height: 1.5;">
            Em caso de dúvidas, entre em contato com a recepção da clínica.
          </p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
          <p style="font-size: 12px; color: #94a3b8; text-align: center;">
            Este é um e-mail automático. Por favor, não responda a esta mensagem.
          </p>
        </div>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      this.logger.log(`E-mail de cobrança enviado com sucesso para: ${email}`);
      return true;
    } catch (error) {
      this.logger.error(
        `Falha ao enviar e-mail de cobrança para: ${email}`,
        error,
      );
      return false;
    }
  }

  /**
   * Envia um e-mail com o código OTP de acesso para o paciente.
   * @param email E-mail de destino do paciente.
   * @param name Nome do paciente.
   * @param code Código OTP de 6 dígitos.
   */
  async sendOtpEmail(
    email: string,
    name: string,
    code: string,
  ): Promise<boolean> {
    const mailOptions = {
      from: '"SmileTech" <noreply@smiletech.com.br>',
      to: email,
      subject: `Seu código de acesso SmileTech: ${code}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #0d9488; text-align: center;">SmileTech — Código de Acesso</h2>
          <p style="font-size: 16px; color: #334155; line-height: 1.5;">
            Olá, ${name}!
          </p>
          <p style="font-size: 16px; color: #334155; line-height: 1.5;">
            Você solicitou o acesso ao Portal do Paciente SmileTech. Use o código de 6 dígitos abaixo para concluir o seu login:
          </p>
          <div style="text-align: center; margin: 30px 0; background-color: #f1f5f9; padding: 20px; border-radius: 8px; font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #0d9488;">
            ${code}
          </div>
          <p style="font-size: 14px; color: #64748b; line-height: 1.5;">
            Este código é válido por <strong>10 minutos</strong>. Se você não solicitou este código, por favor desconsidere este e-mail.
          </p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
          <p style="font-size: 12px; color: #94a3b8; text-align: center;">
            Este é um e-mail automático. Por favor, não responda a esta mensagem.
          </p>
        </div>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      this.logger.log(
        `E-mail com código OTP enviado com sucesso para: ${email}`,
      );
      return true;
    } catch (error) {
      this.logger.error(
        `Falha ao enviar e-mail de código OTP para: ${email}`,
        error,
      );
      return false;
    }
  }

  /**
   * Envia e-mail de confirmação de agendamento de consulta ao paciente.
   * Chamado de forma assíncrona pelo worker independente (`notification-worker`)
   * após consumir o evento `appointment.scheduled` da fila RabbitMQ.
   */
  async sendAppointmentConfirmationEmail(params: {
    to: string;
    patientName: string;
    clinicName: string;
    dentistName: string;
    scheduledAt: string;
    durationMinutes: number;
  }): Promise<boolean> {
    const scheduledDate = new Date(params.scheduledAt);
    const formattedDate = Number.isNaN(scheduledDate.getTime())
      ? params.scheduledAt
      : scheduledDate.toLocaleString('pt-BR', {
          timeZone: 'America/Sao_Paulo',
          dateStyle: 'short',
          timeStyle: 'short',
        });

    const mailOptions = {
      from: '"SmileTech" <agenda@smiletech.com.br>',
      to: params.to,
      subject: `Confirmação de agendamento — ${formattedDate}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #0d9488; text-align: center;">SmileTech — Consulta Confirmada</h2>
          <p style="font-size: 16px; color: #334155; line-height: 1.5;">
            Olá, <strong>${params.patientName}</strong>! Sua consulta odontológica foi registrada com sucesso.
          </p>
          <div style="background-color: #f1f5f9; border-radius: 8px; padding: 16px; margin: 20px 0;">
            <p style="margin: 4px 0; font-size: 15px; color: #334155;"><strong>Clínica:</strong> ${params.clinicName}</p>
            <p style="margin: 4px 0; font-size: 15px; color: #334155;"><strong>Dentista:</strong> ${params.dentistName}</p>
            <p style="margin: 4px 0; font-size: 15px; color: #334155;"><strong>Data e horário:</strong> ${formattedDate}</p>
            <p style="margin: 4px 0; font-size: 15px; color: #334155;"><strong>Duração prevista:</strong> ${params.durationMinutes} minutos</p>
          </div>
          <p style="font-size: 14px; color: #64748b; line-height: 1.5;">
            Caso precise reagendar ou cancelar, utilize o aplicativo do paciente ou entre em contato com a recepção.
          </p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
          <p style="font-size: 12px; color: #94a3b8; text-align: center;">
            Este é um e-mail automático enviado de forma assíncrona via RabbitMQ.
          </p>
        </div>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      this.logger.log(
        `E-mail de confirmação de agendamento enviado para: ${params.to}`,
      );
      return true;
    } catch (error) {
      this.logger.error(
        `Falha ao enviar e-mail de confirmação de agendamento para: ${params.to}`,
        error,
      );
      return false;
    }
  }
}
