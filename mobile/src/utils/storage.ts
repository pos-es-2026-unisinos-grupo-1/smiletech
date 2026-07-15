/**
 * Utilitário de armazenamento.
 * Para ambiente web/desenvolvimento (Vite), utiliza localStorage.
 * Em produção nativa (iOS/Android), pode ser estendido para utilizar Keychain/Keystore via Capacitor Secure Storage.
 */

export async function setSecureItem(key: string, value: string): Promise<void> {
  localStorage.setItem(key, value);
}

export async function getSecureItem(key: string): Promise<string | null> {
  return localStorage.getItem(key);
}

export async function removeSecureItem(key: string): Promise<void> {
  localStorage.removeItem(key);
}
