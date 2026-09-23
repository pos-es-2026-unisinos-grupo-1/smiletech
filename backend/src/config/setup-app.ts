import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';

export function setupApp(app: INestApplication) {
  const config = app.get(ConfigService);
  const origins = config.get<string>('CORS_ORIGINS');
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
  });
  app.setGlobalPrefix(config.get<string>('API_PREFIX') || 'api');
  app.enableShutdownHooks();
}
