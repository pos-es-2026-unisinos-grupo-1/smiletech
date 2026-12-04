import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';

export function setupApp(app: INestApplication) {
  const config = app.get(ConfigService);
  const origins = config.get<string>('CORS_ORIGINS');
  const instanceId =
    config.get<string>('INSTANCE_ID') ||
    process.env.INSTANCE_ID ||
    'backend-local';

  // Middleware de observabilidade distribuída: expõe o identificador da réplica
  // que atendeu a requisição (ex.: backend-1 / backend-2 atrás do Load Balancer Nginx).
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Instance-Id', instanceId);
    next();
  });

  app.use(helmet());
  app.enableCors({
    origin: origins
      ? origins.split(',').map((s) => s.trim())
      : [
          'http://localhost:5173',
          'http://localhost:5174',
          'http://localhost',
          'capacitor://localhost',
        ],
    exposedHeaders: ['X-Instance-Id'],
  });
  app.setGlobalPrefix(config.get<string>('API_PREFIX') || 'api');
  app.enableShutdownHooks();
}
