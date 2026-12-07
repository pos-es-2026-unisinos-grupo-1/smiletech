import { ConfigError, loadConfig } from '../../app/src/config/app-config';

describe('loadConfig', () => {
  const validKey = 'uma-chave-com-mais-de-16';

  it('usa os padrões quando só a chave é informada', () => {
    expect(loadConfig({ API_KEY: validKey })).toEqual({
      port: 3100,
      apiKey: validKey,
      databasePath: 'data/agenda.db',
    });
  });

  it('lê porta e caminho do banco do ambiente', () => {
    const config = loadConfig({ API_KEY: validKey, PORT: '8080', DATABASE_PATH: ':memory:' });
    expect(config.port).toBe(8080);
    expect(config.databasePath).toBe(':memory:');
  });

  it('recusa subir sem chave de API', () => {
    expect(() => loadConfig({})).toThrow(ConfigError);
  });

  it('recusa chave curta', () => {
    expect(() => loadConfig({ API_KEY: 'curta' })).toThrow(/mínimo de 16/);
  });

  it.each(['abc', '0', '70000', '3.5'])('recusa porta inválida: %s', (port) => {
    expect(() => loadConfig({ API_KEY: validKey, PORT: port })).toThrow(/PORT/);
  });
});
