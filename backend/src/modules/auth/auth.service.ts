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

@Injectable()
export class AuthService {
  private readonly jwtSecret: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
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

    // 1. Buscar usuário
    const user = await this.prisma.user.findUnique({
      where: { email: trimmedEmail },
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
      clinicId: user.clinicId,
    };

    const token = jwt.sign(payload, this.jwtSecret, { expiresIn: '1h' });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        clinicId: user.clinicId,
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
}
