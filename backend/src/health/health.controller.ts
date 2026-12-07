import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DistributedLockService } from '../infrastructure/redis/distributed-lock.service';
import { RabbitMqService } from '../infrastructure/messaging/rabbitmq.service';

/**
 * Endpoints de liveness e readiness da API para orquestração (Docker / Nginx).
 * Reporta o `instanceId` da réplica e o estado real das dependências críticas:
 * PostgreSQL (persistência), Redis (lock distribuído) e RabbitMQ (mensageria).
 */
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly distributedLock: DistributedLockService,
    private readonly rabbitMq: RabbitMqService,
  ) {}

  private getInstanceId(): string {
    return process.env.INSTANCE_ID || 'backend-local';
  }

  private async checkPostgres(timeoutMs = 2000): Promise<boolean> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        this.prisma.$queryRaw`SELECT 1`,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('timeout')), timeoutMs);
        }),
      ]);
      return true;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  @Get('live')
  live() {
    return {
      status: 'ok',
      instanceId: this.getInstanceId(),
    };
  }

  @Get('ready')
  async ready() {
    const instanceId = this.getInstanceId();
    const [postgresUp, redisUp, rabbitUp] = await Promise.all([
      this.checkPostgres(2000),
      this.distributedLock.ping(2000),
      this.rabbitMq.isHealthy(2000),
    ]);

    const dependencies = {
      postgres: postgresUp ? 'up' : 'down',
      redis: redisUp ? 'up' : 'down',
      rabbitmq: rabbitUp ? 'up' : 'down',
    };

    if (!postgresUp || !redisUp || !rabbitUp) {
      throw new ServiceUnavailableException({
        status: 'unavailable',
        instanceId,
        dependencies,
      });
    }

    return {
      status: 'ok',
      instanceId,
      dependencies,
    };
  }
}
