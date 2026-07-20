import {
  createContext,
  useContext,
  useMemo,
  useState,
  useEffect,
  type ReactNode,
} from 'react';
import { getSecureItem, setSecureItem, removeSecureItem } from '../utils/storage';

interface PatientInfo {
  id: string;
  email: string;
  name: string;
  clinicId: string;
}

interface AuthContextValue {
  email: string;
  isAuthenticated: boolean;
  initialLoading: boolean;
  patientInfo: PatientInfo | null;
  login: (email: string) => Promise<void>;
  verifyOtp: (code: string) => Promise<boolean>;
  logout: () => Promise<void>;
  apiFetch: (path: string, options?: RequestInit) => Promise<any>;
  isBiometricSupported: boolean;
  isBiometricRegistered: boolean;
  biometricDeviceName: string | null;
  registerBiometrics: (deviceName?: string) => Promise<void>;
  unregisterBiometrics: () => Promise<void>;
  loginWithBiometrics: (email: string) => Promise<boolean>;
  checkBiometricsRegisteredForEmail: (email: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [patientInfo, setPatientInfo] = useState<PatientInfo | null>(null);
  const [isBiometricRegistered, setIsBiometricRegistered] = useState(false);
  const [biometricDeviceName, setBiometricDeviceName] = useState<string | null>(null);

  const isBiometricSupported = typeof window !== 'undefined';

  // Helper para atualizar o status da biometria local
  const updateBiometricStatus = async (userEmail: string) => {
    if (!userEmail) {
      setIsBiometricRegistered(false);
      setBiometricDeviceName(null);
      return;
    }
    const enabled = await getSecureItem(`biometric_enabled_${userEmail.trim().toLowerCase()}`);
    const devName = await getSecureItem(`biometric_device_name_${userEmail.trim().toLowerCase()}`);
    setIsBiometricRegistered(enabled === 'true');
    setBiometricDeviceName(devName);
  };

  // Restaura a sessão na inicialização do aplicativo
  useEffect(() => {
    async function restoreSession() {
      try {
        const token = await getSecureItem('patient_token');
        const savedEmail = await getSecureItem('patient_email');
        const savedInfo = await getSecureItem('patient_info');

        if (token && savedInfo) {
          const parsedInfo = JSON.parse(savedInfo);
          setPatientInfo(parsedInfo);
          setEmail(savedEmail || '');
          setIsAuthenticated(true);
          await updateBiometricStatus(savedEmail || parsedInfo.email || '');
        }
      } catch (error) {
        console.error('Falha ao restaurar sessão:', error);
      } finally {
        setInitialLoading(false);
      }
    }
    restoreSession();
  }, []);

  // Helper para chamadas seguras de API
  const apiFetch = async (path: string, options: RequestInit = {}) => {
    const token = await getSecureItem('patient_token');
    const headers = new Headers(options.headers || {});
    
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    headers.set('Content-Type', 'application/json');

    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Erro na requisição.');
    }

    return response.json();
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      email,
      isAuthenticated,
      initialLoading,
      patientInfo,
      isBiometricSupported,
      isBiometricRegistered,
      biometricDeviceName,
      login: async (nextEmail) => {
        const cleanEmail = nextEmail.trim().toLowerCase();
        
        // Chamada real ao backend para gerar e enviar OTP
        await apiFetch('/auth/patient/otp', {
          method: 'POST',
          body: JSON.stringify({ email: cleanEmail }),
        });

        setEmail(cleanEmail);
        await setSecureItem('patient_email', cleanEmail);
        await updateBiometricStatus(cleanEmail);
      },
      verifyOtp: async (code) => {
        try {
          const data = await apiFetch('/auth/patient/verify', {
            method: 'POST',
            body: JSON.stringify({ email, code }),
          });

          if (data && data.token) {
            await setSecureItem('patient_token', data.token);
            await setSecureItem('patient_info', JSON.stringify(data.patient));
            setPatientInfo(data.patient);
            setIsAuthenticated(true);
            await updateBiometricStatus(email);
            return true;
          }
          return false;
        } catch (error) {
          console.error('Falha ao verificar OTP:', error);
          throw error;
        }
      },
      logout: async () => {
        await removeSecureItem('patient_token');
        await removeSecureItem('patient_info');
        await removeSecureItem('patient_email');
        setPatientInfo(null);
        setEmail('');
        setIsAuthenticated(false);
        setIsBiometricRegistered(false);
        setBiometricDeviceName(null);
      },
      registerBiometrics: async (deviceName) => {
        if (!patientInfo || !patientInfo.email) {
          throw new Error('Paciente não autenticado.');
        }

        if (!window.crypto?.subtle) {
          throw new Error('A biometria requer uma conexão segura (HTTPS ou App Nativo).');
        }

        const emailKey = patientInfo.email.trim().toLowerCase();
        
        // 1. Gerar par de chaves
        const keyPair = await window.crypto.subtle.generateKey(
          {
            name: 'RSASSA-PKCS1-v1_5',
            modulusLength: 2048,
            publicExponent: new Uint8Array([0x01, 0x00, 0x01]),
            hash: { name: 'SHA-256' },
          },
          true,
          ['sign', 'verify']
        );

        // 2. Exportar chaves
        const publicKeyJwk = await window.crypto.subtle.exportKey('jwk', keyPair.publicKey);
        const privateKeyJwk = await window.crypto.subtle.exportKey('jwk', keyPair.privateKey);

        const publicKeyString = JSON.stringify(publicKeyJwk);
        const privateKeyString = JSON.stringify(privateKeyJwk);

        const devName = deviceName || 'Meu Dispositivo';

        // 3. Registrar chave pública no BFF do backend
        await apiFetch('/v1/bff/biometrics/register', {
          method: 'POST',
          body: JSON.stringify({
            publicKey: publicKeyString,
            deviceName: devName,
          }),
        });

        // 4. Salvar chave privada e configuração localmente
        await setSecureItem(`biometric_private_key_${emailKey}`, privateKeyString);
        await setSecureItem(`biometric_enabled_${emailKey}`, 'true');
        await setSecureItem(`biometric_device_name_${emailKey}`, devName);

        setIsBiometricRegistered(true);
        setBiometricDeviceName(devName);
      },
      unregisterBiometrics: async () => {
        if (!patientInfo || !patientInfo.email) {
          throw new Error('Paciente não autenticado.');
        }

        const emailKey = patientInfo.email.trim().toLowerCase();

        // 1. Remover no backend
        await apiFetch('/v1/bff/biometrics/register', {
          method: 'POST',
          body: JSON.stringify({
            publicKey: null,
            deviceName: null,
          }),
        });

        // 2. Remover localmente
        await removeSecureItem(`biometric_private_key_${emailKey}`);
        await removeSecureItem(`biometric_enabled_${emailKey}`);
        await removeSecureItem(`biometric_device_name_${emailKey}`);

        setIsBiometricRegistered(false);
        setBiometricDeviceName(null);
      },
      loginWithBiometrics: async (targetEmail) => {
        const cleanEmail = targetEmail.trim().toLowerCase();

        // 1. Solicitar desafio ao backend
        const challengeData = await apiFetch('/auth/patient/biometric/challenge', {
          method: 'POST',
          body: JSON.stringify({ email: cleanEmail }),
        });

        const { challenge, challengeToken } = challengeData;

        // 2. Recuperar chave privada local
        const privateKeyJwkStr = await getSecureItem(`biometric_private_key_${cleanEmail}`);
        if (!privateKeyJwkStr) {
          throw new Error('Biometria não configurada para este dispositivo.');
        }

        // 3. Importar a chave privada
        const privateKey = await window.crypto.subtle.importKey(
          'jwk',
          JSON.parse(privateKeyJwkStr),
          {
            name: 'RSASSA-PKCS1-v1_5',
            hash: { name: 'SHA-256' },
          },
          true,
          ['sign']
        );

        // 4. Assinar o desafio
        const enc = new TextEncoder();
        const signatureBuffer = await window.crypto.subtle.sign(
          { name: 'RSASSA-PKCS1-v1_5' },
          privateKey,
          enc.encode(challenge)
        );

        const signatureBase64 = btoa(String.fromCharCode(...new Uint8Array(signatureBuffer)));

        // 5. Enviar assinatura para verificação de login
        const loginData = await apiFetch('/auth/patient/biometric/login', {
          method: 'POST',
          body: JSON.stringify({
            email: cleanEmail,
            signature: signatureBase64,
            challengeToken,
          }),
        });

        // 6. Configurar sessão
        if (loginData && loginData.token) {
          await setSecureItem('patient_token', loginData.token);
          await setSecureItem('patient_info', JSON.stringify(loginData.patient));
          await setSecureItem('patient_email', cleanEmail);
          setPatientInfo(loginData.patient);
          setEmail(cleanEmail);
          setIsAuthenticated(true);
          await updateBiometricStatus(cleanEmail);
          return true;
        }

        return false;
      },
      checkBiometricsRegisteredForEmail: async (targetEmail) => {
        if (!targetEmail) return false;
        const enabled = await getSecureItem(`biometric_enabled_${targetEmail.trim().toLowerCase()}`);
        return enabled === 'true';
      },
      apiFetch,
    }),
    [email, isAuthenticated, initialLoading, patientInfo, isBiometricSupported, isBiometricRegistered, biometricDeviceName],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
