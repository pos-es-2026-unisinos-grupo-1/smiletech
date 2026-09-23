import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { setupApp } from './config/setup-app';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || 3000;
  const prefix = configService.get<string>('API_PREFIX') || 'api';

  setupApp(app);

  await app.listen(port, '0.0.0.0');
  console.log(`Application is running on: http://localhost:${port}/${prefix} (listening on 0.0.0.0)`);
}
void bootstrap();
