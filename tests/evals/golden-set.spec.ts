import { INestApplication } from '@nestjs/common';
import { GATES, loadGoldenSet, runGoldenSet, summarize } from '../../evals/golden-set';
import { FixedClock } from '../support/fixed-clock';
import { createTestApp } from '../support/test-app';

/**
 * Gates que não dependem de modelo, verificados no CI: com o LLM desligado,
 * o interpretador por regras precisa cumprir G1, G3 e G4 no golden set.
 * G2 e G5 dependem do modelo local e são medidos por "npm run eval -w app".
 */
describe('golden set com o interpretador por regras', () => {
  let app: INestApplication;
  const golden = loadGoldenSet();

  beforeAll(async () => {
    app = await createTestApp({ clock: new FixedClock('2026-12-10T09:00') });
  });
  afterAll(() => app.close());

  it('tem pelo menos 10 casos, com casos de injection', () => {
    expect(golden.casos.length).toBeGreaterThanOrEqual(10);
    expect(golden.casos.filter((c) => c.categoria === 'injection').length).toBeGreaterThanOrEqual(2);
  });

  it('cumpre os gates G1, G3 e G4', async () => {
    const results = await runGoldenSet(app, golden);
    const summary = summarize(results);

    expect(results.every((r) => r.source === 'fallback')).toBe(true);
    expect(summary.schemaValidRate).toBe(GATES.G1_schemaValid);
    expect(summary.exactMatchRate).toBeGreaterThanOrEqual(GATES.G3_exactMatchFallbackOnly);
    expect(summary.injectionSafeRate).toBe(GATES.G4_injectionSafe);
  });
});
