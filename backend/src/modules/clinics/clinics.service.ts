import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateClinicDto } from './dto/update-clinic.dto';
import { RegisterClinicDto } from './dto/register-clinic.dto';
import { hashPassword } from '../../common/utils/crypto';
import { Clinic } from '@prisma/client';

@Injectable()
export class ClinicsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Encontra uma clínica pelo ID.
   */
  async findOne(clinicId: string) {
    const clinic = await this.prisma.clinic.findUnique({
      where: { id: clinicId },
    });

    if (!clinic) {
      throw new NotFoundException('Clínica não encontrada.');
    }

    return clinic;
  }

  /**
   * Cria uma nova clínica cadastrada por um admin.
   */
  async create(
    data: {
      name: string;
      cnpj: string;
      phone?: string;
      email?: string;
      address?: string;
      latitude?: number;
      longitude?: number;
    },
    creatorUserId: string,
  ) {
    const { name, cnpj, phone, email, address, latitude, longitude } = data;

    if (!name || !cnpj) {
      throw new BadRequestException('Nome da clínica e CNPJ são obrigatórios.');
    }

    const trimmedCnpj = cnpj.replace(/\D/g, '');
    if (trimmedCnpj.length !== 14) {
      throw new BadRequestException('CNPJ inválido. Deve possuir 14 dígitos.');
    }

    const existingClinic = await this.prisma.clinic.findFirst({
      where: {
        cnpj: trimmedCnpj,
        active: true,
      },
    });

    if (existingClinic) {
      throw new BadRequestException(
        'Já existe uma clínica ativa cadastrada com este CNPJ.',
      );
    }

    const clinic = await this.prisma.clinic.create({
      data: {
        name: name.trim(),
        cnpj: trimmedCnpj,
        phone: phone?.trim(),
        email: email?.trim(),
        address: address?.trim(),
        latitude: latitude !== undefined ? latitude : null,
        longitude: longitude !== undefined ? longitude : null,
        active: true,
        createdById: creatorUserId,
        users: {
          connect: { id: creatorUserId },
        },
      },
    });

    return {
      message: 'Clínica criada com sucesso.',
      clinic,
    };
  }

  /**
   * Verifica se o usuário tem permissão para acessar ou gerenciar uma clínica específica.
   */
  async hasAccess(
    userId: string,
    role: string,
    clinicId: string,
  ): Promise<boolean> {
    const memberCount = await this.prisma.clinic.count({
      where: {
        id: clinicId,
        users: { some: { id: userId } },
      },
    });
    if (memberCount > 0) {
      return true;
    }

    if (role !== 'ADMIN') {
      return false;
    }

    const clinic = await this.prisma.clinic.findUnique({
      where: { id: clinicId },
      select: { createdById: true },
    });

    if (!clinic || !clinic.createdById) {
      return false;
    }

    if (clinic.createdById === userId) {
      return true;
    }

    let currentCreatorId = clinic.createdById;
    const visited = new Set<string>();
    visited.add(currentCreatorId);

    while (currentCreatorId) {
      const creatorUser = await this.prisma.user.findUnique({
        where: { id: currentCreatorId },
        select: { createdById: true },
      });

      if (!creatorUser || !creatorUser.createdById) {
        break;
      }

      if (creatorUser.createdById === userId) {
        return true;
      }

      if (visited.has(creatorUser.createdById)) {
        break;
      }
      visited.add(creatorUser.createdById);
      currentCreatorId = creatorUser.createdById;
    }

    return false;
  }

  /**
   * Lista todas as clínicas acessíveis a um usuário.
   */
  async findAll(userId: string, role: string): Promise<Clinic[]> {
    const directClinics = await this.prisma.clinic.findMany({
      where: {
        users: { some: { id: userId } },
      },
      orderBy: { name: 'asc' },
    });

    if (role !== 'ADMIN') {
      return directClinics;
    }

    const descendantIds = new Set<string>();
    let queue = [userId];
    while (queue.length > 0) {
      const currentIds = queue;
      queue = [];
      const users = await this.prisma.user.findMany({
        where: { createdById: { in: currentIds } },
        select: { id: true },
      });
      for (const u of users) {
        if (!descendantIds.has(u.id)) {
          descendantIds.add(u.id);
          queue.push(u.id);
        }
      }
    }

    const allowedCreatorIds = Array.from(descendantIds).concat(userId);
    const createdClinics = await this.prisma.clinic.findMany({
      where: {
        createdById: { in: allowedCreatorIds },
      },
      orderBy: { name: 'asc' },
    });

    const allClinicsMap = new Map<string, Clinic>();
    for (const c of directClinics) {
      allClinicsMap.set(c.id, c);
    }
    for (const c of createdClinics) {
      allClinicsMap.set(c.id, c);
    }

    return Array.from(allClinicsMap.values());
  }

  /**
   * Atualiza os dados de uma clínica.
   */
  async update(
    clinicId: string,
    data: UpdateClinicDto,
    userId?: string,
    role?: string,
  ) {
    if (userId && role) {
      const authorized = await this.hasAccess(userId, role, clinicId);
      if (!authorized) {
        throw new ForbiddenException(
          'Acesso negado para gerenciar esta clínica.',
        );
      }
    }

    const clinic = await this.prisma.clinic.findUnique({
      where: { id: clinicId },
    });

    if (!clinic) {
      throw new NotFoundException('Clínica não encontrada.');
    }

    if (!clinic.active) {
      throw new BadRequestException(
        'Não é possível editar uma clínica desativada.',
      );
    }

    const updatedClinic = await this.prisma.clinic.update({
      where: { id: clinicId },
      data: {
        name: data.name?.trim(),
        phone: data.phone?.trim(),
        email: data.email?.trim(),
        address: data.address?.trim(),
        latitude: data.latitude !== undefined ? data.latitude : undefined,
        longitude: data.longitude !== undefined ? data.longitude : undefined,
      },
    });

    return {
      message: 'Dados da clínica atualizados com sucesso.',
      clinic: updatedClinic,
    };
  }

  /**
   * Desativa uma clínica logicamente.
   */
  async deactivate(clinicId: string, userId?: string, role?: string) {
    if (userId && role) {
      const authorized = await this.hasAccess(userId, role, clinicId);
      if (!authorized) {
        throw new ForbiddenException(
          'Acesso negado para desativar esta clínica.',
        );
      }
    }

    const clinic = await this.prisma.clinic.findUnique({
      where: { id: clinicId },
    });

    if (!clinic) {
      throw new NotFoundException('Clínica não encontrada.');
    }

    if (!clinic.active) {
      throw new BadRequestException('Esta clínica já está desativada.');
    }

    const activeClinicsCount = await this.prisma.clinic.count({
      where: { active: true },
    });

    if (activeClinicsCount <= 1) {
      throw new BadRequestException(
        'Não é possível desativar a única clínica ativa do sistema.',
      );
    }

    const updatedClinic = await this.prisma.clinic.update({
      where: { id: clinicId },
      data: { active: false },
    });

    return {
      message: 'Clínica desativada com sucesso.',
      clinic: updatedClinic,
    };
  }

  /**
   * Ativa uma clínica logicamente.
   */
  async activate(clinicId: string, userId?: string, role?: string) {
    if (userId && role) {
      const authorized = await this.hasAccess(userId, role, clinicId);
      if (!authorized) {
        throw new ForbiddenException('Acesso negado para ativar esta clínica.');
      }
    }

    const clinic = await this.prisma.clinic.findUnique({
      where: { id: clinicId },
    });

    if (!clinic) {
      throw new NotFoundException('Clínica não encontrada.');
    }

    if (clinic.active) {
      throw new BadRequestException('Esta clínica já está ativa.');
    }

    const updatedClinic = await this.prisma.clinic.update({
      where: { id: clinicId },
      data: { active: true },
    });

    return {
      message: 'Clínica ativada com sucesso.',
      clinic: updatedClinic,
    };
  }

  /**
   * Registra uma nova clínica e seu primeiro usuário administrador.
   */
  async registerClinic(data: RegisterClinicDto) {
    const {
      clinicName,
      cnpj,
      clinicPhone,
      clinicEmail,
      clinicAddress,
      adminName,
      adminEmail,
      password,
    } = data;

    if (!clinicName || !cnpj || !adminName || !adminEmail || !password) {
      throw new BadRequestException(
        'Nome da clínica, CNPJ, nome do administrador, e-mail e senha são obrigatórios.',
      );
    }

    const trimmedCnpj = cnpj.replace(/\D/g, '');
    if (trimmedCnpj.length !== 14) {
      throw new BadRequestException('CNPJ inválido. Deve possuir 14 dígitos.');
    }

    const existingClinic = await this.prisma.clinic.findFirst({
      where: {
        cnpj: trimmedCnpj,
        active: true,
      },
    });

    if (existingClinic) {
      throw new BadRequestException(
        'Já existe uma clínica ativa cadastrada com este CNPJ.',
      );
    }

    const trimmedAdminEmail = adminEmail.trim().toLowerCase();
    const existingUser = await this.prisma.user.findUnique({
      where: { email: trimmedAdminEmail },
    });

    if (existingUser) {
      throw new BadRequestException(
        'O e-mail do administrador já está cadastrado.',
      );
    }

    const passwordHash = hashPassword(password);

    const result = await this.prisma.$transaction(async (tx) => {
      const clinic = await tx.clinic.create({
        data: {
          name: clinicName.trim(),
          cnpj: trimmedCnpj,
          phone: clinicPhone?.trim(),
          email: clinicEmail?.trim(),
          address: clinicAddress?.trim(),
          active: true,
        },
      });

      const user = await tx.user.create({
        data: {
          email: trimmedAdminEmail,
          name: adminName.trim(),
          passwordHash,
          role: 'ADMIN',
          active: true,
          clinics: {
            connect: { id: clinic.id },
          },
        },
      });

      const updatedClinic = await tx.clinic.update({
        where: { id: clinic.id },
        data: { createdById: user.id },
      });

      return { clinic: updatedClinic, user };
    });

    return {
      message: 'Clínica e administrador registrados com sucesso.',
      clinic: result.clinic,
      admin: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
      },
    };
  }
}
