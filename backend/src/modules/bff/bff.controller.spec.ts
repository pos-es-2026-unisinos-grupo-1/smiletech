import { Test, TestingModule } from '@nestjs/testing';
import { BffController } from './bff.controller';
import { BffService } from './bff.service';

describe('BffController', () => {
  let controller: BffController;
  let service: BffService;

  const mockBffService = {
    getProfile: jest.fn(),
    getAgenda: jest.fn(),
    getPendingNotifications: jest.fn(),
    consumeNotification: jest.fn(),
    getDentists: jest.fn(),
    getAvailableSlots: jest.fn(),
    createAppointment: jest.fn(),
    getAppointmentDetail: jest.fn(),
    getFinanceiro: jest.fn(),
    getDocumentos: jest.fn(),
    checkin: jest.fn(),
    registerBiometrics: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BffController],
      providers: [{ provide: BffService, useValue: mockBffService }],
    }).compile();

    controller = module.get<BffController>(BffController);
    service = module.get<BffService>(BffService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getProfile', () => {
    it('should call service.getProfile with user id', async () => {
      mockBffService.getProfile.mockResolvedValue({ name: 'Maria' });

      const result = await controller.getProfile('patient-123');

      expect(result).toEqual({ name: 'Maria' });
      expect(mockBffService.getProfile).toHaveBeenCalledWith('patient-123');
    });
  });

  describe('getAgenda', () => {
    it('should call service.getAgenda with user id', async () => {
      mockBffService.getAgenda.mockResolvedValue([]);

      const result = await controller.getAgenda('patient-123');

      expect(result).toEqual([]);
      expect(mockBffService.getAgenda).toHaveBeenCalledWith('patient-123');
    });
  });

  describe('getFinanceiro', () => {
    it('should call service.getFinanceiro with user id', async () => {
      mockBffService.getFinanceiro.mockResolvedValue([]);

      const result = await controller.getFinanceiro('patient-123');

      expect(result).toEqual([]);
      expect(mockBffService.getFinanceiro).toHaveBeenCalledWith('patient-123');
    });
  });

  describe('getDocumentos', () => {
    it('should call service.getDocumentos with user id', async () => {
      mockBffService.getDocumentos.mockResolvedValue({ documents: [], anamneses: [] });

      const result = await controller.getDocumentos('patient-123');

      expect(result).toEqual({ documents: [], anamneses: [] });
      expect(mockBffService.getDocumentos).toHaveBeenCalledWith('patient-123');
    });
  });

  describe('checkin', () => {
    it('should call service.checkin with user id and body data', async () => {
      const checkinBody = {
        type: 'proximity' as const,
        latitude: -23.55,
        longitude: -46.63,
      };
      mockBffService.checkin.mockResolvedValue({ message: 'Success' });

      const result = await controller.checkin('patient-123', checkinBody);

      expect(result).toEqual({ message: 'Success' });
      expect(mockBffService.checkin).toHaveBeenCalledWith('patient-123', checkinBody);
    });
  });
});
