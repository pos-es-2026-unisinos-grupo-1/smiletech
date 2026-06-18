import { Test, TestingModule } from '@nestjs/testing';
import { ClinicsService } from './clinics.service';
import { PrismaService } from '../../prisma/prisma.service';
import { BadRequestException } from '@nestjs/common';

describe('ClinicsService', () => {
  let service: ClinicsService;

  const mockPrismaService: {
    clinic: {
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      update: jest.Mock;
      create: jest.Mock;
      count: jest.Mock;
    };
    user: {
      findUnique: jest.Mock;
      create: jest.Mock;
    };
    $transaction: jest.Mock;
  } = {
    clinic: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
      count: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  mockPrismaService.$transaction.mockImplementation(
    (cb: (tx: typeof mockPrismaService) => unknown) => cb(mockPrismaService),
  );

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClinicsService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<ClinicsService>(ClinicsService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('update', () => {
    it('should update clinic details but NOT change CNPJ', async () => {
      const mockClinic = {
        id: 'clinic-1',
        name: 'Clínica Sorriso',
        cnpj: '12345678000100',
        phone: '51999999999',
        email: 'sorriso@email.com',
        address: 'Rua A',
        active: true,
      };

      mockPrismaService.clinic.findUnique.mockResolvedValue(mockClinic);
      mockPrismaService.clinic.update.mockResolvedValue({
        ...mockClinic,
        name: 'Clínica Novo Sorriso',
      });

      const result = await service.update('clinic-1', {
        name: 'Clínica Novo Sorriso',
        phone: '51888888888',
      });

      expect(result.clinic.name).toBe('Clínica Novo Sorriso');
      expect(mockPrismaService.clinic.update).toHaveBeenCalledWith({
        where: { id: 'clinic-1' },
        data: {
          name: 'Clínica Novo Sorriso',
          phone: '51888888888',
          email: undefined,
          address: undefined,
        },
      });
    });

    it('should throw BadRequestException if clinic is deactivated', async () => {
      const mockClinic = {
        id: 'clinic-1',
        name: 'Clínica Inativa',
        cnpj: '12345678000100',
        active: false,
      };

      mockPrismaService.clinic.findUnique.mockResolvedValue(mockClinic);

      await expect(
        service.update('clinic-1', { name: 'Novo Nome' }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('deactivate', () => {
    it('should deactivate the clinic successfully', async () => {
      const mockClinic = {
        id: 'clinic-1',
        name: 'Clínica Ativa',
        cnpj: '12345678000100',
        active: true,
      };

      mockPrismaService.clinic.findUnique.mockResolvedValue(mockClinic);
      mockPrismaService.clinic.count.mockResolvedValue(2);
      mockPrismaService.clinic.update.mockResolvedValue({
        ...mockClinic,
        active: false,
      });

      const result = await service.deactivate('clinic-1');

      expect(result.clinic.active).toBe(false);
      expect(mockPrismaService.clinic.update).toHaveBeenCalledWith({
        where: { id: 'clinic-1' },
        data: { active: false },
      });
    });

    it('should throw BadRequestException if trying to deactivate the only active clinic', async () => {
      const mockClinic = {
        id: 'clinic-1',
        name: 'Clínica Ativa',
        cnpj: '12345678000100',
        active: true,
      };

      mockPrismaService.clinic.findUnique.mockResolvedValue(mockClinic);
      mockPrismaService.clinic.count.mockResolvedValue(1);

      await expect(service.deactivate('clinic-1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
