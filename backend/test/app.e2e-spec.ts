import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { setupApp } from '../src/config/setup-app';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    setupApp(app);
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/api')
      .expect(200)
      .expect('Hello World!');
  });

  it('confirma readiness com PostgreSQL, Redis e RabbitMQ reais', () =>
    request(app.getHttpServer())
      .get('/api/health/ready')
      .expect(200)
      .expect((res) =>
        expect(res.body).toMatchObject({
          status: 'ok',
          dependencies: { postgres: 'up', redis: 'up', rabbitmq: 'up' },
        }),
      ));
  it('protege rota privada', () =>
    request(app.getHttpServer()).get('/api/auth/me').expect(401));
  it('bloqueia simulador', () =>
    request(app.getHttpServer())
      .post('/api/auth/simulate')
      .send({})
      .expect(404));

  afterEach(async () => {
    await app.close();
  });
});
