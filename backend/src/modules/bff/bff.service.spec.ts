import { Test, TestingModule } from '@nestjs/testing';
import { BffService } from './bff.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AppointmentsService } from '../appointments/appointments.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('BffService', () => {
  let service: BffService;
  let prisma: PrismaService;

  const mockAppointmentsService = {
    listDentists: jest.fn(),
    getAvailableSlots: jest.fn(),
    create: jest.fn(),
  };

  const mockPrismaService = {
    patient: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    appointment: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    appointmentNotification: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    invoice: {
      findMany: jest.fn(),
    },
    document: {
      findMany: jest.fn(),
    },
    anamnese: {
      findMany: jest.fn(),
    },
    user: {
      findFirst: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BffService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: AppointmentsService, useValue: mockAppointmentsService },
      ],
    }).compile();

    service = module.get<BffService>(BffService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
    // As fixtures de agenda e vencimento têm datas fixas; o relógio também deve ter.
    jest.useFakeTimers({ now: new Date('2026-07-15T12:00:00.000Z') });
  });

  afterEach(() => jest.useRealTimers());

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getProfile', () => {
    it('should return patient profile formatted', async () => {
      const mockPatient = {
        id: 'patient-id-123',
        name: 'Maria Oliveira',
        email: 'maria@example.com',
        phone: '11999998888',
        cpf: '12345678901',
        birthDate: new Date(1990, 4, 15),
        street: 'Rua das Flores',
        number: '123',
        complement: 'Apto 41',
        neighborhood: 'Centro',
        city: 'São Paulo',
        state: 'SP',
        cep: '01001-000',
        biometricPublicKey: 'pub-key-abc',
        biometricDeviceName: 'iPhone 15',
      };

      mockPrismaService.patient.findUnique.mockResolvedValue(mockPatient);

      const result = await service.getProfile('patient-id-123');

      expect(result).toEqual({
        name: 'Maria Oliveira',
        cpf: '12345678901',
        birthDate: '15/05/1990',
        phone: '11999998888',
        email: 'maria@example.com',
        address: 'Rua das Flores, 123, Apto 41, Centro, São Paulo, SP, CEP 01001-000',
        biometricEnabled: true,
        biometricDeviceName: 'iPhone 15',
      });
    });

    it('should return "Endereço não cadastrado" if address is empty', async () => {
      const mockPatient = {
        id: 'patient-id-123',
        name: 'Maria Oliveira',
        email: 'maria@example.com',
        phone: null,
        cpf: null,
        birthDate: null,
        street: null,
        number: null,
        complement: null,
        neighborhood: null,
        city: null,
        state: null,
        cep: null,
        biometricPublicKey: null,
        biometricDeviceName: null,
      };

      mockPrismaService.patient.findUnique.mockResolvedValue(mockPatient);

      const result = await service.getProfile('patient-id-123');

      expect(result.address).toBe('Endereço não cadastrado');
      expect(result.cpf).toBe('Não informado');
      expect(result.birthDate).toBe('Não informado');
      expect(result.biometricEnabled).toBe(false);
    });

    it('should throw NotFoundException if patient does not exist', async () => {
      mockPrismaService.patient.findUnique.mockResolvedValue(null);

      await expect(service.getProfile('invalid-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getAgenda', () => {
    it('should return mapped appointments list', async () => {
      const mockAppointments = [
        {
          id: 'app-1',
          clinicId: 'clinic-1',
          procedureType: 'Limpeza',
          scheduledAt: new Date('2026-07-20T10:00:00.000Z'),
          status: 'CONFIRMED',
          dentist: { name: 'Dr. João Silveira' },
        },
        {
          id: 'app-2',
          clinicId: 'clinic-1',
          procedureType: 'Extração',
          scheduledAt: new Date('2026-07-10T14:30:00.000Z'),
          status: 'ATTENDED',
          dentist: { name: 'Dr. João Silveira' },
        },
      ];

      mockPrismaService.appointment.findMany.mockResolvedValue(mockAppointments);

      const result = await service.getAgenda('patient-id-123');

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual(
        expect.objectContaining({
          id: 'app-1',
          title: 'Limpeza',
          dentist: 'Dr. João Silveira',
          status: 'Confirmado',
          group: 'upcoming',
        }),
      );
      expect(result[1]).toEqual(
        expect.objectContaining({
          id: 'app-2',
          title: 'Extração',
          dentist: 'Dr. João Silveira',
          status: 'Atendido',
          group: 'history',
        }),
      );
    });
  });

  describe('getFinanceiro', () => {
    it('should return mapped financial records with fake Pix and Boleto codes', async () => {
      const mockInvoices = [
        {
          id: 'inv-1',
          description: 'Restauração molar',
          amountCents: 15000, // R$ 150,00
          dueDate: new Date('2026-08-01T00:00:00.000Z'),
          status: 'PENDING',
        },
        {
          id: 'inv-2',
          description: 'Avaliação clínica',
          amountCents: 8000, // R$ 80,00
          dueDate: new Date('2026-07-01T00:00:00.000Z'),
          status: 'PAID',
        },
      ];

      mockPrismaService.invoice.findMany.mockResolvedValue(mockInvoices);

      const result = await service.getFinanceiro('patient-id-123');

      expect(result).toHaveLength(2);
      expect(result[0].amount).toBe(150);
      expect(result[0].status).toBe('Em aberto');
      expect(result[0].pixCode).toBeDefined();
      expect(result[0].boletoLine).toBeDefined();

      expect(result[1].amount).toBe(80);
      expect(result[1].status).toBe('Pago');
      expect(result[1].pixCode).toBeUndefined();
      expect(result[1].boletoLine).toBeUndefined();
    });
  });

  describe('checkin', () => {
    const mockClinic = {
      id: 'clinic-123',
      name: 'Sorriso Perfeito Centro',
      latitude: -23.55052,
      longitude: -46.633308, // Posição em SP
    };

    const mockAppointment = {
      id: 'app-today-123',
      patientId: 'patient-id-123',
      scheduledAt: new Date(),
      status: 'CONFIRMED',
      clinic: mockClinic,
    };

    beforeEach(() => {
      mockPrismaService.appointment.findFirst.mockResolvedValue(mockAppointment);
      mockPrismaService.appointment.update.mockResolvedValue({});
    });

    it('should successfully check-in via proximity if within 100 meters', async () => {
      // Paciente a aprox. 20 metros da clínica (-23.5504, -46.6332)
      const result = await service.checkin('patient-id-123', {
        type: 'proximity',
        latitude: -23.5504,
        longitude: -46.6332,
      });

      expect(result.message).toBe('Check-in realizado com sucesso!');
      expect(mockPrismaService.appointment.update).toHaveBeenCalledWith({
        where: { id: 'app-today-123' },
        data: expect.objectContaining({
          status: 'WAITING',
          checkedInAt: expect.any(Date),
        }),
      });
    });

    it('should throw BadRequestException if patient is farther than 100 meters', async () => {
      // Paciente a aprox. 300 metros da clínica (-23.553, -46.635)
      await expect(
        service.checkin('patient-id-123', {
          type: 'proximity',
          latitude: -23.553,
          longitude: -46.635,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if clinic lacks coordinates', async () => {
      const clinicWithoutCoords = { ...mockClinic, latitude: null, longitude: null };
      mockPrismaService.appointment.findFirst.mockResolvedValue({
        ...mockAppointment,
        clinic: clinicWithoutCoords,
      });

      await expect(
        service.checkin('patient-id-123', {
          type: 'proximity',
          latitude: -23.5504,
          longitude: -46.6332,
        }),
      ).rejects.toThrow(
        expect.objectContaining({
          message: expect.stringContaining('não possui coordenadas cadastradas'),
        }),
      );
    });

    it('should successfully check-in via QR Code if clinicId matches', async () => {
      const result = await service.checkin('patient-id-123', {
        type: 'qr',
        clinicId: 'clinic-123',
      });

      expect(result.message).toBe('Check-in realizado com sucesso!');
    });

    it('should throw BadRequestException if QR Code clinicId does not match', async () => {
      await expect(
        service.checkin('patient-id-123', {
          type: 'qr',
          clinicId: 'different-clinic-id',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if no appointment exists for today', async () => {
      mockPrismaService.appointment.findFirst.mockResolvedValue(null);

      await expect(
        service.checkin('patient-id-123', {
          type: 'qr',
          clinicId: 'clinic-123',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
