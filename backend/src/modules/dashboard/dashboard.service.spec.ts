import { Test, TestingModule } from '@nestjs/testing';
import { DashboardService } from './dashboard.service';
import { PatientsService } from '../patients/patients.service';

describe('DashboardService', () => {
  let service: DashboardService;
  let patientsService: PatientsService;

  // Criamos o Mock focado nas chamadas reais que o DashboardService faz ao PatientsService
  const patientsServiceMock = {
    countActive: jest.fn().mockResolvedValue(148),
    countNewThisWeek: jest.fn().mockResolvedValue(6),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        {
          provide: PatientsService,
          useValue: patientsServiceMock,
        },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
    patientsService = module.get<PatientsService>(PatientsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return combined stats from patient service and future service placeholders', async () => {
    const result = await service.summary();

    // Valida se a estrutura bate perfeitamente com o esperado pela interface do Frontend (DashboardData)
    expect(result).toHaveProperty('stats');
    expect(result).toHaveProperty('appointments');
    expect(result.stats.activePatients).toBe(148);
    expect(result.stats.newPatientsWeek).toBe(6);
    expect(result.stats.appointmentsToday).toBe(0); // TODO: Pendente de implementação de domínio
    expect(result.appointments).toEqual([]); // Array vazio por padrão no NestJS atual
  });
});