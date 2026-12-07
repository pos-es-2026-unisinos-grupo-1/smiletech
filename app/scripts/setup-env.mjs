// Cria app/.env a partir de app/.env.example com uma chave de API aleatória.
// Uso: npm run setup -w app
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const target = fileURLToPath(new URL('../.env', import.meta.url));
const example = fileURLToPath(new URL('../.env.example', import.meta.url));

if (existsSync(target)) {
  console.log('app/.env já existe; nada foi alterado.');
} else {
  const key = randomBytes(24).toString('hex');
  writeFileSync(target, readFileSync(example, 'utf8').replace(/^API_KEY=.*$/m, `API_KEY=${key}`));
  console.log('app/.env criado com uma chave de API nova.');
  console.log(`Use o cabeçalho  x-api-key: ${key}`);
}
