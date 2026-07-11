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
export class CalendarViewerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const role = request.user?.role;

    if (role !== 'ADMIN' && role !== 'RECEPTIONIST' && role !== 'DENTIST') {
      throw new ForbiddenException(
        'Acesso negado à visualização do calendário.',
      );
    }

    return true;
  }
}
