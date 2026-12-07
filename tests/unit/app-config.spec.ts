import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ConfigError, EXAMPLE_API_KEY, loadConfig } from '../../app/src/config/app-config';

describe('loadConfig', () => {
  const validKey = 'uma-chave-com-mais-de-16';

  it('usa os padrões quando só a chave é informada', () => {
    expect(loadConfig({ API_KEY: validKey })).toEqual({
      host: '127.0.0.1',
      port: 3100,
      apiKey: validKey,
      databasePath: 'data/agenda.db',
      llm: { provider: 'none', baseUrl: 'http://127.0.0.1:11434', model: 'qwen2.5:3b', timeoutMs: 20000 },
    });
  });

  it('lê porta e caminho do banco do ambiente', () => {
    const config = loadConfig({ API_KEY: validKey, HOST: '0.0.0.0', PORT: '8080', DATABASE_PATH: ':memory:' });
    expect(config.host).toBe('0.0.0.0');
    expect(config.port).toBe(8080);
    expect(config.databasePath).toBe(':memory:');
  });

  it('recusa subir sem chave de API', () => {
    expect(() => loadConfig({})).toThrow(ConfigError);
  });

  it('recusa a chave do .env.example, que é pública', () => {
    expect(() => loadConfig({ API_KEY: EXAMPLE_API_KEY })).toThrow(/valor de exemplo/);
  });

  it('o .env.example traz exatamente o marcador recusado', () => {
    const example = readFileSync(join(__dirname, '..', '..', 'app', '.env.example'), 'utf8');
    expect(example).toMatch(new RegExp(`^API_KEY=${EXAMPLE_API_KEY}$`, 'm'));
  });

  it('recusa chave curta', () => {
    expect(() => loadConfig({ API_KEY: 'curta' })).toThrow(/mínimo de 16/);
  });

  it.each(['abc', '0', '70000', '3.5'])('recusa porta inválida: %s', (port) => {
    expect(() => loadConfig({ API_KEY: validKey, PORT: port })).toThrow(/PORT/);
  });
});
