import { Capacitor } from '@capacitor/core';
import { SecureStorage } from '@aparajita/capacitor-secure-storage';

/**
 * Utilitário de armazenamento persistente.
 * Em produção nativa (iOS/Android), utiliza Keychain/Keystore via Capacitor Secure Storage.
 * Em ambiente web/desenvolvimento (Vite) ou testes, faz fallback automático para localStorage.
 */

const isNative = Capacitor.isNativePlatform();

export async function setSecureItem(key: string, value: string): Promise<void> {
  if (isNative) {
    try {
      await SecureStorage.setItem(key, value);
      return;
    } catch (error) {
      console.warn('Falha ao usar SecureStorage nativo, usando localStorage como fallback:', error);
    }
  }
  localStorage.setItem(key, value);
}

export async function getSecureItem(key: string): Promise<string | null> {
  if (isNative) {
    try {
      return await SecureStorage.getItem(key);
    } catch (error) {
      // O plugin pode lançar exceção se a chave não existir ou em falhas de leitura
      return null;
    }
  }
  return localStorage.getItem(key);
}

export async function removeSecureItem(key: string): Promise<void> {
  if (isNative) {
    try {
      await SecureStorage.removeItem(key);
      return;
    } catch (error) {
      console.warn('Falha ao remover do SecureStorage nativo:', error);
    }
  }
  localStorage.removeItem(key);
}
