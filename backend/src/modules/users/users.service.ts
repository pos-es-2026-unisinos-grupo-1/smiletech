import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { hashPassword } from '../../common/utils/crypto';
import { MailService } from '../mail/mail.service';
import * as crypto from 'crypto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  /**
   * Lista todos os usuários pertencentes à mesma clínica.
   */
  async findAll(clinicId: string) {
    return this.prisma.user.findMany({
      where: { clinicId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        active: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Cria um novo usuário inativo e envia e-mail de boas-vindas.
   */
  async create(
    clinicId: string,
    data: { email: string; name: string; role: string },
  ) {
    const { email, name, role } = data;

    if (!email || !name || !role) {
      throw new BadRequestException('E-mail, nome e papel são obrigatórios.');
    }

    const trimmedEmail = email.trim().toLowerCase();

    // 1. Verificar se o e-mail já está em uso
    const existingUser = await this.prisma.user.findUnique({
      where: { email: trimmedEmail },
    });

    if (existingUser) {
      throw new BadRequestException('E-mail já está em uso por outro usuário.');
    }

    // 2. Gerar uma senha aleatória segura e gerar o hash
    const tempPassword = crypto.randomBytes(16).toString('hex') + 'A1';
    const passwordHash = hashPassword(tempPassword);

    // 3. Criar o usuário inativo no banco de dados local vinculado à clínica
    const user = await this.prisma.user.create({
      data: {
        email: trimmedEmail,
        name: name.trim(),
        role,
        passwordHash,
        active: false, // Novos usuários iniciam inativos
        clinicId,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        active: true,
        createdAt: true,
      },
    });

    // 4. Criar um token de redefinição/configuração de senha válido por 24 horas
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 horas

    await this.prisma.passwordRecoveryToken.create({
      data: {
        email: trimmedEmail,
        token,
        expiresAt,
      },
    });

    // 5. Enviar e-mail de boas-vindas com o token para o Mailpit
    await this.mailService.sendWelcomeEmail(trimmedEmail, user.name, token);

    return {
      message:
        'Usuário criado com sucesso. Um e-mail foi enviado para definição de senha.',
      user,
    };
  }

  /**
   * Altera os dados de um usuário (nome, papel).
   */
  async update(
    clinicId: string,
    id: string,
    data: { name?: string; role?: string },
    currentUserId: string,
    currentUserRole: string,
  ) {
    // Verificar se o usuário está tentando alterar a própria conta ou se é administrador
    if (currentUserRole !== 'ADMIN' && currentUserId !== id) {
      throw new ForbiddenException(
        'Você não tem permissão para alterar este perfil.',
      );
    }

    const user = await this.prisma.user.findFirst({
      where: { id, clinicId },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado nesta clínica.');
    }

    const updateData: Record<string, string> = {};
    if (data.name) updateData.name = data.name.trim();

    // Apenas Administradores podem alterar a role de um usuário
    if (data.role && currentUserRole === 'ADMIN') {
      updateData.role = data.role;
    }

    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        active: true,
      },
    });

    return {
      message: 'Usuário atualizado.',
      user: updatedUser,
    };
  }

  /**
   * Alterna o estado ativo/inativo do usuário.
   */
  async toggleActive(clinicId: string, currentUserId: string, id: string) {
    // FE_02: Impede autodesativação
    if (currentUserId === id) {
      throw new BadRequestException(
        'Não é possível desativar sua própria conta.',
      );
    }

    const user = await this.prisma.user.findFirst({
      where: { id, clinicId },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado nesta clínica.');
    }

    const updatedUser = await this.prisma.user.update({
      where: { id },
      data: { active: !user.active },
      select: {
        id: true,
        name: true,
        active: true,
      },
    });

    const statusMsg = updatedUser.active ? 'ativado' : 'desativado';
    return {
      message: `Usuário ${statusMsg}.`,
      user: updatedUser,
    };
  }
}
