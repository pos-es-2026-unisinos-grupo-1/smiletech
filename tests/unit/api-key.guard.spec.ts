import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiKeyGuard } from '../../app/src/common/api-key.guard';
import { TEST_API_KEY, TEST_CONFIG } from '../support/test-app';

class FakeController {}
const handler = (): void => undefined;

function contextWith(headers: Record<string, unknown>): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => FakeController,
    switchToHttp: () => ({ getRequest: () => ({ headers }) }),
  } as unknown as ExecutionContext;
}

describe('ApiKeyGuard', () => {
  const reflector = new Reflector();
  const guard = new ApiKeyGuard(reflector, TEST_CONFIG);

  afterEach(() => jest.restoreAllMocks());

  it('aceita a chave correta', () => {
    expect(guard.canActivate(contextWith({ 'x-api-key': TEST_API_KEY }))).toBe(true);
  });

  it.each([
    ['ausente', {}],
    ['errada', { 'x-api-key': 'chave-errada' }],
    ['vazia', { 'x-api-key': '' }],
    ['repetida (lista)', { 'x-api-key': [TEST_API_KEY, TEST_API_KEY] }],
    ['prefixo da chave certa', { 'x-api-key': TEST_API_KEY.slice(0, -1) }],
  ])('recusa chave %s', (_caso, headers) => {
    expect(() => guard.canActivate(contextWith(headers))).toThrow(UnauthorizedException);
  });

  it('libera rota marcada como pública mesmo sem chave', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(true);
    expect(guard.canActivate(contextWith({}))).toBe(true);
  });
});
