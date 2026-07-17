import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  HttpStatus,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { verifyPassword, hashPassword } from '../../common/utils/crypto';
import * as jwt from 'jsonwebtoken';
import * as crypto from 'crypto';
import { Clinic } from '@prisma/client';
import { MailService } from '../mail/mail.service';

@Injectable()
export class AuthService {
  private readonly jwtSecret: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
  ) {
    this.jwtSecret =
      this.configService.get<string>('JWT_SECRET') ||
      this.configService.get<string>('SUPABASE_JWT_SECRET') ||
      'sua-chave-secreta-local-jwt';
  }

  /**
   * Autentica o usuário localmente com e-mail e senha.
   * Aplica regras de bloqueio por tentativas falhas e verificação de conta ativa.
   */
  async login(body: Record<string, string>) {
    const { email, password } = body;

    if (!email || !password) {
      throw new BadRequestException('E-mail e senha são obrigatórios');
    }

    const trimmedEmail = email.trim().toLowerCase();

    // 1. Buscar usuário com suas clínicas
    const user = await this.prisma.user.findUnique({
      where: { email: trimmedEmail },
      include: { clinics: true },
    });

    // 2. Verificar se está bloqueado temporariamente
    if (user && user.blockedUntil && user.blockedUntil > new Date()) {
      throw new UnauthorizedException({
        statusCode: HttpStatus.UNAUTHORIZED,
        message:
          'Conta bloqueada por excesso de tentativas. Contate o administrador da clínica.',
        error: 'LockedAccount',
      });
    }

    // 3. Se usuário não existe ou senha não bate
    if (!user || !verifyPassword(password, user.passwordHash)) {
      // Registrar tentativa fracassada
      await this.prisma.loginAttempt.create({
        data: {
          email: trimmedEmail,
          success: false,
        },
      });

      // Se o usuário existe, verificar se deve ser bloqueado
      if (user) {
        const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
        const failedAttemptsCount = await this.prisma.loginAttempt.count({
          where: {
            email: trimmedEmail,
            success: false,
            attemptedAt: { gte: thirtyMinutesAgo },
          },
        });

        if (failedAttemptsCount >= 5) {
          // Bloquear por 30 minutos
          const blockedUntil = new Date(Date.now() + 30 * 60 * 1000);
          await this.prisma.user.update({
            where: { id: user.id },
            data: { blockedUntil },
          });

          throw new UnauthorizedException({
            statusCode: HttpStatus.UNAUTHORIZED,
            message:
              'Conta bloqueada por excesso de tentativas. Contate o administrador da clínica.',
            error: 'LockedAccount',
          });
        }
      }

      throw new UnauthorizedException({
        statusCode: HttpStatus.UNAUTHORIZED,
        message: 'E-mail ou senha incorretos.',
        error: 'InvalidCredentials',
      });
    }

    // 4. Verificar se a conta está ativa
    if (!user.active) {
      throw new UnauthorizedException({
        statusCode: HttpStatus.UNAUTHORIZED,
        message: 'Conta desativada. Contate o administrador da clínica.',
        error: 'InactiveAccount',
      });
    }

    // 4.1. Verificar clínicas ativas
    const accessibleClinics = await this.getAccessibleClinics(
      user.id,
      user.role,
    );
    if (accessibleClinics.length === 0) {
      throw new UnauthorizedException({
        statusCode: HttpStatus.UNAUTHORIZED,
        message: 'Nenhuma clínica associada a este usuário.',
        error: 'NoClinicsAssociated',
      });
    }

    let defaultClinic = accessibleClinics.find((c) => c.active);

    if (!defaultClinic && user.role === 'ADMIN') {
      defaultClinic = accessibleClinics[0];
    }

    if (!defaultClinic) {
      throw new UnauthorizedException({
        statusCode: HttpStatus.UNAUTHORIZED,
        message: 'Clínica desativada. Entre em contato com o suporte.',
        error: 'InactiveClinic',
      });
    }

    // Login bem-sucedido: registrar sucesso e limpar bloqueio se houver
    await this.prisma.loginAttempt.create({
      data: {
        email: trimmedEmail,
        success: true,
      },
    });

    if (user.blockedUntil) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { blockedUntil: null },
      });
    }

    // 5. Emitir JWT Token
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      clinicId: defaultClinic.id,
    };

    const token = jwt.sign(payload, this.jwtSecret, { expiresIn: '1h' });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        clinicId: defaultClinic.id,
      },
    };
  }

  /**
   * Inicia o fluxo de recuperação de senha (UC_003).
   * Retorna mensagem genérica mesmo se o e-mail não estiver cadastrado.
   */
  async recoverPassword(email: string) {
    if (!email) {
      throw new BadRequestException('E-mail é obrigatório');
    }

    const trimmedEmail = email.trim().toLowerCase();

    // Verificar se o usuário existe
    const user = await this.prisma.user.findUnique({
      where: { email: trimmedEmail },
    });

    // Resposta padrão genérica para segurança (FA_01)
    const genericResponse = {
      message:
        'Se o e-mail estiver cadastrado, as instruções de redefinição foram enviadas.',
    };

    if (!user) {
      return genericResponse;
    }

    // Gerar token único temporário
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hora de validade

    await this.prisma.passwordRecoveryToken.create({
      data: {
        email: trimmedEmail,
        token,
        expiresAt,
      },
    });

    // Retorna o token junto na resposta no ambiente local/teste para facilitar a simulação no frontend
    return {
      ...genericResponse,
      dev_recovery_token: token, // Facilitador de testes locais
    };
  }

  /**
   * Redefine a senha de um usuário usando um token válido (UC_003).
   */
  async resetPassword(body: Record<string, string>) {
    const { token, password } = body;

    if (!token || !password) {
      throw new BadRequestException('Token e nova senha são obrigatórios');
    }

    // Validar critérios de segurança da nova senha: mínimo 8 caracteres, letras e números
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(password)) {
      throw new BadRequestException(
        'A senha deve ter no mínimo 8 caracteres e conter pelo menos uma letra e um número.',
      );
    }

    // Buscar o token de recuperação ativo e não utilizado
    const recoveryToken = await this.prisma.passwordRecoveryToken.findFirst({
      where: {
        token,
        used: false,
        expiresAt: { gte: new Date() },
      },
    });

    if (!recoveryToken) {
      throw new BadRequestException(
        'Link expirado ou inválido. Solicite uma nova recuperação de senha.',
      );
    }

    // Buscar usuário pelo e-mail
    const user = await this.prisma.user.findUnique({
      where: { email: recoveryToken.email },
    });

    if (!user) {
      throw new BadRequestException('Usuário não encontrado.');
    }

    // Hash da nova senha
    const newPasswordHash = hashPassword(password);

    // Atualizar senha do usuário, marcar como ativo (validação de e-mail) e marcar token como usado
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash: newPasswordHash,
          active: true, // Ativa a conta (validação por e-mail no primeiro acesso)
          blockedUntil: null, // Desbloquear conta caso estivesse bloqueada
        },
      }),
      this.prisma.passwordRecoveryToken.update({
        where: { id: recoveryToken.id },
        data: { used: true },
      }),
    ]);

    return { message: 'Senha redefinida com sucesso.' };
  }

  /**
   * Retorna todas as clínicas às quais um usuário tem acesso.
   */
  async getAccessibleClinics(userId: string, role: string): Promise<Clinic[]> {
    const directClinics = await this.prisma.clinic.findMany({
      where: {
        users: { some: { id: userId } },
      },
    });

    if (role !== 'ADMIN') {
      return directClinics;
    }

    const descendantIds = new Set<string>();
    let queue = [userId];
    while (queue.length > 0) {
      const currentIds = queue;
      queue = [];
      const users = await this.prisma.user.findMany({
        where: { createdById: { in: currentIds } },
        select: { id: true },
      });
      for (const u of users) {
        if (!descendantIds.has(u.id)) {
          descendantIds.add(u.id);
          queue.push(u.id);
        }
      }
    }

    const allowedCreatorIds = Array.from(descendantIds).concat(userId);
    const createdClinics = await this.prisma.clinic.findMany({
      where: {
        createdById: { in: allowedCreatorIds },
      },
    });

    const allClinicsMap = new Map<string, Clinic>();
    for (const c of directClinics) {
      allClinicsMap.set(c.id, c);
    }
    for (const c of createdClinics) {
      allClinicsMap.set(c.id, c);
    }

    return Array.from(allClinicsMap.values());
  }

  /**
   * Verifica se o usuário tem permissão para acessar uma clínica específica.
   */
  async hasAccessToClinic(
    userId: string,
    role: string,
    clinicId: string,
  ): Promise<boolean> {
    const memberCount = await this.prisma.clinic.count({
      where: {
        id: clinicId,
        users: { some: { id: userId } },
      },
    });
    if (memberCount > 0) {
      return true;
    }

    if (role !== 'ADMIN') {
      return false;
    }

    const clinic = await this.prisma.clinic.findUnique({
      where: { id: clinicId },
      select: { createdById: true },
    });

    if (!clinic || !clinic.createdById) {
      return false;
    }

    if (clinic.createdById === userId) {
      return true;
    }

    let currentCreatorId = clinic.createdById;
    const visited = new Set<string>();
    visited.add(currentCreatorId);

    while (currentCreatorId) {
      const creatorUser = await this.prisma.user.findUnique({
        where: { id: currentCreatorId },
        select: { createdById: true },
      });

      if (!creatorUser || !creatorUser.createdById) {
        break;
      }

      if (creatorUser.createdById === userId) {
        return true;
      }

      if (visited.has(creatorUser.createdById)) {
        break;
      }
      visited.add(creatorUser.createdById);
      currentCreatorId = creatorUser.createdById;
    }

    return false;
  }

  /**
   * Troca a clínica ativa do usuário gerando um novo token.
   */
  async switchClinic(userId: string, targetClinicId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('Usuário não encontrado');
    }

    if (!user.active) {
      throw new UnauthorizedException('Conta desativada.');
    }

    const hasAccess = await this.hasAccessToClinic(
      user.id,
      user.role,
      targetClinicId,
    );
    if (!hasAccess) {
      throw new UnauthorizedException(
        'Acesso negado para a clínica especificada.',
      );
    }

    const clinic = await this.prisma.clinic.findUnique({
      where: { id: targetClinicId },
    });

    if (!clinic) {
      throw new UnauthorizedException('Clínica não encontrada.');
    }

    if (!clinic.active && user.role !== 'ADMIN') {
      throw new UnauthorizedException({
        statusCode: HttpStatus.UNAUTHORIZED,
        message: 'Clínica desativada. Entre em contato com o suporte.',
        error: 'InactiveClinic',
      });
    }

    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      clinicId: clinic.id,
    };

    const token = jwt.sign(payload, this.jwtSecret, { expiresIn: '1h' });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        clinicId: clinic.id,
      },
    };
  }

  /**
   * Solicita o envio do código OTP para o e-mail do paciente.
   */
  async sendPatientOtp(email: string) {
    if (!email) {
      throw new BadRequestException('E-mail é obrigatório');
    }

    const trimmedEmail = email.trim().toLowerCase();

    // 1. Buscar paciente ativo
    const patient = await this.prisma.patient.findFirst({
      where: { email: trimmedEmail, active: true },
    });

    if (!patient) {
      throw new BadRequestException('Paciente não cadastrado ou inativo.');
    }

    // 2. Limite de reenvio em 60 segundos (cooldown)
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
    const recentOtp = await this.prisma.patientOtp.findFirst({
      where: {
        email: trimmedEmail,
        createdAt: { gte: oneMinuteAgo },
      },
    });

    if (recentOtp) {
      throw new BadRequestException(
        'Por favor, aguarde 60 segundos antes de solicitar um novo código.',
      );
    }

    // 3. Invalida OTPs anteriores
    await this.prisma.patientOtp.updateMany({
      where: { email: trimmedEmail, used: false },
      data: { used: true },
    });

    // 4. Gerar OTP de 6 dígitos
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutos

    // 5. Salvar OTP no banco
    await this.prisma.patientOtp.create({
      data: {
        email: trimmedEmail,
        code: otpCode,
        expiresAt,
      },
    });

    // 6. Enviar e-mail
    await this.mailService.sendOtpEmail(trimmedEmail, patient.name, otpCode);

    return { message: 'Código OTP enviado com sucesso.' };
  }

  /**
   * Valida o código OTP e emite o token JWT de 2 dias.
   */
  async verifyPatientOtp(email: string, code: string) {
    if (!email || !code) {
      throw new BadRequestException('E-mail e código são obrigatórios');
    }

    const trimmedEmail = email.trim().toLowerCase();

    // 1. Obter OTP ativo para este e-mail
    const otp = await this.prisma.patientOtp.findFirst({
      where: { email: trimmedEmail, used: false },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp) {
      throw new UnauthorizedException('Código inválido ou expirado.');
    }

    // 2. Verificar expiração
    if (otp.expiresAt < new Date()) {
      throw new UnauthorizedException('Código expirado.');
    }

    // 3. Verificar código e rastrear tentativas
    if (otp.code !== code) {
      const updatedAttempts = otp.attempts + 1;

      if (updatedAttempts >= 5) {
        // Invalida o código após 5 erros
        await this.prisma.patientOtp.update({
          where: { id: otp.id },
          data: { attempts: updatedAttempts, used: true },
        });
        throw new UnauthorizedException(
          'Código inválido. Limite de tentativas excedido. Solicite um novo código.',
        );
      }

      await this.prisma.patientOtp.update({
        where: { id: otp.id },
        data: { attempts: updatedAttempts },
      });

      throw new UnauthorizedException('Código inválido.');
    }

    // 4. Marcar OTP como utilizado
    await this.prisma.patientOtp.update({
      where: { id: otp.id },
      data: { used: true },
    });

    // 5. Buscar paciente para dados do JWT
    const patient = await this.prisma.patient.findFirst({
      where: { email: trimmedEmail, active: true },
    });

    if (!patient) {
      throw new UnauthorizedException('Paciente não encontrado ou inativo.');
    }

    // 6. Gerar Token JWT com duração de 2 dias
    const payload = {
      sub: patient.id,
      email: patient.email,
      role: 'PATIENT',
      clinicId: patient.clinicId,
    };

    const token = jwt.sign(payload, this.jwtSecret, { expiresIn: '2d' });

    return {
      token,
      patient: {
        id: patient.id,
        email: patient.email,
        name: patient.name,
        clinicId: patient.clinicId,
      },
    };
  }

  /**
   * Registra a chave pública biométrica do paciente.
   */
  async registerPatientBiometric(patientId: string, publicKey: string, deviceName?: string) {
    const patient = await this.prisma.patient.findUnique({
      where: { id: patientId },
    });

    if (!patient || !patient.active) {
      throw new BadRequestException('Paciente não encontrado ou inativo.');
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

  /**
   * Gera um desafio criptográfico temporário para o login biométrico.
   */
  async getPatientBiometricChallenge(email: string) {
    if (!email) {
      throw new BadRequestException('E-mail é obrigatório');
    }

    const trimmedEmail = email.trim().toLowerCase();

    const patient = await this.prisma.patient.findFirst({
      where: { email: trimmedEmail, active: true },
    });

    if (!patient || !patient.biometricPublicKey) {
      throw new BadRequestException('Biometria não configurada para este paciente.');
    }

    // Gerar um UUID/desafio aleatório
    const challenge = crypto.randomUUID();
    
    // Assinar stateless challengeToken com validade de 5 minutos
    const challengePayload = {
      challenge,
      email: trimmedEmail,
      expiresAt: Date.now() + 5 * 60 * 1000,
    };

    const challengeToken = jwt.sign(challengePayload, this.jwtSecret, { expiresIn: '5m' });

    return { challenge, challengeToken };
  }

  /**
   * Valida a assinatura do desafio e emite o token JWT de 2 dias do paciente.
   */
  async loginPatientBiometric(email: string, signature: string, challengeToken: string) {
    if (!email || !signature || !challengeToken) {
      throw new BadRequestException('E-mail, assinatura e challengeToken são obrigatórios.');
    }

    const trimmedEmail = email.trim().toLowerCase();

    // 1. Decodificar e validar o challengeToken
    let payload: any;
    try {
      payload = jwt.verify(challengeToken, this.jwtSecret);
    } catch (err) {
      throw new UnauthorizedException('Desafio inválido ou expirado.');
    }

    if (!payload || payload.email !== trimmedEmail || payload.expiresAt < Date.now()) {
      throw new UnauthorizedException('Desafio inválido ou expirado.');
    }

    const { challenge } = payload;

    // 2. Buscar paciente
    const patient = await this.prisma.patient.findFirst({
      where: { email: trimmedEmail, active: true },
    });

    if (!patient || !patient.biometricPublicKey) {
      throw new UnauthorizedException('Biometria não configurada para este paciente.');
    }

    // 3. Importar chave pública e verificar assinatura
    try {
      const pubKey = crypto.createPublicKey({
        key: JSON.parse(patient.biometricPublicKey),
        format: 'jwk',
      });

      const isValid = crypto.verify(
        'sha256',
        Buffer.from(challenge),
        pubKey,
        Buffer.from(signature, 'base64')
      );

      if (!isValid) {
        throw new UnauthorizedException('Assinatura biométrica inválida.');
      }
    } catch (err) {
      throw new UnauthorizedException('Falha na verificação da assinatura biométrica.');
    }

    // 4. Login bem-sucedido: gerar token de 2 dias
    const jwtPayload = {
      sub: patient.id,
      email: patient.email,
      role: 'PATIENT',
      clinicId: patient.clinicId,
    };

    const token = jwt.sign(jwtPayload, this.jwtSecret, { expiresIn: '2d' });

    return {
      token,
      patient: {
        id: patient.id,
        email: patient.email,
        name: patient.name,
        clinicId: patient.clinicId,
      },
    };
  }
}
