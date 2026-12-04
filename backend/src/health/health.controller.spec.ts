import { ServiceUnavailableException } from '@nestjs/common';
import { HealthController } from './health.controller';
import { PrismaService } from '../prisma/prisma.service';
import { DistributedLockService } from '../infrastructure/redis/distributed-lock.service';
import { RabbitMqService } from '../infrastructure/messaging/rabbitmq.service';

describe('Health checks', () => {
  const query = jest.fn();
  const ping = jest.fn();
  const isHealthy = jest.fn();

  const controller = new HealthController(
    { $queryRaw: query } as unknown as PrismaService,
    { ping } as unknown as DistributedLockService,
    { isHealthy } as unknown as RabbitMqService,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    ping.mockResolvedValue(true);
    isHealthy.mockResolvedValue(true);
  });

  it('liveness não consulta o banco nem infraestrutura externa', () => {
    expect(controller.live()).toEqual({
      status: 'ok',
      instanceId: expect.any(String) as string,
    });
    expect(query).not.toHaveBeenCalled();
    expect(ping).not.toHaveBeenCalled();
    expect(isHealthy).not.toHaveBeenCalled();
  });

  it('readiness confirma acesso a postgres, redis e rabbitmq', async () => {
    query.mockResolvedValue([{ '?column?': 1 }]);
    await expect(controller.ready()).resolves.toEqual({
      status: 'ok',
      instanceId: expect.any(String) as string,
      dependencies: {
        postgres: 'up',
        redis: 'up',
        rabbitmq: 'up',
      },
    });
  });

  it('falha sem expor detalhes do banco', async () => {
    query.mockRejectedValue(new Error('internal database details'));

    let capturedError: unknown;
    try {
      await controller.ready();
    } catch (error) {
      capturedError = error;
    }

    expect(capturedError).toBeInstanceOf(ServiceUnavailableException);
    const response = (
      capturedError as ServiceUnavailableException
    ).getResponse();
    expect(JSON.stringify(response)).not.toContain('internal database details');
    expect(response).toEqual({
      status: 'unavailable',
      instanceId: expect.any(String) as string,
      dependencies: {
        postgres: 'down',
        redis: 'up',
        rabbitmq: 'up',
      },
    });
  });

  it('falha quando Redis ou RabbitMQ estão indisponíveis', async () => {
    query.mockResolvedValue([{ '?column?': 1 }]);
    ping.mockResolvedValue(false);
    isHealthy.mockResolvedValue(false);

    let capturedError: unknown;
    try {
      await controller.ready();
    } catch (error) {
      capturedError = error;
    }

    expect(capturedError).toBeInstanceOf(ServiceUnavailableException);
    expect(
      (capturedError as ServiceUnavailableException).getResponse(),
    ).toEqual({
      status: 'unavailable',
      instanceId: expect.any(String) as string,
      dependencies: {
        postgres: 'up',
        redis: 'down',
        rabbitmq: 'down',
      },
    });
  });

  it('limita a espera pelo banco', async () => {
    jest.useFakeTimers();
    try {
      query.mockImplementation(() => new Promise(() => {}));
      const assertion = expect(controller.ready()).rejects.toBeInstanceOf(
        ServiceUnavailableException,
      );
      await jest.advanceTimersByTimeAsync(2000);
      await assertion;
    } finally {
      jest.useRealTimers();
    }
  });
});
