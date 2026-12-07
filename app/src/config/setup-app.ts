import {
  ArgumentMetadata,
  BadRequestException,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { API_KEY_HEADER } from '../common/api-key.guard';

/** Rotas que não exigem chave de API. Mantenha igual ao uso de @Public(). */
export const PUBLIC_PATHS = ['/health'];

/**
 * Valida corpo e query. Parâmetros de rota ficam de fora de propósito: o ValidationPipe
 * converteria ":id" com Number() antes do IdPipe, e "2.0" ou "0x2" passariam como 2.
 */
class BodyAndQueryValidationPipe extends ValidationPipe {
  override transform(value: unknown, metadata: ArgumentMetadata): Promise<unknown> {
    return metadata.type === 'param' ? Promise.resolve(value) : super.transform(value, metadata);
  }
}

/** Configuração comum à API real e aos testes de ponta a ponta. */
export function setupApp(app: INestApplication): void {
  app.useGlobalPipes(
    new BodyAndQueryValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      // A SPEC pede "message" como texto único, não como lista.
      exceptionFactory: (errors) =>
        new BadRequestException(
          errors
            .flatMap((error) =>
              Object.entries(error.constraints ?? {}).map(([rule, message]) =>
                // Única mensagem do class-validator que não é nossa: a de campo fora do DTO.
                rule === 'whitelistValidation' ? `${error.property}: campo não permitido.` : message,
              ),
            )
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
