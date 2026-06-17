import { useState } from 'react';
import type { FormEvent } from 'react';
import { 
  Shield, 
  Unlock, 
  Mail, 
  KeyRound, 
  RefreshCw, 
  AlertCircle,
  Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface LoginProps {
  apiUrl: string;
  onLoginSuccess: (token: string, user: Record<string, unknown>) => void;
  onNavigateToForgotPassword: () => void;
}

export function Login({ apiUrl, onLoginSuccess, onNavigateToForgotPassword }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);

  // Manipulador de login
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
        // Tratar erros do backend
        const msg = data.message || 'Falha na autenticação';
        setErrorMsg(msg);
        
        // Se for erro de credenciais inválidas, conta tentativas locais para feedback
        if (data.error === 'InvalidCredentials') {
          setAttempts(prev => prev + 1);
        }
      }
    } catch (err) {
      setErrorMsg('Erro ao conectar com o servidor. Verifique se o backend está rodando.');
    } finally {
      setLoading(false);
    }
  };

  // Preenche cenários de teste rapidamente
  const handlePreFill = (scenario: string) => {
    setErrorMsg(null);
    switch (scenario) {
      case 'dentista':
        setEmail('dentista@smiletech.com');
        setPassword('Senha123');
        break;
      case 'recepcao':
        setEmail('recepcao@smiletech.com');
        setPassword('Senha123');
        break;
      case 'admin':
        setEmail('admin@smiletech.com');
        setPassword('Senha123');
        break;
      case 'inativo':
        setEmail('inativo@smiletech.com');
        setPassword('Senha123');
        break;
      case 'errada':
        setEmail('dentista@smiletech.com');
        setPassword('SenhaIncorreta');
        break;
      default:
        break;
    }
  };

  return (
    <div className="w-full max-w-md space-y-6">
      <Card className="bg-zinc-900/60 border-zinc-800 backdrop-blur-md shadow-2xl relative overflow-hidden">
        {/* Barra de brilho sutil no topo do card */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-teal-500 via-cyan-500 to-sky-500" />
        
        <CardHeader className="text-center pt-8 pb-6">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center mb-3">
            <Shield className="text-teal-400" size={24} />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-white">
            Acessar SmileTech
          </CardTitle>
          <CardDescription className="text-zinc-400 text-sm mt-1">
            Entre com suas credenciais de acesso local.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5 relative">
              <label className="text-xs text-zinc-400 font-medium flex items-center gap-1">
                <Mail size={12} /> E-mail profissional
              </label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="exemplo@smiletech.com"
                required
                className="bg-zinc-950/80 border-zinc-800 text-zinc-200 placeholder:text-zinc-600 focus-visible:ring-teal-500 focus-visible:border-teal-500"
              />
            </div>

            <div className="space-y-1.5 relative">
              <div className="flex justify-between items-center">
                <label className="text-xs text-zinc-400 font-medium flex items-center gap-1">
                  <KeyRound size={12} /> Senha
                </label>
                <button
                  type="button"
                  onClick={onNavigateToForgotPassword}
                  className="text-xs text-teal-400 hover:text-teal-300 font-medium transition-colors"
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
                className="bg-zinc-950/80 border-zinc-800 text-zinc-200 placeholder:text-zinc-600 focus-visible:ring-teal-500 focus-visible:border-teal-500"
              />
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-xs flex gap-2 items-start leading-relaxed animate-shake">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <div>{errorMsg}</div>
              </div>
            )}

            <Button 
              type="submit" 
              className="w-full bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 text-white font-medium shadow-lg hover:shadow-teal-500/10 transition-all duration-300"
              disabled={loading}
            >
              {loading ? (
                <RefreshCw className="animate-spin mr-2" size={16} />
              ) : (
                <Unlock size={16} className="mr-2" />
              )}
              Entrar no Sistema
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Painel de Cenários de Teste Rápido */}
      <Card className="bg-zinc-900/40 border-zinc-800/60 backdrop-blur-sm">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-400">
            <Sparkles size={14} />
            <span>Cenários de Teste de Aceitação (Mock)</span>
          </div>
          <p className="text-[11px] text-zinc-400">
            Selecione um cenário abaixo para preencher os dados correspondentes e testar os fluxos do PRD:
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => handlePreFill('dentista')}
              className="py-1.5 px-2 bg-zinc-950 hover:bg-zinc-800 text-zinc-300 rounded text-left border border-zinc-800 transition-colors"
            >
              👩‍⚕️ Dentista (Ativo)
            </button>
            <button
              onClick={() => handlePreFill('recepcao')}
              className="py-1.5 px-2 bg-zinc-950 hover:bg-zinc-800 text-zinc-300 rounded text-left border border-zinc-800 transition-colors"
            >
              📞 Recepcionista
            </button>
            <button
              onClick={() => handlePreFill('admin')}
              className="py-1.5 px-2 bg-zinc-950 hover:bg-zinc-800 text-zinc-300 rounded text-left border border-zinc-800 transition-colors"
            >
              🔑 Administrador
            </button>
            <button
              onClick={() => handlePreFill('inativo')}
              className="py-1.5 px-2 bg-zinc-950 hover:bg-zinc-800 text-zinc-300 rounded text-left border border-zinc-800 transition-colors text-amber-400/90"
            >
              🚫 Usuário Inativo
            </button>
            <button
              onClick={() => handlePreFill('errada')}
              className="py-1.5 px-2 bg-zinc-950 hover:bg-zinc-800 text-zinc-300 rounded text-left border border-zinc-800 transition-colors text-red-400/90 col-span-2"
            >
              ⚠️ Preencher Senha Incorreta (Erre 5x para bloquear)
            </button>
          </div>
          {attempts > 0 && (
            <div className="text-[10px] text-right text-zinc-500">
              Tentativas incorretas acumuladas: <span className="text-red-400 font-bold">{attempts} / 5</span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
