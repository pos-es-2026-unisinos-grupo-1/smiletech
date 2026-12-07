import { loadConfig } from '../../../app/src/config/app-config';
import { EMPTY_EXTRACTION, parseExtraction } from '../../../app/src/interpretation/extraction';
import { resolveDate, resolveDentist } from '../../../app/src/interpretation/intent-resolver';
import { createLlmClient } from '../../../app/src/interpretation/interpretation.module';
import { DisabledLlmClient, LlmUnavailableError } from '../../../app/src/interpretation/llm-client';
import { OllamaClient } from '../../../app/src/interpretation/ollama-client';
import { extractByRules } from '../../../app/src/interpretation/rule-based-extractor';
import { formatLocalDate, parseLocalDate } from '../../../app/src/common/local-date-time';
import { TEST_CONFIG } from '../../support/test-app';

const VALID = { dentist: 'Ana', weekday: 'terca', relativeDay: null, dayOfMonth: null, month: null, period: 'tarde', time: null };
const json = (changes: object) => JSON.stringify({ ...VALID, ...changes });

describe('parseExtraction (validador da saída do modelo)', () => {
  it('aceita a saída válida e descarta campos a mais', () => {
    expect(parseExtraction(json({ acao: 'cancelar' }))).toEqual(VALID);
  });

  it('trata texto vazio como "não citado"', () => {
    expect(parseExtraction(json({ dentist: ' ', time: '' }))).toEqual({ ...VALID, dentist: null, time: null });
  });

  it.each([
    ['texto livre', 'Claro! Fica para terça.'],
    ['lista', '[]'],
    ['campo faltando', JSON.stringify({ dentist: 'Ana' })],
    ['dia da semana fora do domínio', json({ weekday: 'tuesday' })],
    ['período fora do domínio', json({ period: 'madrugada' })],
    ['dia relativo fora do domínio', json({ relativeDay: 'ontem' })],
    ['dia do mês fora da faixa', json({ dayOfMonth: 32 })],
    ['mês como texto', json({ month: 'dezembro' })],
    ['hora fora do formato', json({ time: '25:00' })],
    ['dentista que não é texto', json({ dentist: 7 })],
    ['dentista longo demais', json({ dentist: 'x'.repeat(81) })],
  ])('recusa: %s', (_name, raw) => {
    expect(parseExtraction(raw)).toBeNull();
  });
});

describe('extractByRules (fallback)', () => {
  const terms = ['ana', 'lima', 'bruno', 'souza', 'ortodontia', 'canal'];

  it.each([
    ['terça à tarde com a Dra. Ana', { dentist: 'ana', weekday: 'terca', period: 'tarde' }],
    ['dia 15 às 14h com o Dr. Bruno', { dentist: 'bruno', dayOfMonth: 15, time: '14:00' }],
    ['preciso de ortodontia amanhã de manhã', { dentist: 'ortodontia', relativeDay: 'amanha', period: 'manha' }],
    ['depois de amanhã à noite com a Ana Lima', { dentist: 'ana lima', relativeDay: 'depois_de_amanha', period: 'noite' }],
    ['hoje ao meio-dia', { relativeDay: 'hoje', time: '12:00' }],
    ['15/12 às 9h30', { dayOfMonth: 15, month: 12, time: '09:30' }],
    ['3 de março às 16:45 com a doutora Ana Lima', { dentist: 'ana lima', dayOfMonth: 3, month: 3, time: '16:45' }],
    ['sexta às 10 com o doutor Fulano', { dentist: 'fulano', weekday: 'sexta', time: '10:00' }],
    ['quero ver a semana que vem', {}],
    ['dia 45 às 99h', {}],
  ])('%s', (text, expected) => {
    expect(extractByRules(text, terms)).toEqual({ ...EMPTY_EXTRACTION, ...expected });
  });
});

describe('resolveDate', () => {
  const reference = parseLocalDate('2026-12-10') as Date; // quinta-feira
  const resolve = (changes: object) => {
    const date = resolveDate({ ...EMPTY_EXTRACTION, ...changes }, reference);
    return date ? formatLocalDate(date) : null;
  };

  it.each([
    [{ weekday: 'terca' }, '2026-12-15'],
    [{ weekday: 'quinta' }, '2026-12-17'], // estritamente depois da referência
    [{ relativeDay: 'hoje' }, '2026-12-10'],
    [{ relativeDay: 'depois_de_amanha' }, '2026-12-12'],
    [{ dayOfMonth: 15 }, '2026-12-15'],
    [{ dayOfMonth: 10 }, '2026-12-10'],
    [{ dayOfMonth: 5 }, '2027-01-05'],
    [{ dayOfMonth: 31 }, '2026-12-31'],
    [{ dayOfMonth: 30, month: 4 }, '2027-04-30'],
    [{ dayOfMonth: 15, month: 12 }, '2026-12-15'],
    [{ dayOfMonth: 31, month: 2 }, null],
    [{ dayOfMonth: 15, weekday: 'sexta', relativeDay: 'amanha' }, '2026-12-15'],
    [{ month: 3 }, null],
    [{}, null],
  ])('%j → %s', (changes, expected) => {
    expect(resolve(changes)).toBe(expected);
  });
});

describe('resolveDentist', () => {
  const dentists = [
    { id: 1, name: 'Dra. Ana Lima', specialty: 'Ortodontia' },
    { id: 4, name: 'Dr. André Lima', specialty: 'Implantodontia' },
  ];

  it.each([
    ['Dra. Ana', 1],
    ['andre lima', 4],
    ['ORTODONTIA', 1],
    ['implante', 4],
  ])('%s → dentista %i', (term, id) => {
    expect(resolveDentist(term, dentists)).toEqual({ dentist: dentists.find((d) => d.id === id), warning: null });
  });

  it('avisa quando há mais de um, quando não acha e quando não foi citado', () => {
    expect(resolveDentist('Lima', dentists).warning).toBe(
      'mais de um dentista corresponde ao pedido: Dra. Ana Lima, Dr. André Lima',
    );
    expect(resolveDentist('Fulano', dentists).warning).toBe('dentista não encontrado no cadastro');
    expect(resolveDentist(null, dentists).warning).toBe('dentista não identificado');
    expect(resolveDentist('Dra.', dentists).warning).toBe('dentista não identificado');
  });
});

describe('OllamaClient (sem rede: fetch simulado)', () => {
  const options = { baseUrl: 'http://ollama.test', model: 'modelo-x', timeoutMs: 50 };
  const request = { system: 'instrução', user: '<pedido>oi</pedido>', schema: { type: 'object' } };
  const respond = (status: number, body: string) => () => Promise.resolve(new Response(body, { status }));

  it('envia instrução e texto separados, sem ferramentas, e devolve o conteúdo', async () => {
    const fetchFn = jest.fn(respond(200, JSON.stringify({ message: { content: '{"a":1}' } })));
    const client = new OllamaClient(options, fetchFn as unknown as typeof fetch);

    await expect(client.complete(request)).resolves.toBe('{"a":1}');
    expect(client.model).toBe('modelo-x');

    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(String(init.body));
    expect(url).toBe('http://ollama.test/api/chat');
    expect(body).toMatchObject({ model: 'modelo-x', stream: false, format: request.schema, options: { temperature: 0 } });
    expect(body.messages).toEqual([
      { role: 'system', content: 'instrução' },
      { role: 'user', content: '<pedido>oi</pedido>' },
    ]);
    expect(body.tools).toBeUndefined();
  });

  it.each([
    ['status de erro', respond(404, 'not found'), 'bad_response'],
    ['corpo que não é JSON', respond(200, '<html>'), 'bad_response'],
    ['resposta sem conteúdo', respond(200, '{}'), 'bad_response'],
    ['conexão recusada', () => Promise.reject(new TypeError('fetch failed')), 'unreachable'],
    ['tempo limite', () => Promise.reject(Object.assign(new Error('timeout'), { name: 'TimeoutError' })), 'timeout'],
  ])('%s vira LlmUnavailableError', async (_name, fetchFn, reason) => {
    const client = new OllamaClient(options, fetchFn as unknown as typeof fetch);
    await expect(client.complete(request)).rejects.toMatchObject({ name: 'LlmUnavailableError', reason });
  });
});

describe('configuração do LLM', () => {
  const env = { API_KEY: 'uma-chave-com-mais-de-16' };

  it('vem desligado por padrão e lê o ambiente', () => {
    expect(loadConfig(env).llm).toEqual({ provider: 'none', baseUrl: 'http://127.0.0.1:11434', model: 'qwen2.5:3b', timeoutMs: 20000 });
    expect(
      loadConfig({ ...env, LLM_PROVIDER: 'Ollama', LLM_MODEL: 'm', OLLAMA_URL: 'http://host:1/', LLM_TIMEOUT_MS: '500' }).llm,
    ).toEqual({ provider: 'ollama', baseUrl: 'http://host:1', model: 'm', timeoutMs: 500 });
  });

  it.each([
    [{ LLM_PROVIDER: 'openai' }, /LLM_PROVIDER/],
    [{ OLLAMA_URL: 'ftp://x' }, /OLLAMA_URL/],
    [{ LLM_MODEL: ' ' }, /LLM_MODEL/],
    [{ LLM_TIMEOUT_MS: '5' }, /LLM_TIMEOUT_MS/],
  ])('recusa %j', (extra, message) => {
    expect(() => loadConfig({ ...env, ...extra })).toThrow(message);
  });

  it('escolhe o cliente pelo provedor', async () => {
    expect(createLlmClient({ ...TEST_CONFIG, llm: { ...TEST_CONFIG.llm, provider: 'ollama' } })).toBeInstanceOf(OllamaClient);
    const disabled = createLlmClient(TEST_CONFIG);
    expect(disabled).toBeInstanceOf(DisabledLlmClient);
    expect(disabled.model).toBeNull();
    await expect(disabled.complete({ system: '', user: '', schema: {} })).rejects.toBeInstanceOf(LlmUnavailableError);
  });
});
