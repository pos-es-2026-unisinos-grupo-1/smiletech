import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { importsOf, staysInside } from '../support/imports';

/**
 * Regras de arquitetura do AGENTS.md (R7) verificadas por teste:
 * o domínio não conhece framework nem banco, só o DatabaseService fala com o SQLite
 * e controller não acessa repositório.
 */

const SRC = join(__dirname, '..', '..', 'app', 'src');
const DOMAIN = join(SRC, 'appointments', 'domain');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return sourceFiles(path);
    }
    return path.endsWith('.ts') ? [path] : [];
  });
}

const label = (file: string) => relative(SRC, file).split(sep).join('/');
const read = (file: string) => importsOf(readFileSync(file, 'utf8'));

describe('detector de imports', () => {
  it('enxerga todas as formas de importar', () => {
    const source = `
      import { a } from './a';
      import type { B } from "../b";
      import 'reflect-metadata';
      export { c } from \`./c\`;
      const d = require('node:sqlite');
      const e = await import("node:fs");
    `;
    expect(importsOf(source).sort()).toEqual(
      ['../b', './a', './c', 'node:fs', 'node:sqlite', 'reflect-metadata'].sort(),
    );
  });

  it('acusa violações plantadas no domínio', () => {
    const scheduler = join(DOMAIN, 'appointment-scheduler.ts');
    const rule = join(DOMAIN, 'rules', 'no-conflict.rule.ts');

    expect(staysInside(DOMAIN, scheduler, './period')).toBe(true);
    expect(staysInside(DOMAIN, rule, '../period')).toBe(true);

    expect(staysInside(DOMAIN, scheduler, '../appointments.repository')).toBe(false);
    expect(staysInside(DOMAIN, scheduler, './../../database/database.service')).toBe(false);
    expect(staysInside(DOMAIN, rule, '../../availability.service')).toBe(false);
    expect(staysInside(DOMAIN, scheduler, '@nestjs/common')).toBe(false);
    expect(staysInside(DOMAIN, scheduler, 'node:sqlite')).toBe(false);
  });
});

describe('arquitetura em camadas', () => {
  const files = sourceFiles(SRC);

  it('encontra os arquivos de código', () => {
    expect(files.length).toBeGreaterThan(10);
    expect(files.some((file) => file.startsWith(DOMAIN + sep))).toBe(true);
  });

  it('o domínio só importa o próprio domínio', () => {
    const offenders = files
      .filter((file) => file.startsWith(DOMAIN + sep))
      .flatMap((file) =>
        read(file)
          .filter((specifier) => !staysInside(DOMAIN, file, specifier))
          .map((specifier) => `${label(file)} importa ${specifier}`),
      );
    expect(offenders).toEqual([]);
  });

  it('só o DatabaseService importa node:sqlite', () => {
    const users = files.filter((file) => read(file).some((s) => /(^|:)sqlite$/.test(s))).map(label);
    expect(users).toEqual(['database/database.service.ts']);
  });

  it('controllers não acessam banco nem repositório diretamente', () => {
    const offenders = files
      .filter((file) => file.endsWith('.controller.ts') && !label(file).startsWith('health/'))
      .flatMap((file) =>
        read(file)
          .filter((specifier) => /repository|database/.test(specifier))
          .map((specifier) => `${label(file)} importa ${specifier}`),
      );
    expect(offenders).toEqual([]);
  });
});
