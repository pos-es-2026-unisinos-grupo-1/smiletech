import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  KeyRound,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Stethoscope,
  ArrowLeft,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useApi } from '@/contexts/ApiContext';

interface ResetPasswordProps {
  token: string;
  onNavigateToLogin: () => void;
}

export function ResetPassword({ token, onNavigateToLogin }: ResetPasswordProps) {
  const { apiUrl } = useApi();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password !== confirmPassword) {
      setErrorMsg('As senhas não coincidem.');
      return;
    }

    if (password.length < 8) {
      setErrorMsg('A senha deve ter no mínimo 8 caracteres.');
      return;
    }

    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    if (!hasLetter || !hasNumber) {
      setErrorMsg('A senha deve conter pelo menos uma letra e um número.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${apiUrl}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(true);
      } else {
        setErrorMsg(data.message || 'Erro ao redefinir a senha.');
      }
    } catch {
      setErrorMsg('Falha ao conectar com o servidor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 50%, #ccfbf1 100%)' }}>
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="text-center mb-8">
          <div
            className="mx-auto w-14 h-14 rounded-xl flex items-center justify-center shadow-lg mb-4"
            style={{ backgroundColor: 'var(--st-primary)' }}
          >
            <Stethoscope className="text-white" size={28} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">SmileTech</h1>
        </div>

        {/* Card */}
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
          <div className="px-8 pt-8 pb-2">
            <h2 className="text-lg font-semibold text-slate-800">Criar Nova Senha</h2>
            <p className="text-xs text-slate-400 mt-1">Escolha uma nova senha forte para sua conta.</p>
          </div>

          <div className="px-8 pb-8 pt-4">
            {!success ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Requirements box */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-500 space-y-1">
                  <p className="font-semibold text-slate-600">Requisitos da Senha:</p>
                  <ul className="list-disc list-inside space-y-0.5">
                    <li>No mínimo 8 caracteres</li>
                    <li>Conter pelo menos uma letra</li>
                    <li>Conter pelo menos um número</li>
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                    <KeyRound size={12} /> Nova Senha
                  </label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    required
                    className="bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-300 focus-visible:ring-[var(--st-primary)]/30 focus-visible:border-[var(--st-primary)]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                    <KeyRound size={12} /> Confirmar Senha
                  </label>
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita a nova senha"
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
                    'Salvar Nova Senha'
                  )}
                </Button>
              </form>
            ) : (
              <div className="space-y-6 py-4 text-center">
                <div className="mx-auto w-12 h-12 rounded-xl flex items-center justify-center bg-emerald-100">
                  <CheckCircle2 className="text-emerald-600" size={24} />
                </div>
                <div className="space-y-2">
                  <h4 className="text-lg font-semibold text-slate-800">Senha Alterada!</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                    Sua senha foi redefinida com sucesso. Você já pode fazer login utilizando sua nova senha.
                  </p>
                </div>
                <Button
                  onClick={onNavigateToLogin}
                  variant="teal"
                  className="w-full h-11 text-sm font-semibold"
                >
                  Ir para o Login
                </Button>
              </div>
            )}

            {!success && (
              <div className="pt-4 text-center">
                <button
                  onClick={onNavigateToLogin}
                  className="inline-flex items-center gap-2 text-xs font-medium transition-colors hover:underline"
                  style={{ color: 'var(--st-primary)' }}
                >
                  <ArrowLeft size={14} /> Cancelar e Voltar
                </button>
              </div>
            )}
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-400 mt-6">
          © {new Date().getFullYear()} SmileTech · Todos os direitos reservados
        </p>
      </div>
    </div>
  );
}
