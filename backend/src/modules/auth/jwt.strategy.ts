import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';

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
    if (!payload || !payload.sub) {
      throw new UnauthorizedException('Token inválido');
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

    return {
      userId: user.id,
      email: user.email,
      role: user.role,
      clinicId: user.clinicId,
      name: user.name,
    };
  }
}
