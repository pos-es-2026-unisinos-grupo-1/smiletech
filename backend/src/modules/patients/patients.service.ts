import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { Prisma } from '@prisma/client';
import { validateCpf } from '../../common/utils/cpf';
import { StorageProvider, UploadedFile } from './providers/storage.provider';
import { Readable } from 'stream';

@Injectable()
export class PatientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageProvider: StorageProvider,
  ) {}

  /**
   * Listar todos os pacientes ativos de uma clínica, com busca.
   */
  async findAll(clinicId: string, search?: string) {
    const whereClause: Prisma.PatientWhereInput = {
      clinicId,
      active: true,
    };

    if (search) {
      const cleanSearch = search.trim();
      whereClause.OR = [
        { name: { contains: cleanSearch, mode: 'insensitive' } },
        { email: { contains: cleanSearch, mode: 'insensitive' } },
        { phone: { contains: cleanSearch, mode: 'insensitive' } },
        { cpf: { contains: cleanSearch, mode: 'insensitive' } },
      ];
    }

    return this.prisma.patient.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Retorna a quantidade de pacientes ativos da clínica.
   */
  async countActive(clinicId: string): Promise<number> {
    return this.prisma.patient.count({
      where: {
        clinicId,
        active: true,
      },
    });
  }

  /**
   * Retorna a quantidade de pacientes cadastrados
   * desde o início da semana.
   */
  async countNewThisWeek(clinicId: string): Promise<number> {
    const start = new Date();
    const day = start.getDay();

    const diff =
      start.getDate() - day + (day === 0 ? -6 : 1);

    start.setDate(diff);
    start.setHours(0, 0, 0, 0);

    return this.prisma.patient.count({
      where: {
        clinicId,
        createdAt: {
          gte: start,
        },
      },
    });
  }

  /**
   * Buscar ficha detalhada do paciente.
   */
  async findOne(clinicId: string, id: string) {
    const patient = await this.prisma.patient.findFirst({
      where: { id, clinicId },
      include: {
        anamneses: {
          orderBy: { createdAt: 'desc' },
          include: {
            uploadedBy: {
              select: { name: true },
            },
          },
        },
        documents: {
          orderBy: { createdAt: 'desc' },
          include: {
            uploadedBy: {
              select: { name: true },
            },
          },
        },
      },
    });

    if (!patient) {
      throw new NotFoundException('Paciente não encontrado.');
    }

    return patient;
  }

  /**
   * Criar um novo paciente na clínica.
   */
  async create(clinicId: string, dto: CreatePatientDto) {
    let cleanCpf = null;
    let cleanCep = null;

    if (dto.cpf) {
      cleanCpf = dto.cpf.replace(/[^\d]/g, '');
      if (!validateCpf(cleanCpf)) {
        throw new BadRequestException('CPF inválido.');
      }

      // RG_02: Unicidade de CPF ativo
      const existing = await this.prisma.patient.findFirst({
        where: { clinicId, cpf: cleanCpf, active: true },
      });

      if (existing) {
        throw new BadRequestException(
          'Já existe um paciente cadastrado com este CPF.',
        );
      }
    }

    if (dto.cep) {
      cleanCep = dto.cep.replace(/[^\d]/g, '');
    }

    return this.prisma.patient.create({
      data: {
        name: dto.name.trim(),
        email: dto.email?.trim() || null,
        phone: dto.phone?.trim() || null,
        cpf: cleanCpf,
        birthDate: dto.birthDate ? new Date(dto.birthDate) : null,
        cep: cleanCep,
        street: dto.street?.trim() || null,
        number: dto.number?.trim() || null,
        complement: dto.complement?.trim() || null,
        neighborhood: dto.neighborhood?.trim() || null,
        city: dto.city?.trim() || null,
        state: dto.state?.trim() || null,
        clinicId,
      },
    });
  }

  /**
   * Atualizar dados de um paciente.
   */
  async update(clinicId: string, id: string, dto: UpdatePatientDto) {
    const patient = await this.prisma.patient.findFirst({
      where: { id, clinicId },
    });

    if (!patient) {
      throw new NotFoundException('Paciente não encontrado.');
    }

    const updateData: Prisma.PatientUpdateInput = {};
    if (dto.name !== undefined) updateData.name = dto.name.trim();
    if (dto.email !== undefined) updateData.email = dto.email?.trim() || null;
    if (dto.phone !== undefined) updateData.phone = dto.phone?.trim() || null;
    if (dto.birthDate !== undefined) {
      updateData.birthDate = dto.birthDate ? new Date(dto.birthDate) : null;
    }
    if (dto.cep !== undefined) {
      updateData.cep = dto.cep ? dto.cep.replace(/[^\d]/g, '') : null;
    }
    if (dto.street !== undefined)
      updateData.street = dto.street?.trim() || null;
    if (dto.number !== undefined)
      updateData.number = dto.number?.trim() || null;
    if (dto.complement !== undefined)
      updateData.complement = dto.complement?.trim() || null;
    if (dto.neighborhood !== undefined)
      updateData.neighborhood = dto.neighborhood?.trim() || null;
    if (dto.city !== undefined) updateData.city = dto.city?.trim() || null;
    if (dto.state !== undefined) updateData.state = dto.state?.trim() || null;

    if (dto.cpf !== undefined) {
      if (dto.cpf) {
        const cleanCpf = dto.cpf.replace(/[^\d]/g, '');
        if (!validateCpf(cleanCpf)) {
          throw new BadRequestException('CPF inválido.');
        }

        // RG_02: Unicidade de CPF ativo para outros registros
        const existing = await this.prisma.patient.findFirst({
          where: { clinicId, cpf: cleanCpf, active: true, id: { not: id } },
        });

        if (existing) {
          throw new BadRequestException(
            'Já existe um paciente cadastrado com este CPF.',
          );
        }
        updateData.cpf = cleanCpf;
      } else {
        updateData.cpf = null;
      }
    }

    return this.prisma.patient.update({
      where: { id },
      data: updateData,
    });
  }

  /**
   * Inativação lógica (soft delete).
   */
  async remove(clinicId: string, id: string) {
    const patient = await this.prisma.patient.findFirst({
      where: { id, clinicId },
    });

    if (!patient) {
      throw new NotFoundException('Paciente não encontrado.');
    }

    await this.prisma.patient.update({
      where: { id },
      data: { active: false },
    });

    return { message: 'Paciente desativado com sucesso.' };
  }

  /**
   * Registrar anamnese PDF.
   */
  async uploadAnamnese(
    clinicId: string,
    patientId: string,
    file: UploadedFile,
    userId: string,
  ) {
    // Validar formato PDF e tamanho max 10MB
    if (file.mimetype !== 'application/pdf') {
      throw new BadRequestException(
        'Formato inválido. Apenas arquivos PDF são aceitos.',
      );
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new BadRequestException(
        'Tamanho de arquivo excedido. Limite de 10 MB.',
      );
    }

    // Verificar se o paciente pertence à clínica
    const patient = await this.prisma.patient.findFirst({
      where: { id: patientId, clinicId },
    });

    if (!patient) {
      throw new NotFoundException('Paciente não encontrado nesta clínica.');
    }

    // Salvar o arquivo físico
    const saved = await this.storageProvider.saveFile(file, 'anamnese');

    // Executar a transação para versionamento
    return this.prisma.$transaction(async (tx) => {
      // RG_01 (Histórico e Versão Ativa): Desativar anamnese anterior
      await tx.anamnese.updateMany({
        where: { patientId },
        data: { active: false },
      });

      // Salvar nova como ativa
      return tx.anamnese.create({
        data: {
          patientId,
          fileUrl: saved.url,
          fileName: saved.filename,
          uploadedById: userId,
          active: true,
        },
        include: {
          uploadedBy: {
            select: { name: true },
          },
        },
      });
    });
  }

  /**
   * Anexar documento/exame.
   */
  async uploadDocument(
    clinicId: string,
    patientId: string,
    file: UploadedFile,
    fileType: string,
    description: string | undefined,
    userId: string,
  ) {
    // Validar tipo de arquivo suportado (PDF, JPG, PNG) e tamanho max 10MB
    const allowedMimeTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        'Formato não suportado. Formatos aceitos: PDF, JPG, PNG.',
      );
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new BadRequestException(
        'Tamanho de arquivo excedido. Limite de 10 MB.',
      );
    }

    // Validar tipo do documento
    const allowedDocTypes = [
      'EXAME',
      'RADIOGRAFIA',
      'DOCUMENTO_PESSOAL',
      'OUTRO',
    ];
    if (!allowedDocTypes.includes(fileType)) {
      throw new BadRequestException('Tipo de documento inválido.');
    }

    // Verificar paciente
    const patient = await this.prisma.patient.findFirst({
      where: { id: patientId, clinicId },
    });

    if (!patient) {
      throw new NotFoundException('Paciente não encontrado nesta clínica.');
    }

    const saved = await this.storageProvider.saveFile(file, 'documents');

    return this.prisma.document.create({
      data: {
        patientId,
        fileUrl: saved.url,
        fileName: saved.filename,
        fileType,
        description: description?.trim() || null,
        uploadedById: userId,
      },
      include: {
        uploadedBy: {
          select: { name: true },
        },
      },
    });
  }

  /**
   * Deletar documento e arquivo físico.
   */
  async deleteDocument(
    clinicId: string,
    patientId: string,
    documentId: string,
  ) {
    const document = await this.prisma.document.findFirst({
      where: {
        id: documentId,
        patientId,
        patient: { clinicId },
      },
    });

    if (!document) {
      throw new NotFoundException('Documento não encontrado.');
    }

    // Remover do banco
    await this.prisma.document.delete({
      where: { id: documentId },
    });

    // Remover fisicamente
    try {
      await this.storageProvider.deleteFile(document.fileUrl);
    } catch (err) {
      console.error('Falha ao excluir o arquivo físico do disco:', err);
    }

    return { message: 'Documento excluído com sucesso.' };
  }

  /**
   * Retorna um stream para download seguro.
   */
  async getFileStream(
    clinicId: string,
    patientId: string,
    fileType: 'anamnese' | 'document',
    fileId: string,
  ): Promise<{ filename: string; stream: Readable }> {
    // Validar paciente
    const patient = await this.prisma.patient.findFirst({
      where: { id: patientId, clinicId },
    });

    if (!patient) {
      throw new NotFoundException('Paciente não encontrado nesta clínica.');
    }

    let fileUrl = '';
    let filename = '';

    if (fileType === 'anamnese') {
      const record = await this.prisma.anamnese.findFirst({
        where: { id: fileId, patientId },
      });
      if (!record) throw new NotFoundException('Anamnese não encontrada.');
      fileUrl = record.fileUrl;
      filename = record.fileName;
    } else {
      const record = await this.prisma.document.findFirst({
        where: { id: fileId, patientId },
      });
      if (!record) throw new NotFoundException('Documento não encontrado.');
      fileUrl = record.fileUrl;
      filename = record.fileName;
    }

    const stream = await this.storageProvider.getFileStream(fileUrl);
    return { filename, stream };
  }
}
