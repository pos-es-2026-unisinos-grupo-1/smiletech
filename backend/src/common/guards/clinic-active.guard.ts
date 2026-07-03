import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

interface RequestWithUser {
  user?: {
    id: string;
    clinicId?: string;
    role: string;
  };
  path?: string;
  url?: string;
}

@Injectable()
export class ClinicActiveGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;

    // Se o usuário não estiver autenticado (rota pública), permite o acesso.
    if (!user || !user.clinicId) {
      return true;
    }

    // Buscar o status de atividade da clínica do usuário no banco (real-time)
    const clinic = await this.prisma.clinic.findUnique({
      where: { id: user.clinicId },
    });

    if (!clinic) {
      throw new ForbiddenException(
        'Clínica associada ao usuário não encontrada.',
      );
    }

    // Se a clínica estiver inativa:
    if (!clinic.active) {
      // Se for ADMIN, permite acesso EXCLUSIVAMENTE a rotas de clínica (/clinics)
      const path = request.path || request.url || '';
      const isClinicRoute = path.includes('/clinics');

      if (user.role === 'ADMIN' && isClinicRoute) {
        return true;
      }

      // Caso contrário, lança erro de acesso bloqueado
      throw new ForbiddenException(
        'Clínica desativada. Acesso bloqueado para este recurso.',
      );
    }

    return true;
  }
}
