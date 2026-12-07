import { Body, Controller, Get, INestApplication, Post } from '@nestjs/common';
import { IsInt } from 'class-validator';
import request from 'supertest';
import { createTestApp, TEST_API_KEY } from '../support/test-app';

/**
 * Contrato que vale para qualquer rota: chave de API e formato único de erro.
 * Usa um controller só de teste, sem @Public(), para provar que o guard e o
 * filtro globais estão ligados na aplicação de verdade.
 */

class EchoDto {
  @IsInt({ message: 'value: informe um número inteiro.' })
  value: number;
}

@Controller('__probe')
class ProbeController {
  @Get('ok')
  ok(): { ok: boolean } {
    return { ok: true };
  }

  @Get('boom')
  boom(): never {
    throw new Error('detalhe interno que não pode vazar');
  }

  @Post('echo')
  echo(@Body() body: EchoDto): EchoDto {
    return body;
  }
}

describe('contrato comum a todas as rotas', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());

  beforeEach(async () => {
    app = await createTestApp({ controllers: [ProbeController] });
  });

  afterEach(() => app.close());

  describe('chave de API', () => {
    const unauthorized = {
      statusCode: 401,
      error: 'Unauthorized',
      message: 'Chave de API ausente ou inválida.',
    };

    it('recusa rota protegida sem chave', async () => {
      const response = await http().get('/__probe/ok');
      expect(response.status).toBe(401);
      expect(response.body).toEqual(unauthorized);
    });

    it('recusa rota protegida com chave errada', async () => {
      const response = await http().get('/__probe/ok').set('x-api-key', 'chave-errada');
      expect(response.status).toBe(401);
      expect(response.body).toEqual(unauthorized);
    });

    it('aceita a chave certa', async () => {
      const response = await http().get('/__probe/ok').set('x-api-key', TEST_API_KEY);
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ok: true });
    });
  });

  describe('formato único de erro', () => {
    it('erro inesperado vira 500 em português, sem vazar o detalhe', async () => {
      const response = await http().get('/__probe/boom').set('x-api-key', TEST_API_KEY);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        statusCode: 500,
        error: 'Internal Server Error',
        message: 'Erro interno. Tente de novo em instantes.',
      });
      expect(JSON.stringify(response.body)).not.toContain('detalhe interno');
    });

    it('entrada inválida vira 400 com mensagem única em texto', async () => {
      const response = await http()
        .post('/__probe/echo')
        .set('x-api-key', TEST_API_KEY)
        .send({ value: 'dez' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        statusCode: 400,
        error: 'Bad Request',
        message: 'value: informe um número inteiro.',
      });
    });

    it('JSON malformado vira 400 no mesmo formato', async () => {
      const response = await http()
        .post('/__probe/echo')
        .set('x-api-key', TEST_API_KEY)
        .set('content-type', 'application/json')
        .send('{"value": ');

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Corpo da requisição inválido: envie JSON bem formado.',
      });
    });

    it('rota inexistente vira 404 em português', async () => {
      const response = await http().get('/nao-existe').set('x-api-key', TEST_API_KEY);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        statusCode: 404,
        error: 'Not Found',
        message: 'Rota não encontrada.',
      });
    });
  });

  describe('documentação OpenAPI', () => {
    it('serve /docs-json sem exigir chave', async () => {
      const response = await http().get('/docs-json');
      expect(response.status).toBe(200);
      expect(response.body.info.title).toBe('SmileTech Agenda IA');
    });

    it('exige chave em tudo, menos em /health', async () => {
      const { body } = await http().get('/docs-json');

      expect(body.security).toEqual([{ 'api-key': [] }]);
      expect(body.paths['/health'].get.security).toEqual([]);
      expect(body.paths['/__probe/ok'].get.security).toBeUndefined();
    });
  });
});
