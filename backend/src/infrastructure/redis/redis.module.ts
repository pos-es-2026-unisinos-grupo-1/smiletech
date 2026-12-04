import { Global, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import {
  DistributedLockService,
  REDIS_CLIENT,
} from './distributed-lock.service';

/**
 * Módulo global de infraestrutura Redis.
 *
 * Configura o cliente `ioredis` com `enableOfflineQueue: false` e timeout curto
 * para implementar comportamento fail-closed: caso o Redis fique inacessível, as
 * operações falham imediatamente em vez de enfileirar requisições infinitamente.
 */
@Global()
@Module({
  providers: [
    {
      provide: REDIS_CLIENT,
      inject: [ConfigService],
      useFactory: (configService: ConfigService): Redis => {
        const logger = new Logger('RedisClient');
        const redisUrl = configService.get<string>('REDIS_URL');
        const host = configService.get<string>('REDIS_HOST') || 'localhost';
        const port = Number(configService.get<string>('REDIS_PORT')) || 6379;
        const password =
          configService.get<string>('REDIS_PASSWORD') || undefined;

        const baseOptions = {
          enableOfflineQueue: false,
          maxRetriesPerRequest: 1,
          connectTimeout: 2000,
          retryStrategy: (times: number) => Math.min(times * 200, 2000),
        };

        const client = redisUrl
          ? new Redis(redisUrl, baseOptions)
          : new Redis({
              host,
              port,
              password,
              ...baseOptions,
            });

        // Evita crash do processo Node por evento "error" não tratado durante quedas do Redis
        client.on('error', (error: Error) => {
          logger.warn(`Erro de conexão com Redis: ${error.message}`);
        });

        client.on('ready', () => {
          logger.log(`Conectado ao Redis em ${redisUrl ?? `${host}:${port}`}`);
        });

        return client;
      },
    },
    DistributedLockService,
  ],
  exports: [REDIS_CLIENT, DistributedLockService],
})
export class RedisModule {}
