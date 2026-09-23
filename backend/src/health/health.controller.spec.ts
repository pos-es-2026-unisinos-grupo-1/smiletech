import { ServiceUnavailableException } from '@nestjs/common';
import { HealthController } from './health.controller';
import { PrismaService } from '../prisma/prisma.service';

describe('Health checks', () => {
  const query = jest.fn();
  const controller = new HealthController({
    $queryRaw: query,
  } as unknown as PrismaService);
  it('liveness não consulta o banco', () => {
    query.mockClear();
    expect(controller.live()).toEqual({ status: 'ok' });
    expect(query).not.toHaveBeenCalled();
  });
  it('readiness confirma acesso ao banco', async () => {
    query.mockResolvedValue([{ '?column?': 1 }]);
    await expect(controller.ready()).resolves.toEqual({ status: 'ok' });
  });
  it('falha sem expor detalhes do banco', async () => {
    query.mockRejectedValue(new Error('internal database details'));
    await expect(controller.ready()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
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
