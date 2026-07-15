import {
  Injectable,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { ALLOW_PATIENT_KEY } from '../decorators/allow-patient.decorator';

interface RequestWithUser {
  user?: {
    role: string;
  };
}

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isAuth = await super.canActivate(context);
    if (!isAuth) {
      return false;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;

    if (user && user.role === 'PATIENT') {
      const allowPatient = this.reflector.getAllAndOverride<boolean>(
        ALLOW_PATIENT_KEY,
        [context.getHandler(), context.getClass()],
      );

      if (!allowPatient) {
        throw new ForbiddenException(
          'Acesso negado para o perfil de paciente.',
        );
      }
    }

    return true;
  }
}
