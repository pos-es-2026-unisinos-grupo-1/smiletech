import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';

interface RequestWithUser {
  user?: {
    userId: string;
    role: string;
  };
  params?: {
    dentistId?: string;
  };
}

@Injectable()
export class ScheduleAccessGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;
    const dentistId = request.params?.dentistId;

    if (!user) {
      throw new ForbiddenException('Acesso negado.');
    }

    if (user.role === 'ADMIN' || user.role === 'RECEPTIONIST') {
      return true;
    }

    if (user.role === 'DENTIST' && dentistId === user.userId) {
      return true;
    }

    throw new ForbiddenException(
      'Você não tem permissão para acessar esta grade de horários.',
    );
  }
}
