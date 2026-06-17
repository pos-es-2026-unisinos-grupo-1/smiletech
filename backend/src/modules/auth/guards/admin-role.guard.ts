import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';

interface RequestWithUser {
  user?: {
    userId: string;
    email: string;
    role: string;
    clinicId: string;
    name: string;
  };
}

@Injectable()
export class AdminRoleGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;

    if (!user || user.role !== 'ADMIN') {
      throw new ForbiddenException(
        'Apenas administradores podem realizar esta ação.',
      );
    }

    return true;
  }
}
