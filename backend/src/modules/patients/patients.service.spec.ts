/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-return */
import { Test, TestingModule } from '@nestjs/testing';
import { PatientsService } from './patients.service';
import { PrismaService } from '../../prisma/prisma.service';
import { StorageProvider } from './providers/storage.provider';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Readable } from 'stream';

describe('PatientsService', () => {
  let service: PatientsService;

  const mockPrismaService: any = {
    patient: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    anamnese: {
      updateMany: jest.fn(),
      create: jest.fn(),
      findFirst: jest.fn(),
    },
    document: {
      create: jest.fn(),
      delete: jest.fn(),
      findFirst: jest.fn(),
    },
    $transaction: jest.fn((callback: any) => callback(mockPrismaService)),
  };

  const mockStorageProvider = {
    saveFile: jest.fn(),
    getFileStream: jest.fn(),
    deleteFile: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PatientsService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: StorageProvider, useValue: mockStorageProvider },
      ],
    }).compile();

    service = module.get<PatientsService>(PatientsService);

    jest.clearAllMocks();

    // Reset resolved values to prevent leaks between tests
    mockPrismaService.patient.findFirst.mockReset().mockResolvedValue(null);
    mockPrismaService.patient.findMany.mockReset().mockResolvedValue([]);
    mockPrismaService.patient.create.mockReset();
    mockPrismaService.patient.update.mockReset();

    mockPrismaService.anamnese.updateMany
      .mockReset()
      .mockResolvedValue({ count: 1 });
    mockPrismaService.anamnese.create.mockReset();
    mockPrismaService.anamnese.findFirst.mockReset().mockResolvedValue(null);

    mockPrismaService.document.create.mockReset();
    mockPrismaService.document.delete
      .mockReset()
      .mockResolvedValue({ id: 'deleted-doc' });
    mockPrismaService.document.findFirst.mockReset().mockResolvedValue(null);

    mockStorageProvider.saveFile.mockReset();
    mockStorageProvider.getFileStream.mockReset();
    mockStorageProvider.deleteFile.mockReset();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return all active patients of the clinic', async () => {
      // Arrange
      const clinicId = 'clinic-1';
      const mockPatients = [
        { id: 'pat-1', name: 'John Doe', clinicId, active: true },
      ];
      mockPrismaService.patient.findMany.mockResolvedValue(mockPatients);

      // Act
      const result = await service.findAll(clinicId);

      // Assert
      expect(result).toEqual(mockPatients);
      expect(mockPrismaService.patient.findMany).toHaveBeenCalledWith({
        where: { clinicId, active: true },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should support searching by name, email, phone or cpf', async () => {
      // Arrange
      const clinicId = 'clinic-1';
      const search = 'John';
      mockPrismaService.patient.findMany.mockResolvedValue([]);

      // Act
      await service.findAll(clinicId, search);

      // Assert
      expect(mockPrismaService.patient.findMany).toHaveBeenCalledWith({
        where: {
          clinicId,
          active: true,
          OR: [
            { name: { contains: 'John', mode: 'insensitive' } },
            { email: { contains: 'John', mode: 'insensitive' } },
            { phone: { contains: 'John', mode: 'insensitive' } },
            { cpf: { contains: 'John', mode: 'insensitive' } },
          ],
        },
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('findOne', () => {
    it('should return the patient detail if found', async () => {
      // Arrange
      const clinicId = 'clinic-1';
      const patientId = 'pat-1';
      const mockPatient = {
        id: patientId,
        clinicId,
        name: 'John Doe',
        anamneses: [],
        documents: [],
      };
      mockPrismaService.patient.findFirst.mockResolvedValue(mockPatient);

      // Act
      const result = await service.findOne(clinicId, patientId);

      // Assert
      expect(result).toEqual(mockPatient);
      expect(mockPrismaService.patient.findFirst).toHaveBeenCalledWith({
        where: { id: patientId, clinicId },
        include: {
          anamneses: {
            orderBy: { createdAt: 'desc' },
            include: { uploadedBy: { select: { name: true } } },
          },
          documents: {
            orderBy: { createdAt: 'desc' },
            include: { uploadedBy: { select: { name: true } } },
          },
        },
      });
    });

    it('should throw NotFoundException if patient does not exist or belongs to another clinic', async () => {
      // Arrange
      mockPrismaService.patient.findFirst.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findOne('clinic-1', 'invalid-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('should create patient successfully with correct and formatted fields', async () => {
      // Arrange
      const clinicId = 'clinic-1';
      const dto = {
        name: '  Jane Doe  ',
        email: 'jane@example.com',
        phone: '51999999999',
        cpf: '123.456.789-09', // mathematically valid CPF
        birthDate: '1990-01-01',
        cep: '90010-000',
        street: 'Av. Paulista',
        number: '1000',
        complement: 'Apt 101',
        neighborhood: 'Bela Vista',
        city: 'São Paulo',
        state: 'SP',
      };

      mockPrismaService.patient.findFirst.mockResolvedValue(null); // No CPF conflicts
      mockPrismaService.patient.create.mockImplementation(({ data }: any) =>
        Promise.resolve({ id: 'pat-new', ...data }),
      );

      // Act
      const result = await service.create(clinicId, dto);

      // Assert
      expect(result.name).toBe('Jane Doe');
      expect(result.cpf).toBe('12345678909');
      expect(result.cep).toBe('90010000');
      expect(result.street).toBe('Av. Paulista');
      expect(mockPrismaService.patient.create).toHaveBeenCalled();
    });

    it('should throw BadRequestException if CPF is invalid', async () => {
      // Arrange
      const dto = {
        name: 'Jane Doe',
        cpf: '123.456.789-00', // Invalid check digits
      };

      // Act & Assert
      await expect(service.create('clinic-1', dto as any)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException if active patient with same CPF already exists', async () => {
      // Arrange
      const dto = {
        name: 'Jane Doe',
        cpf: '123.456.789-09', // Valid CPF
      };
      mockPrismaService.patient.findFirst.mockResolvedValue({
        id: 'existing-id',
        active: true,
      });

      // Act & Assert
      await expect(service.create('clinic-1', dto as any)).rejects.toThrow(
        new BadRequestException(
          'Já existe um paciente cadastrado com este CPF.',
        ),
      );
    });
  });

  describe('update', () => {
    it('should update patient successfully', async () => {
      // Arrange
      const clinicId = 'clinic-1';
      const patientId = 'pat-1';
      const dto = {
        name: 'Jane Smith',
        cep: '90000-000',
      };
      mockPrismaService.patient.findFirst.mockResolvedValue({
        id: patientId,
        clinicId,
      });
      mockPrismaService.patient.update.mockResolvedValue({
        id: patientId,
        name: 'Jane Smith',
        cep: '90000000',
      });

      // Act
      const result = await service.update(clinicId, patientId, dto);

      // Assert
      expect(result.name).toBe('Jane Smith');
      expect(result.cep).toBe('90000000');
      expect(mockPrismaService.patient.update).toHaveBeenCalled();
    });

    it('should throw NotFoundException if patient to update does not exist', async () => {
      // Arrange
      mockPrismaService.patient.findFirst.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.update('clinic-1', 'pat-1', { name: 'Jane' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should validate and update CPF if provided', async () => {
      // Arrange
      const clinicId = 'clinic-1';
      const patientId = 'pat-1';
      const dto = {
        cpf: '123.456.789-09', // Valid CPF
      };
      mockPrismaService.patient.findFirst
        .mockResolvedValueOnce({ id: patientId, clinicId }) // for patient validation
        .mockResolvedValueOnce(null); // for CPF conflict check
      mockPrismaService.patient.update.mockResolvedValue({ id: patientId });

      // Act
      await service.update(clinicId, patientId, dto);

      // Assert
      expect(mockPrismaService.patient.update).toHaveBeenCalledWith({
        where: { id: patientId },
        data: expect.objectContaining({ cpf: '12345678909' }),
      });
    });
  });

  describe('remove', () => {
    it('should logically delete (inactivate) patient', async () => {
      // Arrange
      const clinicId = 'clinic-1';
      const patientId = 'pat-1';
      mockPrismaService.patient.findFirst.mockResolvedValue({
        id: patientId,
        clinicId,
      });

      // Act
      const result = await service.remove(clinicId, patientId);

      // Assert
      expect(result.message).toContain('sucesso');
      expect(mockPrismaService.patient.update).toHaveBeenCalledWith({
        where: { id: patientId },
        data: { active: false },
      });
    });
  });

  describe('uploadAnamnese', () => {
    it('should upload anamnese PDF successfully', async () => {
      // Arrange
      const clinicId = 'clinic-1';
      const patientId = 'pat-1';
      const userId = 'user-1';
      const file = {
        fieldname: 'file',
        originalname: 'anamnese.pdf',
        encoding: '7bit',
        mimetype: 'application/pdf',
        buffer: Buffer.from('PDF_CONTENT'),
        size: 1000,
      };

      mockPrismaService.patient.findFirst.mockResolvedValue({
        id: patientId,
        clinicId,
      });
      mockStorageProvider.saveFile.mockResolvedValue({
        url: 'http://storage/anamnese.pdf',
        filename: 'anamnese.pdf',
      });
      mockPrismaService.anamnese.create.mockResolvedValue({
        id: 'anamnese-1',
        patientId,
        active: true,
      });

      // Act
      const result = await service.uploadAnamnese(
        clinicId,
        patientId,
        file,
        userId,
      );

      // Assert
      expect(result).toBeDefined();
      expect(mockStorageProvider.saveFile).toHaveBeenCalledWith(
        file,
        'anamnese',
      );
      expect(mockPrismaService.anamnese.updateMany).toHaveBeenCalledWith({
        where: { patientId },
        data: { active: false },
      });
    });

    it('should throw BadRequestException if mimetype is not application/pdf', async () => {
      // Arrange
      const file = {
        mimetype: 'image/png',
        size: 1000,
      } as any;

      // Act & Assert
      await expect(
        service.uploadAnamnese('clinic-1', 'pat-1', file, 'user-1'),
      ).rejects.toThrow(
        new BadRequestException(
          'Formato inválido. Apenas arquivos PDF são aceitos.',
        ),
      );
    });

    it('should throw BadRequestException if file exceeds 10MB', async () => {
      // Arrange
      const file = {
        mimetype: 'application/pdf',
        size: 11 * 1024 * 1024, // 11MB
      } as any;

      // Act & Assert
      await expect(
        service.uploadAnamnese('clinic-1', 'pat-1', file, 'user-1'),
      ).rejects.toThrow(
        new BadRequestException(
          'Tamanho de arquivo excedido. Limite de 10 MB.',
        ),
      );
    });
  });

  describe('uploadDocument', () => {
    it('should upload clinical document successfully', async () => {
      // Arrange
      const clinicId = 'clinic-1';
      const patientId = 'pat-1';
      const userId = 'user-1';
      const file = {
        mimetype: 'image/png',
        size: 2000,
      } as any;

      mockPrismaService.patient.findFirst.mockResolvedValue({
        id: patientId,
        clinicId,
      });
      mockStorageProvider.saveFile.mockResolvedValue({
        url: 'http://storage/doc.png',
        filename: 'doc.png',
      });
      mockPrismaService.document.create.mockResolvedValue({
        id: 'doc-1',
        patientId,
      });

      // Act
      const result = await service.uploadDocument(
        clinicId,
        patientId,
        file,
        'EXAME',
        'X-Ray Description',
        userId,
      );

      // Assert
      expect(result).toBeDefined();
      expect(mockStorageProvider.saveFile).toHaveBeenCalledWith(
        file,
        'documents',
      );
      expect(mockPrismaService.document.create).toHaveBeenCalled();
    });

    it('should throw BadRequestException if document type is unsupported', async () => {
      // Arrange
      const file = { mimetype: 'application/pdf', size: 1000 } as any;

      // Act & Assert
      await expect(
        service.uploadDocument(
          'clinic-1',
          'pat-1',
          file,
          'INVALID_TYPE',
          'desc',
          'user-1',
        ),
      ).rejects.toThrow(new BadRequestException('Tipo de documento inválido.'));
    });
  });

  describe('deleteDocument', () => {
    it('should delete document record from DB and delete physical file', async () => {
      // Arrange
      const clinicId = 'clinic-1';
      const patientId = 'pat-1';
      const docId = 'doc-1';
      mockPrismaService.document.findFirst.mockResolvedValue({
        id: docId,
        fileUrl: 'http://storage/file.png',
      });

      // Act
      const result = await service.deleteDocument(clinicId, patientId, docId);

      // Assert
      expect(result.message).toContain('sucesso');
      expect(mockPrismaService.document.delete).toHaveBeenCalledWith({
        where: { id: docId },
      });
      expect(mockStorageProvider.deleteFile).toHaveBeenCalledWith(
        'http://storage/file.png',
      );
    });
  });

  describe('getFileStream', () => {
    it('should return filename and file stream for valid requests', async () => {
      // Arrange
      const clinicId = 'clinic-1';
      const patientId = 'pat-1';
      const fileId = 'file-1';
      const dummyStream = new Readable();

      mockPrismaService.patient.findFirst.mockResolvedValue({
        id: patientId,
        clinicId,
      });
      mockPrismaService.anamnese.findFirst.mockResolvedValue({
        id: fileId,
        fileUrl: 'path/to/anamnese.pdf',
        fileName: 'anamnese.pdf',
      });
      mockStorageProvider.getFileStream.mockResolvedValue(dummyStream);

      // Act
      const result = await service.getFileStream(
        clinicId,
        patientId,
        'anamnese',
        fileId,
      );

      // Assert
      expect(result.filename).toBe('anamnese.pdf');
      expect(result.stream).toBe(dummyStream);
    });
  });
});
