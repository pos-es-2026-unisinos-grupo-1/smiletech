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
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [patientInfo, setPatientInfo] = useState<PatientInfo | null>(null);

  // Restaura a sessão na inicialização do aplicativo
  useEffect(() => {
    async function restoreSession() {
      try {
        const token = await getSecureItem('patient_token');
        const savedEmail = await getSecureItem('patient_email');
        const savedInfo = await getSecureItem('patient_info');

        if (token && savedInfo) {
          setPatientInfo(JSON.parse(savedInfo));
          setEmail(savedEmail || '');
          setIsAuthenticated(true);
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
      login: async (nextEmail) => {
        const cleanEmail = nextEmail.trim().toLowerCase();
        
        // Chamada real ao backend para gerar e enviar OTP
        await apiFetch('/auth/patient/otp', {
          method: 'POST',
          body: JSON.stringify({ email: cleanEmail }),
        });

        setEmail(cleanEmail);
        await setSecureItem('patient_email', cleanEmail);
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
      },
      apiFetch,
    }),
    [email, isAuthenticated, initialLoading, patientInfo],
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
