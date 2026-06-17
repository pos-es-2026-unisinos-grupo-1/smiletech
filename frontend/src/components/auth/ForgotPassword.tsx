import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  Stethoscope,
  Mail,
  ArrowLeft,
  RefreshCw,
  CheckCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useApi } from '@/contexts/ApiContext';

interface ForgotPasswordProps {
  onNavigateToLogin: () => void;
}

export function ForgotPassword({ onNavigateToLogin }: ForgotPasswordProps) {
  const { apiUrl } = useApi();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      const response = await fetch(`${apiUrl}/auth/recover-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccessMsg(data.message);
      } else {
        setErrorMsg(data.message || 'Erro ao processar recuperação de senha.');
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
            <h2 className="text-lg font-semibold text-slate-800">Recuperar Senha</h2>
            <p className="text-xs text-slate-400 mt-1">Informe seu e-mail para receber as instruções.</p>
          </div>

          <div className="px-8 pb-8 pt-4">
            {!successMsg ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                    <Mail size={12} /> E-mail cadastrado
                  </label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seuemail@smiletech.com"
                    required
                    className="bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-300 focus-visible:ring-[var(--st-primary)]/30 focus-visible:border-[var(--st-primary)]"
                  />
                </div>

                {errorMsg && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs">
                    {errorMsg}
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
                    'Enviar instruções'
                  )}
                </Button>
              </form>
            ) : (
              <div className="space-y-6 py-4">
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-sm space-y-2">
                  <div className="flex items-center gap-2 text-emerald-700 font-semibold">
                    <CheckCircle size={16} />
                    <span>Solicitação Enviada!</span>
                  </div>
                  <p className="text-emerald-600 text-xs leading-relaxed">{successMsg}</p>
                </div>
              </div>
            )}

            <div className="pt-4 text-center">
              <button
                onClick={onNavigateToLogin}
                className="inline-flex items-center gap-2 text-xs font-medium transition-colors hover:underline"
                style={{ color: 'var(--st-primary)' }}
              >
                <ArrowLeft size={14} /> Voltar para o Login
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-400 mt-6">
          © {new Date().getFullYear()} SmileTech · Todos os direitos reservados
        </p>
      </div>
    </div>
  );
}
