import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';

interface RequestWithUser {
  user?: {
    role: string;
  };
}

@Injectable()
export class AppointmentManagerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const role = request.user?.role;

    if (role !== 'ADMIN' && role !== 'RECEPTIONIST') {
      throw new ForbiddenException(
        'Apenas recepcionistas e administradores podem gerenciar agendamentos.',
      );
    }

    return true;
  }
}
