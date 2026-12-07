import { BadRequestException, INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { API_KEY_HEADER } from '../common/api-key.guard';

/** Rotas que não exigem chave de API. Mantenha igual ao uso de @Public(). */
export const PUBLIC_PATHS = ['/health'];

/** Configuração comum à API real e aos testes de ponta a ponta. */
export function setupApp(app: INestApplication): void {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      // A SPEC pede "message" como texto único, não como lista.
      exceptionFactory: (errors) =>
        new BadRequestException(
          errors
            .flatMap((error) => Object.values(error.constraints ?? {}))
            .join('; ') || 'Entrada inválida.',
        ),
    }),
  );
}

export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('SmileTech Agenda IA')
    .setDescription(
      'API de agenda do SmileTech com interpretação de pedidos em texto livre. Horários em hora local da clínica, no formato YYYY-MM-DDTHH:mm.',
    )
    .setVersion('0.1.0')
    .addApiKey({ type: 'apiKey', name: API_KEY_HEADER, in: 'header' }, 'api-key')
    .addSecurityRequirements('api-key')
    .build();
  const document = SwaggerModule.createDocument(app, config);

  // A chave vale para todas as rotas, menos as marcadas com @Public() (SPEC, seção 5).
  for (const path of PUBLIC_PATHS) {
    for (const operation of Object.values(document.paths[path] ?? {})) {
      (operation as { security?: unknown[] }).security = [];
    }
  }
  return document;
}

export function setupOpenApi(app: INestApplication): void {
  SwaggerModule.setup('docs', app, buildOpenApiDocument(app), {
    jsonDocumentUrl: 'docs-json',
  });
}
