import { useState } from 'react';
import type { FormEvent } from 'react';
import { 
  ShieldAlert, 
  Mail, 
  ArrowLeft, 
  RefreshCw,
  CheckCircle,
  Bug
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface ForgotPasswordProps {
  apiUrl: string;
  onNavigateToLogin: () => void;
  onNavigateToResetPassword: (token: string) => void;
}

export function ForgotPassword({ apiUrl, onNavigateToLogin, onNavigateToResetPassword }: ForgotPasswordProps) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg(null);
    setDevToken(null);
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
        if (data.dev_recovery_token) {
          setDevToken(data.dev_recovery_token);
        }
      } else {
        setErrorMsg(data.message || 'Erro ao processar recuperação de senha.');
      }
    } catch (err) {
      setErrorMsg('Falha ao conectar com o servidor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md space-y-6 animate-fade-in">
      <Card className="bg-zinc-900/60 border-zinc-800 backdrop-blur-md shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-teal-500 to-cyan-500" />
        
        <CardHeader className="text-center pt-8 pb-6">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center mb-3">
            <ShieldAlert className="text-teal-400" size={24} />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-white">
            Recuperar Senha
          </CardTitle>
          <CardDescription className="text-zinc-400 text-sm mt-1">
            Informe seu e-mail para receber as instruções.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {!successMsg ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5 relative">
                <label className="text-xs text-zinc-400 font-medium flex items-center gap-1">
                  <Mail size={12} /> E-mail cadastrado
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seuemail@smiletech.com"
                  required
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-200 placeholder:text-zinc-600 focus-visible:ring-teal-500 focus-visible:border-teal-500"
                />
              </div>

              {errorMsg && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-xs">
                  {errorMsg}
                </div>
              )}

              <Button 
                type="submit" 
                className="w-full bg-teal-600 hover:bg-teal-500 text-white font-medium"
                disabled={loading}
              >
                {loading ? (
                  <RefreshCw className="animate-spin mr-2" size={16} />
                ) : (
                  'Enviar instruções'
                )}
              </Button>
            </form>
          ) : (
            <div className="space-y-6 py-4">
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-zinc-300 text-xs space-y-3 leading-relaxed">
                <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
                  <CheckCircle size={18} />
                  <span>Solicitação Enviada!</span>
                </div>
                <p>{successMsg}</p>
              </div>

              {devToken && (
                <div className="p-4 bg-teal-500/5 border border-teal-500/10 rounded-xl space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-teal-400">
                    <Bug size={14} />
                    <span>Ambiente de Testes (Simulador de Email)</span>
                  </div>
                  <p className="text-[10px] text-zinc-400 leading-normal">
                    Como estamos offline, a API interceptou e gerou o token abaixo. Clique para redefinir a senha imediatamente:
                  </p>
                  <Button
                    onClick={() => onNavigateToResetPassword(devToken)}
                    className="w-full bg-teal-950/80 hover:bg-teal-900 border border-teal-500/30 text-teal-300 text-xs"
                    size="sm"
                  >
                    Redefinir Senha Usando Token
                  </Button>
                  <div className="text-[9px] font-mono text-center text-zinc-600 select-all truncate">
                    Token: {devToken}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="pt-2 text-center">
            <button
              onClick={onNavigateToLogin}
              className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white transition-colors"
            >
              <ArrowLeft size={14} /> Voltar para o Login
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
