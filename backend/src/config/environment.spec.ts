import { validateEnvironment } from './environment';
import { randomBytes } from 'node:crypto';

describe('Configuração de produção', () => {
  const valid = () => ({
    NODE_ENV: 'production',
    JWT_SECRET: randomBytes(32).toString('hex'),
    CORS_ORIGINS: 'https://smiletech.example',
    DATABASE_URL: 'postgresql://localhost/test',
  });
  it('aceita configuração explícita', () =>
    expect(validateEnvironment(valid())).toBeDefined());
  it('aceita a origem explícita do aplicativo Capacitor', () => {
    expect(
      validateEnvironment({
        ...valid(),
        CORS_ORIGINS: 'capacitor://localhost',
      }),
    ).toBeDefined();
  });
  it.each(['', 'curta', 'troque-por-uma-chave-forte-e-aleatoria'])(
    'rejeita chave insegura: %s',
    (JWT_SECRET) => {
      expect(() => validateEnvironment({ ...valid(), JWT_SECRET })).toThrow(
        'JWT_SECRET',
      );
    },
  );
  it.each(['', '*', 'https://example.com/path'])(
    'rejeita origem inválida: %s',
    (CORS_ORIGINS) => {
      expect(() => validateEnvironment({ ...valid(), CORS_ORIGINS })).toThrow(
        'CORS_ORIGINS',
      );
    },
  );
  it('rejeita simulador em produção', () => {
    expect(() =>
      validateEnvironment({ ...valid(), ENABLE_AUTH_SIMULATOR: 'true' }),
    ).toThrow('simulador');
  });
});
