import { dirname, resolve, sep } from 'node:path';

/**
 * Lista os módulos que um arquivo TypeScript importa, em qualquer das formas:
 * import ... from 'x', import 'x', export ... from 'x', import('x') e require('x'),
 * com aspas simples, duplas ou crases.
 */
export function importsOf(source: string): string[] {
  const patterns = [
    /\bfrom\s*(['"`])([^'"`]+)\1/g,
    /\bimport\s*(['"`])([^'"`]+)\1/g,
    /\b(?:import|require)\s*\(\s*(['"`])([^'"`]+)\1\s*\)/g,
  ];
  const found = patterns.flatMap((pattern) => [...source.matchAll(pattern)].map((match) => match[2]));
  return [...new Set(found)];
}

/** Um import fica dentro de `rootDir` se for relativo e o caminho resolvido não sair dele. */
export function staysInside(rootDir: string, file: string, specifier: string): boolean {
  if (!specifier.startsWith('.')) {
    return false;
  }
  const target = resolve(dirname(file), specifier);
  return target === rootDir || target.startsWith(rootDir + sep);
}
