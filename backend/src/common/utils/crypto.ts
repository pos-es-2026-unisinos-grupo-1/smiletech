import * as crypto from 'crypto';

/**
 * Gera um hash PBKDF2 a partir de uma senha em texto puro.
 * Retorna o hash no formato "salt:hashHex".
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto
    .pbkdf2Sync(password, salt, 1000, 64, 'sha512')
    .toString('hex');
  return `${salt}:${hash}`;
}

/**
 * Verifica se uma senha em texto puro coincide com o hash salvo.
 */
export function verifyPassword(
  password: string,
  passwordHash: string,
): boolean {
  const [salt, originalHash] = passwordHash.split(':');
  if (!salt || !originalHash) return false;
  const hash = crypto
    .pbkdf2Sync(password, salt, 1000, 64, 'sha512')
    .toString('hex');
  return hash === originalHash;
}
