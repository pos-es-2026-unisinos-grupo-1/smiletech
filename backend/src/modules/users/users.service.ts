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
import { Prisma } from '@prisma/client';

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
      where: {
        clinics: { some: { id: clinicId } },
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        active: true,
        createdAt: true,
        updatedAt: true,
        clinics: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Cria um novo usuário inativo e envia e-mail de boas-vindas.
   */
  async create(
    creatorUserId: string,
    data: { email: string; name: string; role: string; clinicIds: string[] },
  ) {
    const { email, name, role, clinicIds } = data;

    if (!email || !name || !role) {
      throw new BadRequestException('E-mail, nome e papel são obrigatórios.');
    }

    if (!clinicIds || clinicIds.length === 0) {
      throw new BadRequestException(
        'Pelo menos uma clínica deve ser associada.',
      );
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

    // 3. Criar o usuário inativo no banco de dados local vinculado às clínicas
    const user = await this.prisma.user.create({
      data: {
        email: trimmedEmail,
        name: name.trim(),
        role,
        passwordHash,
        active: false, // Novos usuários iniciam inativos
        createdById: creatorUserId,
        clinics: {
          connect: clinicIds.map((id) => ({ id })),
        },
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
   * Altera os dados de um usuário (nome, papel, clínicas).
   */
  async update(
    id: string,
    data: { name?: string; role?: string; clinicIds?: string[] },
    currentUserId: string,
    currentUserRole: string,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { clinics: true },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    if (currentUserRole !== 'ADMIN' && currentUserId !== id) {
      throw new ForbiddenException(
        'Você não tem permissão para alterar este perfil.',
      );
    }

    if (currentUserRole === 'ADMIN') {
      let hasOverlap = false;
      for (const clinic of user.clinics) {
        const adminMembership = await this.prisma.clinic.count({
          where: { id: clinic.id, users: { some: { id: currentUserId } } },
        });
        if (adminMembership > 0) {
          hasOverlap = true;
          break;
        }
      }

      if (!hasOverlap) {
        let currentCreatorId = user.createdById;
        const visited = new Set<string>();
        if (currentCreatorId) visited.add(currentCreatorId);

        while (currentCreatorId) {
          if (currentCreatorId === currentUserId) {
            hasOverlap = true;
            break;
          }
          const creatorUser = await this.prisma.user.findUnique({
            where: { id: currentCreatorId },
            select: { createdById: true },
          });
          if (
            !creatorUser ||
            !creatorUser.createdById ||
            visited.has(creatorUser.createdById)
          ) {
            break;
          }
          visited.add(creatorUser.createdById);
          currentCreatorId = creatorUser.createdById;
        }
      }

      if (!hasOverlap) {
        throw new ForbiddenException('Acesso negado a este perfil.');
      }
    }

    const updateData: Prisma.UserUpdateInput = {};
    if (data.name) updateData.name = data.name.trim();

    if (data.role && currentUserRole === 'ADMIN') {
      updateData.role = data.role;
    }

    if (data.clinicIds && currentUserRole === 'ADMIN') {
      if (data.clinicIds.length === 0) {
        throw new BadRequestException(
          'Pelo menos uma clínica deve ser associada.',
        );
      }
      updateData.clinics = {
        set: data.clinicIds.map((id) => ({ id })),
      };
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
  async toggleActive(
    currentUserId: string,
    currentUserRole: string,
    id: string,
  ) {
    if (currentUserId === id) {
      throw new BadRequestException(
        'Não é possível desativar sua própria conta.',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { clinics: true },
    });

    if (!user) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    if (currentUserRole !== 'ADMIN') {
      throw new ForbiddenException(
        'Apenas administradores podem gerenciar o status da conta.',
      );
    }

    let hasOverlap = false;
    for (const clinic of user.clinics) {
      const adminMembership = await this.prisma.clinic.count({
        where: { id: clinic.id, users: { some: { id: currentUserId } } },
      });
      if (adminMembership > 0) {
        hasOverlap = true;
        break;
      }
    }

    if (!hasOverlap) {
      let currentCreatorId = user.createdById;
      const visited = new Set<string>();
      if (currentCreatorId) visited.add(currentCreatorId);

      while (currentCreatorId) {
        if (currentCreatorId === currentUserId) {
          hasOverlap = true;
          break;
        }
        const creatorUser = await this.prisma.user.findUnique({
          where: { id: currentCreatorId },
          select: { createdById: true },
        });
        if (
          !creatorUser ||
          !creatorUser.createdById ||
          visited.has(creatorUser.createdById)
        ) {
          break;
        }
        visited.add(creatorUser.createdById);
        currentCreatorId = creatorUser.createdById;
      }
    }

    if (!hasOverlap) {
      throw new ForbiddenException('Acesso negado a este perfil.');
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
