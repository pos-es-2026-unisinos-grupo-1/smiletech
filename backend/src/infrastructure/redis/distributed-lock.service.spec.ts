import { ConflictException, ServiceUnavailableException } from '@nestjs/common';
import {
  DistributedLockService,
  RELEASE_LOCK_LUA,
  RedisClientLike,
} from './distributed-lock.service';

describe('DistributedLockService', () => {
  let setMock: jest.Mock;
  let evalMock: jest.Mock;
  let delMock: jest.Mock;
  let pingMock: jest.Mock;
  let redisMock: RedisClientLike;
  let service: DistributedLockService;

  beforeEach(() => {
    setMock = jest.fn();
    evalMock = jest.fn();
    delMock = jest.fn();
    pingMock = jest.fn();

    redisMock = {
      set: setMock,
      eval: evalMock,
      del: delMock,
      ping: pingMock,
      quit: jest.fn().mockResolvedValue('OK'),
      disconnect: jest.fn(),
    };

    service = new DistributedLockService(redisMock);
  });

  it('gera chave granular por clínica, dentista e data (YYYY-MM-DD)', () => {
    const date = new Date(2026, 10, 26, 14, 30); // 2026-11-26 local
    const key = service.buildAppointmentAgendaKey('clinic-1', 'dent-2', date);

    expect(key).toBe('lock:agenda:clinic-1:dent-2:2026-11-26');
  });

  it('adquire o lock atomicamente via SET NX PX', async () => {
    setMock.mockResolvedValueOnce('OK');

    const token = await service.acquire('lock:agenda:c1:d1:2026-11-26', {
      ttlMs: 5000,
    });

    expect(token).toEqual(expect.any(String));
    expect(token.length).toBeGreaterThan(10);
    expect(setMock).toHaveBeenCalledWith(
      'lock:agenda:c1:d1:2026-11-26',
      token,
      'PX',
      5000,
      'NX',
    );
  });

  it('faz retry durante contenção e adquire quando o lock é liberado', async () => {
    setMock
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce('OK');

    const token = await service.acquire('lock:agenda:c1:d1:2026-11-26', {
      ttlMs: 5000,
      retryDelayMs: 5,
      timeoutMs: 200,
    });

    expect(token).toBeTruthy();
    expect(setMock).toHaveBeenCalledTimes(3);
  });

  it('lança ConflictException (HTTP 409) ao estourar o timeout de contenção', async () => {
    setMock.mockResolvedValue(null);

    await expect(
      service.acquire('lock:agenda:c1:d1:2026-11-26', {
        ttlMs: 5000,
        retryDelayMs: 5,
        timeoutMs: 25,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('aplica política fail-closed (HTTP 503) quando o Redis está indisponível', async () => {
    setMock.mockRejectedValueOnce(new Error('ECONNREFUSED'));

    let capturedError: unknown;
    try {
      await service.acquire('lock:agenda:c1:d1:2026-11-26');
    } catch (error) {
      capturedError = error;
    }

    expect(capturedError).toBeInstanceOf(ServiceUnavailableException);
    expect(
      (capturedError as ServiceUnavailableException).getResponse(),
    ).toMatchObject({
      code: 'DISTRIBUTED_LOCK_UNAVAILABLE',
    });
  });

  it('libera o lock atomicamente via script Lua apenas quando o token corresponde ao dono', async () => {
    evalMock.mockResolvedValueOnce(1).mockResolvedValueOnce(0);

    const releasedOwner = await service.release('lock:k', 'token-dono');
    const releasedStranger = await service.release('lock:k', 'token-outro');

    expect(releasedOwner).toBe(true);
    expect(releasedStranger).toBe(false);
    expect(evalMock).toHaveBeenNthCalledWith(
      1,
      RELEASE_LOCK_LUA,
      1,
      'lock:k',
      'token-dono',
    );
    expect(evalMock).toHaveBeenNthCalledWith(
      2,
      RELEASE_LOCK_LUA,
      1,
      'lock:k',
      'token-outro',
    );
  });

  it('garante liberação do lock em withLock mesmo quando a região crítica lança erro', async () => {
    setMock.mockResolvedValueOnce('OK');
    evalMock.mockResolvedValueOnce(1);

    await expect(
      service.withLock('lock:agenda:c1:d1:2026-11-26', () =>
        Promise.reject(new Error('erro de negócio')),
      ),
    ).rejects.toThrow('erro de negócio');

    expect(evalMock).toHaveBeenCalledTimes(1);
  });

  it('ordena e deduplica múltiplas chaves em withLocks para evitar deadlock', async () => {
    const acquiredOrder: string[] = [];
    const releasedOrder: string[] = [];

    setMock.mockImplementation((key: string) => {
      acquiredOrder.push(key);
      return Promise.resolve('OK');
    });
    evalMock.mockImplementation((_script, _num, key) => {
      releasedOrder.push(String(key));
      return Promise.resolve(1);
    });

    await service.withLocks(['lock:b', 'lock:a', 'lock:b'], () =>
      Promise.resolve('ok'),
    );

    expect(acquiredOrder).toEqual(['lock:a', 'lock:b']);
    expect(releasedOrder).toEqual(['lock:b', 'lock:a']);
  });

  it('garante idempotência de eventos via markEventProcessed (SET NX EX)', async () => {
    setMock.mockResolvedValueOnce('OK').mockResolvedValueOnce(null);

    const first = await service.markEventProcessed('evt-123', 86400);
    const second = await service.markEventProcessed('evt-123', 86400);

    expect(first).toBe(true);
    expect(second).toBe(false);
    expect(setMock).toHaveBeenCalledWith(
      'processed:event:evt-123',
      '1',
      'EX',
      86400,
      'NX',
    );
  });

  it('ping retorna true apenas quando Redis responde PONG', async () => {
    pingMock.mockResolvedValueOnce('PONG');
    await expect(service.ping(200)).resolves.toBe(true);

    pingMock.mockRejectedValueOnce(new Error('down'));
    await expect(service.ping(200)).resolves.toBe(false);
  });
});
