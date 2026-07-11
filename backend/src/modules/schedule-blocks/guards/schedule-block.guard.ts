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
export class ScheduleBlockGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const role = context.switchToHttp().getRequest<RequestWithUser>()
      .user?.role;

    if (role !== 'ADMIN' && role !== 'DENTIST') {
      throw new ForbiddenException(
        'Apenas dentistas e administradores podem bloquear horários na agenda.',
      );
    }

    return true;
  }
}
