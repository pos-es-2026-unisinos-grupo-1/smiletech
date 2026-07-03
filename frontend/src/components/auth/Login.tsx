import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  Stethoscope,
  Unlock,
  Mail,
  KeyRound,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useApi } from '@/contexts/ApiContext';

interface LoginProps {
  onLoginSuccess: (token: string, user: Record<string, unknown>) => void;
  onNavigateToForgotPassword: () => void;
  onNavigateToRegisterClinic: () => void;
}

export function Login({ onLoginSuccess, onNavigateToForgotPassword, onNavigateToRegisterClinic }: LoginProps) {
  const { apiUrl } = useApi();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);

  const handleLogin = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const response = await fetch(`${apiUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok && data.token) {
        setAttempts(0);
        onLoginSuccess(data.token, data.user);
      } else {
        const msg = data.message || 'Falha na autenticação';
        setErrorMsg(msg);

        if (data.error === 'InvalidCredentials') {
          setAttempts((prev) => prev + 1);
        }
      }
    } catch {
      setErrorMsg('Erro ao conectar com o servidor. Verifique se o backend está rodando.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 50%, #ccfbf1 100%)' }}>
      <div className="w-full max-w-md">
        {/* Brand header */}
        <div className="text-center mb-8">
          <div
            className="mx-auto w-14 h-14 rounded-xl flex items-center justify-center shadow-lg mb-4"
            style={{ backgroundColor: 'var(--st-primary)' }}
          >
            <Stethoscope className="text-white" size={28} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">SmileTech</h1>
          <p className="text-sm text-slate-500 mt-1">Gestão Odontológica Inteligente</p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
          <div className="px-8 pt-8 pb-2">
            <h2 className="text-lg font-semibold text-slate-800">Acessar Sistema</h2>
            <p className="text-xs text-slate-400 mt-1">Entre com suas credenciais de acesso.</p>
          </div>

          <div className="px-8 pb-8 pt-4">
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                  <Mail size={12} /> E-mail profissional
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="exemplo@smiletech.com"
                  required
                  className="bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-300 focus-visible:ring-[var(--st-primary)]/30 focus-visible:border-[var(--st-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                    <KeyRound size={12} /> Senha
                  </label>
                  <button
                    type="button"
                    onClick={onNavigateToForgotPassword}
                    className="text-xs font-medium transition-colors hover:underline"
                    style={{ color: 'var(--st-primary)' }}
                  >
                    Esqueceu a senha?
                  </button>
                </div>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-300 focus-visible:ring-[var(--st-primary)]/30 focus-visible:border-[var(--st-primary)]"
                />
              </div>

              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs flex gap-2 items-start leading-relaxed">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" />
                  <div>{errorMsg}</div>
                </div>
              )}

              <Button
                type="submit"
                variant="teal"
                className="w-full h-11 text-sm font-semibold"
                disabled={loading}
              >
                {loading ? (
                  <RefreshCw className="animate-spin mr-2" size={15} />
                ) : (
                  <Unlock size={15} className="mr-2" />
                )}
                Entrar no Sistema
              </Button>

              {attempts > 0 && (
                <div className="text-[11px] text-right text-slate-400 mt-2">
                  Tentativas incorretas: <span className="text-red-500 font-semibold">{attempts} / 5</span>
                </div>
              )}

              <div className="pt-4 text-center border-t border-slate-100 mt-4">
                <button
                  type="button"
                  onClick={onNavigateToRegisterClinic}
                  className="text-xs font-medium hover:underline text-slate-500 hover:text-slate-800"
                >
                  Nova Clínica? Cadastre-se aqui
                </button>
              </div>
            </form>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-400 mt-6">
          © {new Date().getFullYear()} SmileTech · Todos os direitos reservados
        </p>
      </div>
    </div>
  );
}
