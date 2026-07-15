import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthService } from './auth.service';

interface JwtPayload {
  sub: string; // userId
  email: string;
  role: string;
  clinicId: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {
    const secret =
      configService.get<string>('JWT_SECRET') ||
      configService.get<string>('SUPABASE_JWT_SECRET') ||
      'sua-chave-secreta-local-jwt';

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
      algorithms: ['HS256'],
    });
  }

  async validate(payload: JwtPayload) {
    if (!payload || !payload.sub || !payload.clinicId) {
      throw new UnauthorizedException('Token inválido');
    }

    // Se a role for PATIENT, busca e valida na tabela Patient
    if (payload.role === 'PATIENT') {
      const patient = await this.prisma.patient.findUnique({
        where: { id: payload.sub },
      });

      if (!patient) {
        throw new UnauthorizedException('Paciente não encontrado');
      }

      if (!patient.active) {
        throw new UnauthorizedException(
          'Conta de paciente desativada. Contate a clínica.',
        );
      }

      if (patient.clinicId !== payload.clinicId) {
        throw new UnauthorizedException(
          'Acesso negado para a clínica especificada.',
        );
      }

      return {
        userId: patient.id,
        email: patient.email || '',
        role: 'PATIENT',
        clinicId: patient.clinicId,
        name: patient.name,
      };
    }

    // Buscar usuário no banco de dados para validar regras de ativo/bloqueado
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user) {
      throw new UnauthorizedException('Usuário não encontrado');
    }

    if (!user.active) {
      throw new UnauthorizedException(
        'Conta desativada. Contate o administrador da clínica.',
      );
    }

    if (user.blockedUntil && user.blockedUntil > new Date()) {
      throw new UnauthorizedException('Conta temporariamente bloqueada.');
    }

    // Validar se o usuário tem acesso à clínica especificada no payload do token
    const hasAccess = await this.authService.hasAccessToClinic(
      user.id,
      user.role,
      payload.clinicId,
    );
    if (!hasAccess) {
      throw new UnauthorizedException(
        'Acesso negado para a clínica especificada.',
      );
    }

    return {
      userId: user.id,
      email: user.email,
      role: user.role,
      clinicId: payload.clinicId,
      name: user.name,
    };
  }
}
