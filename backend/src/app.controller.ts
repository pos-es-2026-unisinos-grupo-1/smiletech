import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  NotFoundException,
} from '@nestjs/common';
import { AppService } from './app.service';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard';
import { GetUser } from './common/decorators/get-user.decorator';
import { ConfigService } from '@nestjs/config';
import * as jwt from 'jsonwebtoken';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly configService: ConfigService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('auth/me')
  @UseGuards(JwtAuthGuard)
  getMe(@GetUser() user: Record<string, unknown>) {
    return user;
  }

  @Post('auth/simulate')
  simulate(@Body() body: { email: string; name: string; role: string }) {
    if (
      this.configService.get<string>('NODE_ENV') !== 'development' ||
      this.configService.get<string>('ENABLE_AUTH_SIMULATOR') !== 'true'
    ) {
      throw new NotFoundException();
    }
    const payload = {
      sub: 'simulated-supabase-uid-123456789',
      email: body.email,
      role: body.role || 'DENTIST',
      user_metadata: {
        full_name: body.name || 'Usuário Simulado',
      },
      iss: 'supabase',
      aud: 'authenticated',
    };

    const secret =
      this.configService.get<string>('SUPABASE_JWT_SECRET') ||
      'sua-jwt-secret-do-supabase';
    const token = jwt.sign(payload, secret, { expiresIn: '1h' });

    return { token, user: payload };
  }
}
