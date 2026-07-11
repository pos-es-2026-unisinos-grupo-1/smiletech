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
export class ScheduleStaffGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const role = context.switchToHttp().getRequest<RequestWithUser>()
      .user?.role;

    if (role !== 'ADMIN' && role !== 'RECEPTIONIST') {
      throw new ForbiddenException(
        'Apenas administradores e recepcionistas podem consultar dentistas.',
      );
    }

    return true;
  }
}
