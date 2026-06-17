import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() body: Record<string, string>) {
    return this.authService.login(body);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout() {
    // JWT é stateless, no frontend limpamos o token.
    // Retornamos OK para registrar na auditoria/confirmar a ação.
    return { message: 'Sessão encerrada com sucesso.' };
  }

  @Post('recover-password')
  @HttpCode(HttpStatus.OK)
  recoverPassword(@Body() body: Record<string, string>) {
    return this.authService.recoverPassword(body.email);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  resetPassword(@Body() body: Record<string, string>) {
    return this.authService.resetPassword(body);
  }
}
