import { useState } from 'react';
import type { FormEvent } from 'react';
import { 
  KeyRound, 
  RefreshCw, 
  AlertCircle, 
  CheckCircle2, 
  LockKeyhole,
  ArrowLeft
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface ResetPasswordProps {
  apiUrl: string;
  token: string;
  onNavigateToLogin: () => void;
}

export function ResetPassword({ apiUrl, token, onNavigateToLogin }: ResetPasswordProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validações básicas no client-side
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
            <LockKeyhole className="text-teal-400" size={24} />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-white">
            Criar Nova Senha
          </CardTitle>
          <CardDescription className="text-zinc-400 text-sm mt-1">
            Escolha uma nova senha forte para sua conta.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {!success ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Box informativo sobre requisitos */}
              <div className="p-3 bg-zinc-950/60 border border-zinc-800/80 rounded-lg text-[10px] text-zinc-400 leading-normal space-y-1">
                <p className="font-semibold text-zinc-300">Requisitos da Senha:</p>
                <ul className="list-disc list-inside space-y-0.5">
                  <li>No mínimo 8 caracteres</li>
                  <li>Conter pelo menos uma letra</li>
                  <li>Conter pelo menos um número</li>
                </ul>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-zinc-400 font-medium flex items-center gap-1">
                  <KeyRound size={12} /> Nova Senha
                </label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  required
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-200 placeholder:text-zinc-600 focus-visible:ring-teal-500 focus-visible:border-teal-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-zinc-400 font-medium flex items-center gap-1">
                  <KeyRound size={12} /> Confirmar Senha
                </label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita a nova senha"
                  required
                  className="bg-zinc-950/80 border-zinc-800 text-zinc-200 placeholder:text-zinc-600 focus-visible:ring-teal-500 focus-visible:border-teal-500"
                />
              </div>

              {errorMsg && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-xs flex gap-2 items-start leading-relaxed">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <div>{errorMsg}</div>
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
                  'Salvar Nova Senha'
                )}
              </Button>
            </form>
          ) : (
            <div className="space-y-6 py-4 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                <CheckCircle2 className="text-emerald-400" size={24} />
              </div>
              
              <div className="space-y-2">
                <h4 className="text-lg font-bold text-zinc-100">Senha Alterada!</h4>
                <p className="text-xs text-zinc-400 max-w-xs mx-auto leading-relaxed">
                  Sua senha foi redefinida com sucesso. Você já pode fazer login utilizando sua nova senha.
                </p>
              </div>

              <Button 
                onClick={onNavigateToLogin}
                className="w-full bg-teal-600 hover:bg-teal-500 text-white"
              >
                Ir para o Login
              </Button>
            </div>
          )}

          {!success && (
            <div className="pt-2 text-center">
              <button
                onClick={onNavigateToLogin}
                className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white transition-colors"
              >
                <ArrowLeft size={14} /> Cancelar e Voltar
              </button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
