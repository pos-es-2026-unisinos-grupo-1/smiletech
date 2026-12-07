import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/**
 * Regras de arquitetura do AGENTS.md verificadas por teste:
 * o domínio não conhece framework nem banco, e só o DatabaseService fala com o SQLite.
 */

const SRC = join(__dirname, '..', '..', 'app', 'src');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return sourceFiles(path);
    }
    return path.endsWith('.ts') ? [path] : [];
  });
}

function importsOf(file: string): string[] {
  const source = readFileSync(file, 'utf8');
  return [...source.matchAll(/from\s+'([^']+)'/g)].map((match) => match[1]);
}

const label = (file: string) => relative(SRC, file).split(sep).join('/');

describe('arquitetura em camadas', () => {
  const files = sourceFiles(SRC);

  it('encontra os arquivos de código', () => {
    expect(files.length).toBeGreaterThan(10);
  });

  it('o domínio só importa o próprio domínio', () => {
    const offenders = files
      .filter((file) => label(file).includes('/domain/'))
      .flatMap((file) =>
        importsOf(file)
          .filter((spec) => !spec.startsWith('./') && !(spec.startsWith('../') && !spec.startsWith('../../')))
          .map((spec) => `${label(file)} importa ${spec}`),
      );
    expect(offenders).toEqual([]);
  });

  it('só o DatabaseService importa node:sqlite', () => {
    const users = files
      .filter((file) => importsOf(file).includes('node:sqlite'))
      .map(label);
    expect(users).toEqual(['database/database.service.ts']);
  });

  it('controllers não acessam banco nem repositório diretamente', () => {
    const offenders = files
      .filter((file) => file.endsWith('.controller.ts') && !label(file).startsWith('health/'))
      .flatMap((file) =>
        importsOf(file)
          .filter((spec) => /repository|database/.test(spec))
          .map((spec) => `${label(file)} importa ${spec}`),
      );
    expect(offenders).toEqual([]);
  });
});
