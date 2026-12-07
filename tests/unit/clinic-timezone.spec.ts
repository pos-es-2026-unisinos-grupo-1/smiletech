import { applyClinicTimezone, DEFAULT_CLINIC_TIMEZONE } from '../../app/src/common/clinic-timezone';

describe('applyClinicTimezone', () => {
  const original = process.env.TZ;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = original;
    }
  });

  it('usa o fuso de São Paulo por padrão, mesmo se o ambiente trouxer outro', () => {
    const env: NodeJS.ProcessEnv = { TZ: 'UTC' };
    expect(applyClinicTimezone(env)).toBe(DEFAULT_CLINIC_TIMEZONE);
    expect(env.TZ).toBe('America/Sao_Paulo');
  });

  it('aceita outro fuso por CLINIC_TIMEZONE', () => {
    const env: NodeJS.ProcessEnv = { CLINIC_TIMEZONE: 'America/Manaus' };
    expect(applyClinicTimezone(env)).toBe('America/Manaus');
  });

  it('recusa fuso inexistente', () => {
    expect(() => applyClinicTimezone({ CLINIC_TIMEZONE: 'Marte/Olimpo' })).toThrow(/CLINIC_TIMEZONE inválido/);
  });

  // Que mudar TZ em tempo de execução muda a hora local foi conferido fora do Jest
  // (node -e), porque o Jest entrega ao teste uma cópia de process.env.
});
