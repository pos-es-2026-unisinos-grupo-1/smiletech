import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildOpenApiDocument } from '../../app/src/config/setup-app';
import { DatabaseService } from '../../app/src/database/database.service';
import { createTestApp } from '../support/test-app';

describe('GET /health', () => {
  let app: INestApplication;

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await app.close();
  });

  it('responde 200 sem exigir chave de API', async () => {
    const response = await request(app.getHttpServer()).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', database: 'ok' });
  });

  it('responde 503 no formato de erro da SPEC quando o banco falha', async () => {
    jest.spyOn(app.get(DatabaseService), 'get').mockImplementation(() => {
      throw new Error('disco cheio');
    });

    const response = await request(app.getHttpServer()).get('/health');
    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      statusCode: 503,
      error: 'Service Unavailable',
      message: 'Banco de dados indisponível.',
    });
  });

  it('descreve a rota e a chave de API no documento OpenAPI', () => {
    const document = buildOpenApiDocument(app);
    expect(Object.keys(document.paths)).toContain('/health');
    expect(document.paths['/health']?.get?.security).toEqual([]);
    expect(document.components?.securitySchemes?.['api-key']).toMatchObject({
      type: 'apiKey',
      in: 'header',
      name: 'x-api-key',
    });
  });
});
