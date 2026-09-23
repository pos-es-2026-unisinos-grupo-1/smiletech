import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigService } from '@nestjs/config';
import { NotFoundException } from '@nestjs/common';

describe('AppController', () => {
  let appController: AppController;
  let config: ConfigService;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue('test-secret'),
          },
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
    config = app.get<ConfigService>(ConfigService);
  });

  it.each(['production', 'test', undefined])(
    'bloqueia simulador no ambiente %s',
    (environment) => {
      jest
        .spyOn(config, 'get')
        .mockImplementation((key) =>
          key === 'NODE_ENV' ? environment : 'true',
        );
      expect(() =>
        appController.simulate({
          email: 'demo@example.invalid',
          name: 'Demo',
          role: 'ADMIN',
        }),
      ).toThrow(NotFoundException);
    },
  );

  it('exige habilitação explícita mesmo em desenvolvimento', () => {
    jest
      .spyOn(config, 'get')
      .mockImplementation((key) =>
        key === 'NODE_ENV' ? 'development' : undefined,
      );
    expect(() =>
      appController.simulate({
        email: 'demo@example.invalid',
        name: 'Demo',
        role: 'ADMIN',
      }),
    ).toThrow(NotFoundException);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });
});
