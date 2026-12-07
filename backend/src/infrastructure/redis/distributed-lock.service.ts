import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

/**
 * Token de injeção de dependência para o cliente Redis (`ioredis`).
 * Permite substituir facilmente o cliente real por mocks/fakes em testes unitários.
 */
export const REDIS_CLIENT = 'REDIS_CLIENT';

/**
 * Contrato mínimo do cliente Redis exigido pelo serviço de lock e idempotência.
 */
export interface RedisClientLike {
  set(
    key: string,
    value: string,
    expiryMode: 'PX' | 'EX',
    duration: number,
    setMode: 'NX',
  ): Promise<'OK' | null>;
  eval(
    script: string,
    numKeys: number,
    ...args: (string | number)[]
  ): Promise<unknown>;
  del(...keys: string[]): Promise<number>;
  ping(): Promise<string>;
  quit(): Promise<'OK'>;
  disconnect(): void;
}

export interface LockAcquireOptions {
  ttlMs?: number;
  retryDelayMs?: number;
  timeoutMs?: number;
}

/**
 * Script Lua executado atomicamente no servidor Redis para liberação segura do lock.
 *
 * Conceito de ESD: evita que uma instância que sofreu pausa de GC ou timeout libere
 * por engano o lock já expirado e readquirido por outra réplica. A verificação de
 * posse (`GET`) e a remoção (`DEL`) ocorrem em uma única operação atômica no Redis.
 */
export const RELEASE_LOCK_LUA = `
if redis.call("get", KEYS[1]) == ARGV[1] then
  return redis.call("del", KEYS[1])
else
  return 0
end
`.trim();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Serviço de Exclusão Mútua Distribuída (Distributed Lock) baseado em Redis.
 *
 * Conceitos de Engenharia de Software Distribuído (ESD) aplicados:
 * - Exclusão Mútua Distribuída: garante que múltiplas réplicas stateless do backend
 *   (ex.: `backend-1` e `backend-2` atrás do Nginx) não executem simultaneamente a
 *   região crítica de reserva para o mesmo dentista no mesmo dia.
 * - Aquisição atômica (`SET key token NX PX ttl`): previne condições de corrida na
 *   verificação de posse e evita deadlock eterno caso uma réplica caia (via TTL).
 * - Política Fail-Closed: se o coordenador (Redis) estiver indisponível, aborta a
 *   operação com HTTP 503 em vez de permitir inconsistência (double booking).
 * - Idempotência de eventos: provê chave única `processed:event:{eventId}` para que
 *   o worker consumidor ignore reentregas duplicadas do broker AMQP.
 */
@Injectable()
export class DistributedLockService implements OnModuleDestroy {
  private readonly logger = new Logger(DistributedLockService.name);
  private readonly defaultTtlMs: number;
  private readonly defaultRetryDelayMs: number;
  private readonly defaultTimeoutMs: number;
  private readonly instanceId: string;

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: RedisClientLike,
    @Optional() private readonly configService?: ConfigService,
  ) {
    this.defaultTtlMs =
      Number(this.configService?.get<string>('LOCK_TTL_MS')) || 10000;
    this.defaultRetryDelayMs =
      Number(this.configService?.get<string>('LOCK_RETRY_DELAY_MS')) || 50;
    this.defaultTimeoutMs =
      Number(this.configService?.get<string>('LOCK_ACQUIRE_TIMEOUT_MS')) ||
      2500;
    this.instanceId =
      this.configService?.get<string>('INSTANCE_ID') ||
      process.env.INSTANCE_ID ||
      'backend-local';
  }

  /**
   * Constrói a chave de lock por clínica, dentista e dia (`YYYY-MM-DD`).
   * Essa granularidade protege sobreposições de horário e duração no mesmo dentista/dia,
   * preservando paralelismo total entre dentistas, dias e clínicas (tenants) distintos.
   */
  buildAppointmentAgendaKey(
    clinicId: string,
    dentistId: string,
    scheduledAt: Date,
  ): string {
    const year = scheduledAt.getFullYear();
    const month = String(scheduledAt.getMonth() + 1).padStart(2, '0');
    const day = String(scheduledAt.getDate()).padStart(2, '0');
    return `lock:agenda:${clinicId}:${dentistId}:${year}-${month}-${day}`;
  }

  /**
   * Tenta adquirir o lock distribuído com retry/backoff limitado até `timeoutMs`.
   * Retorna o token aleatório de posse necessário para a liberação atômica.
   */
  async acquire(key: string, options?: LockAcquireOptions): Promise<string> {
    const ttlMs = options?.ttlMs ?? this.defaultTtlMs;
    const retryDelayMs = options?.retryDelayMs ?? this.defaultRetryDelayMs;
    const timeoutMs = options?.timeoutMs ?? this.defaultTimeoutMs;
    const token = crypto.randomUUID();
    const deadline = Date.now() + timeoutMs;

    let attempts = 0;
    let loggedContention = false;

    while (true) {
      attempts += 1;

      let acquired: 'OK' | null;
      try {
        // Comando atômico SET NX PX: cria a chave apenas se não existir e define TTL
        acquired = await this.redis.set(key, token, 'PX', ttlMs, 'NX');
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        this.logger.error(
          `[LOCK_UNAVAILABLE] instanceId=${this.instanceId} key=${key} error="${detail}"`,
        );
        // Fail-closed: nunca prosseguir para a região crítica sem garantia do coordenador
        throw new ServiceUnavailableException({
          message:
            'Serviço de exclusão mútua distribuída (Redis) indisponível. Operação abortada para preservar consistência.',
          code: 'DISTRIBUTED_LOCK_UNAVAILABLE',
        });
      }

      if (acquired === 'OK') {
        this.logger.log(
          `[LOCK_ACQUIRED] instanceId=${this.instanceId} key=${key} token=${token} ttlMs=${ttlMs} attempts=${attempts}`,
        );
        return token;
      }

      if (!loggedContention) {
        loggedContention = true;
        this.logger.warn(
          `[LOCK_CONTENTION] instanceId=${this.instanceId} key=${key} attempt=${attempts}`,
        );
      }

      const remainingMs = deadline - Date.now();
      if (remainingMs <= 0) {
        this.logger.warn(
          `[LOCK_CONTENTION] instanceId=${this.instanceId} key=${key} status=TIMEOUT timeoutMs=${timeoutMs} attempts=${attempts}`,
        );
        throw new ConflictException({
          message:
            'Concorrência na agenda: outra operação está reservando este horário. Tente novamente.',
          code: 'APPOINTMENT_LOCK_TIMEOUT',
        });
      }

      await sleep(Math.min(retryDelayMs, remainingMs));
    }
  }

  /**
   * Libera o lock apenas se o valor armazenado no Redis ainda corresponder ao token
   * desta instância, garantindo propriedade via script Lua atômico.
   */
  async release(key: string, token: string): Promise<boolean> {
    try {
      const result = await this.redis.eval(RELEASE_LOCK_LUA, 1, key, token);
      const released = Number(result) === 1;
      this.logger.log(
        `[LOCK_RELEASED] instanceId=${this.instanceId} key=${key} token=${token} released=${released}`,
      );
      return released;
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `[LOCK_RELEASE_ERROR] instanceId=${this.instanceId} key=${key} token=${token} error="${detail}"`,
      );
      return false;
    }
  }

  /**
   * Executa uma região crítica protegida por um único lock distribuído,
   * garantindo a liberação no bloco `finally` mesmo quando há exceção de negócio.
   */
  async withLock<T>(
    key: string,
    fn: () => Promise<T>,
    options?: LockAcquireOptions,
  ): Promise<T> {
    const token = await this.acquire(key, options);
    try {
      return await fn();
    } finally {
      await this.release(key, token);
    }
  }

  /**
   * Executa uma região crítica envolvendo múltiplas chaves (ex.: reagendamento para
   * outro dia ou outro dentista). Ordena e deduplica as chaves para prevenir deadlock
   * por espera circular (regra de ordenação total de recursos).
   */
  async withLocks<T>(
    keys: string[],
    fn: () => Promise<T>,
    options?: LockAcquireOptions,
  ): Promise<T> {
    const orderedKeys = Array.from(new Set(keys)).sort();
    const acquired: Array<{ key: string; token: string }> = [];

    try {
      for (const key of orderedKeys) {
        const token = await this.acquire(key, options);
        acquired.push({ key, token });
      }
      return await fn();
    } finally {
      for (let i = acquired.length - 1; i >= 0; i--) {
        const { key, token } = acquired[i];
        await this.release(key, token);
      }
    }
  }

  /**
   * Registra atomica e idempotentemente o processamento de um evento (`SET NX EX`).
   * Retorna `true` se esta for a primeira vez que o `eventId` é processado;
   * retorna `false` se o evento já tiver sido processado anteriormente (duplicata).
   */
  async markEventProcessed(
    eventId: string,
    ttlSeconds = 86400,
  ): Promise<boolean> {
    const result = await this.redis.set(
      `processed:event:${eventId}`,
      '1',
      'EX',
      ttlSeconds,
      'NX',
    );
    return result === 'OK';
  }

  /**
   * Remove a marcação de idempotência quando ocorre falha transitória antes da
   * conclusão do processamento, permitindo que uma retentativa legítima reexecute.
   */
  async clearProcessedEvent(eventId: string): Promise<void> {
    try {
      await this.redis.del(`processed:event:${eventId}`);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `Falha ao limpar chave de idempotência para evento ${eventId}: ${detail}`,
      );
    }
  }

  /**
   * Verifica saúde/latência de resposta do Redis dentro de um timeout curto.
   */
  async ping(timeoutMs = 2000): Promise<boolean> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const result = await Promise.race([
        this.redis.ping(),
        new Promise<string>((_, reject) => {
          timer = setTimeout(
            () => reject(new Error('redis timeout')),
            timeoutMs,
          );
        }),
      ]);
      return result === 'PONG';
    } catch {
      return false;
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    try {
      await this.redis.quit();
    } catch {
      this.redis.disconnect();
    }
  }
}
