import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

interface AuthContextValue {
  email: string;
  isAuthenticated: boolean;
  setEmail: (email: string) => void;
  login: (email: string) => void;
  verifyOtp: (code: string) => boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const value = useMemo<AuthContextValue>(
    () => ({
      email,
      isAuthenticated,
      setEmail,
      login: (nextEmail) => {
        setEmail(nextEmail);
      },
      verifyOtp: (code) => {
        const isValid = /^\d{6}$/.test(code);
        if (isValid) {
          setIsAuthenticated(true);
        }
        return isValid;
      },
      logout: () => {
        setEmail('');
        setIsAuthenticated(false);
      },
    }),
    [email, isAuthenticated],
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
