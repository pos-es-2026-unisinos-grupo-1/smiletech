/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unused-vars */
import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException, BadRequestException } from '@nestjs/common';
import { hashPassword } from '../../common/utils/crypto';
import { MailService } from '../mail/mail.service';


describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaService;

  const mockMailService = {
    sendOtpEmail: jest.fn().mockResolvedValue(true),
  };

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    clinic: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
    },
    loginAttempt: {
      create: jest.fn(),
      count: jest.fn(),
    },
    passwordRecoveryToken: {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    patient: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
    },
    patientOtp: {
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn((promises) => Promise.all(promises)),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      if (key === 'JWT_SECRET') return 'test-jwt-secret';
      return null;
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: MailService, useValue: mockMailService },
      ],
    }).compile();


    service = module.get<AuthService>(AuthService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();

    // Default mock behavior
    mockPrismaService.clinic.findMany.mockResolvedValue([
      { id: 'clinic-id-123', active: true },
    ]);
    mockPrismaService.user.findMany.mockResolvedValue([]);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('login', () => {
    it('should successfully login and return a token', async () => {
      const password = 'Senha123';
      const userHash = hashPassword(password);
      const mockUser = {
        id: 'user-id-123',
        email: 'dentista@smiletech.com',
        passwordHash: userHash,
        name: 'Dr. Test',
        role: 'DENTIST',
        active: true,
        blockedUntil: null,
        clinics: [{ id: 'clinic-id-123', active: true }],
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.loginAttempt.create.mockResolvedValue({});

      const result = await service.login({
        email: 'dentista@smiletech.com',
        password: password,
      });

      expect(result).toHaveProperty('token');
      expect(result.user.email).toBe(mockUser.email);
      expect(mockPrismaService.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'dentista@smiletech.com' },
        include: { clinics: true },
      });
      expect(mockPrismaService.loginAttempt.create).toHaveBeenCalledWith({
        data: { email: 'dentista@smiletech.com', success: true },
      });
    });

    it('should throw UnauthorizedException if password does not match and log attempt', async () => {
      const mockUser = {
        id: 'user-id-123',
        email: 'dentista@smiletech.com',
        passwordHash: hashPassword('Senha123'),
        active: true,
        blockedUntil: null,
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.loginAttempt.count.mockResolvedValue(1);

      await expect(
        service.login({
          email: 'dentista@smiletech.com',
          password: 'WrongPassword',
        }),
      ).rejects.toThrow(UnauthorizedException);

      expect(mockPrismaService.loginAttempt.create).toHaveBeenCalledWith({
        data: { email: 'dentista@smiletech.com', success: false },
      });
    });

    it('should lock user account after 5 failed attempts', async () => {
      const mockUser = {
        id: 'user-id-123',
        email: 'dentista@smiletech.com',
        passwordHash: hashPassword('Senha123'),
        active: true,
        blockedUntil: null,
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      // Simula que já houveram 5 falhas no banco nos últimos 30 minutos
      mockPrismaService.loginAttempt.count.mockResolvedValue(5);

      await expect(
        service.login({
          email: 'dentista@smiletech.com',
          password: 'WrongPassword',
        }),
      ).rejects.toThrow(UnauthorizedException);

      expect(mockPrismaService.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'user-id-123' },
          data: expect.objectContaining({
            blockedUntil: expect.any(Date),
          }),
        }),
      );
    });

    it('should throw UnauthorizedException if user is blocked', async () => {
      const blockedTime = new Date(Date.now() + 10 * 60 * 1000); // bloqueado por mais 10 min
      const mockUser = {
        id: 'user-id-123',
        email: 'dentista@smiletech.com',
        passwordHash: hashPassword('Senha123'),
        active: true,
        blockedUntil: blockedTime,
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      await expect(
        service.login({
          email: 'dentista@smiletech.com',
          password: 'Senha123',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if user is inactive', async () => {
      const mockUser = {
        id: 'user-id-123',
        email: 'dentista@smiletech.com',
        passwordHash: hashPassword('Senha123'),
        active: false,
        blockedUntil: null,
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      await expect(
        service.login({
          email: 'dentista@smiletech.com',
          password: 'Senha123',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if clinic is inactive and user is not ADMIN', async () => {
      const mockUser = {
        id: 'user-id-123',
        email: 'dentista@smiletech.com',
        passwordHash: hashPassword('Senha123'),
        role: 'DENTIST',
        active: true,
        blockedUntil: null,
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.clinic.findMany.mockResolvedValue([
        { id: 'clinic-id-123', active: false },
      ]);

      await expect(
        service.login({
          email: 'dentista@smiletech.com',
          password: 'Senha123',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should login successfully if clinic is inactive and user is ADMIN', async () => {
      const password = 'Senha123';
      const mockUser = {
        id: 'admin-id-123',
        email: 'admin@smiletech.com',
        passwordHash: hashPassword(password),
        name: 'Dr. Admin',
        role: 'ADMIN',
        active: true,
        blockedUntil: null,
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.clinic.findMany.mockResolvedValue([
        { id: 'clinic-id-123', active: false },
      ]);

      const result = await service.login({
        email: 'admin@smiletech.com',
        password: password,
      });

      expect(result).toHaveProperty('token');
      expect(result.user.email).toBe(mockUser.email);
    });
  });

  describe('recoverPassword', () => {
    it('should return token if email exists', async () => {
      const mockUser = {
        id: 'user-id-123',
        email: 'dentista@smiletech.com',
      };
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.passwordRecoveryToken.create.mockResolvedValue({});

      const result = await service.recoverPassword('dentista@smiletech.com');

      expect(result).toHaveProperty('dev_recovery_token');
      expect(mockPrismaService.passwordRecoveryToken.create).toHaveBeenCalled();
    });

    it('should return generic success message if email does not exist', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      const result = await service.recoverPassword('naoexiste@smiletech.com');

      expect(result).not.toHaveProperty('dev_recovery_token');
      expect(result.message).toContain('Se o e-mail estiver cadastrado');
    });
  });

  describe('resetPassword', () => {
    it('should successfully update password if token is valid', async () => {
      const mockToken = {
        id: 'token-id',
        email: 'dentista@smiletech.com',
        token: 'valid-token',
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        used: false,
      };
      const mockUser = {
        id: 'user-id-123',
        email: 'dentista@smiletech.com',
      };

      mockPrismaService.passwordRecoveryToken.findFirst.mockResolvedValue(
        mockToken,
      );
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.resetPassword({
        token: 'valid-token',
        password: 'NewPassword123',
      });

      expect(result.message).toContain('sucesso');
      expect(mockPrismaService.$transaction).toHaveBeenCalled();
    });

    it('should throw BadRequestException if token is invalid or expired', async () => {
      mockPrismaService.passwordRecoveryToken.findFirst.mockResolvedValue(null);

      await expect(
        service.resetPassword({
          token: 'invalid-token',
          password: 'NewPassword123',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if password does not meet requirements', async () => {
      await expect(
        service.resetPassword({
          token: 'valid-token',
          password: '123',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('switchClinic', () => {
    it('should successfully switch clinic and return a new token', async () => {
      const mockUser = {
        id: 'user-id-123',
        email: 'dentista@smiletech.com',
        name: 'Dr. Test',
        role: 'DENTIST',
        active: true,
      };

      const mockClinic = {
        id: 'clinic-id-456',
        name: 'Clínica Secundária',
        active: true,
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.clinic.count.mockResolvedValue(1);
      mockPrismaService.clinic.findUnique.mockResolvedValue(mockClinic);

      const result = await service.switchClinic('user-id-123', 'clinic-id-456');

      expect(result).toHaveProperty('token');
      expect(result.user.clinicId).toBe('clinic-id-456');
    });

    it('should throw UnauthorizedException if user has no access to clinic', async () => {
      const mockUser = {
        id: 'user-id-123',
        email: 'dentista@smiletech.com',
        name: 'Dr. Test',
        role: 'DENTIST',
        active: true,
      };

      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      mockPrismaService.clinic.count.mockResolvedValue(0);

      await expect(
        service.switchClinic('user-id-123', 'clinic-id-456'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
