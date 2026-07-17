import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

interface RequestWithUser extends Request {
  user?: {
    userId: string;
    email: string;
    role: string;
    clinicId: string;
    name: string;
  };
}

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

  @Post('switch-clinic')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  switchClinic(
    @Req() req: RequestWithUser,
    @Body('clinicId') clinicId: string,
  ) {
    const userId = req.user?.userId ?? '';
    return this.authService.switchClinic(userId, clinicId);
  }

  @Post('patient/otp')
  @HttpCode(HttpStatus.OK)
  sendPatientOtp(@Body('email') email: string) {
    return this.authService.sendPatientOtp(email);
  }

  @Post('patient/verify')
  @HttpCode(HttpStatus.OK)
  verifyPatientOtp(@Body('email') email: string, @Body('code') code: string) {
    return this.authService.verifyPatientOtp(email, code);
  }

  @Post('patient/biometric/challenge')
  @HttpCode(HttpStatus.OK)
  getPatientBiometricChallenge(@Body('email') email: string) {
    return this.authService.getPatientBiometricChallenge(email);
  }

  @Post('patient/biometric/login')
  @HttpCode(HttpStatus.OK)
  loginPatientBiometric(
    @Body('email') email: string,
    @Body('signature') signature: string,
    @Body('challengeToken') challengeToken: string,
  ) {
    return this.authService.loginPatientBiometric(email, signature, challengeToken);
  }
}
