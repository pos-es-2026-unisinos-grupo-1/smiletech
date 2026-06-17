import { useState } from 'react';
import { 
  Shield, 
  Activity, 
  CheckCircle,
  User as UserIcon,
  LogOut,
  FileText
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface DashboardProps {
  apiUrl: string;
  user: Record<string, unknown>;
  token: string;
  onLogout: () => void;
}

export function Dashboard({ apiUrl, user, token, onLogout }: DashboardProps) {
  const [apiResult, setApiResult] = useState<unknown>(null);
  const [apiLoading, setApiLoading] = useState(false);
  const [customApiUrl, setCustomApiUrl] = useState(apiUrl);

  // Acessa rota protegida no backend (/auth/me)
  const testProtectedRoute = async () => {
    setApiLoading(true);
    setApiResult(null);
    try {
      const response = await fetch(`${customApiUrl}/auth/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const status = response.status;
      const data = await response.json();
      setApiResult({
        http_status: status,
        ok: response.ok,
        response_body: data
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      setApiResult({ error: 'Falha de conexão ao enviar requisição.', message: errorMessage });
    } finally {
      setApiLoading(false);
    }
  };

  return (
    <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-8 items-start animate-fade-in">
      {/* Informações do Usuário & Logout */}
      <div className="space-y-6 md:col-span-1">
        <Card className="bg-zinc-900/60 border-zinc-800 backdrop-blur-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-emerald-500" />
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <UserIcon className="text-emerald-400" size={18} />
              Sessão do Profissional
            </CardTitle>
            <CardDescription>
              Detalhes do usuário logado via JWT.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-zinc-300">
            <div className="p-3 bg-zinc-950/60 rounded border border-zinc-800 space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-zinc-500 text-xs">Profissional:</span>
                <span className="text-zinc-100 font-semibold">{user.name as string}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500 text-xs">E-mail:</span>
                <span className="text-zinc-300 font-mono text-xs">{user.email as string}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500 text-xs">Perfil (Role):</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-500/10 text-teal-400 border border-teal-500/20">
                  {user.role as string}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-500 text-xs">Clínica ID:</span>
                <code className="text-[10px] text-zinc-400 truncate max-w-[130px]" title={user.clinicId as string}>
                  {user.clinicId as string}
                </code>
              </div>
            </div>

            <Button 
              variant="destructive" 
              className="w-full mt-2 bg-red-950/40 hover:bg-red-900/50 border border-red-500/20 text-red-300 flex items-center justify-center gap-2"
              onClick={onLogout}
              disabled={apiLoading}
            >
              <LogOut size={16} />
              Fazer Logout (UC_002)
            </Button>
          </CardContent>
        </Card>

        {/* Informações dos Arquivos de Especificação */}
        <Card className="bg-zinc-900/40 border-zinc-800/60 backdrop-blur-sm">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-400">
              <FileText size={14} />
              <span>Artefatos de Requisitos</span>
            </div>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Você pode ler a especificação técnica dos requisitos e o roteiro detalhado de testes de aceitação em:
            </p>
            <ul className="text-[10px] font-mono text-zinc-500 space-y-1">
              <li>docs/prd.md</li>
              <li>ADR/003-arquitetura-autenticacao...</li>
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Testador de API Protegida */}
      <div className="md:col-span-2 space-y-6">
        <Card className="bg-zinc-900/60 border-zinc-800 backdrop-blur-sm h-full flex flex-col">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Shield className="text-teal-400" size={18} />
              Auditoria e Validação de Rota Protegida
            </CardTitle>
            <CardDescription>
              Testa se o token JWT armazenado localmente é aceito e decodificado pelo backend.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 flex-grow">
            <div className="space-y-2">
              <label className="text-xs text-zinc-400 block font-medium">URL da API:</label>
              <Input 
                value={customApiUrl} 
                onChange={(e) => setCustomApiUrl(e.target.value)} 
                className="bg-zinc-950 border-zinc-800 text-zinc-200"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs text-zinc-400 block font-medium">Token JWT Atual (Bearer Token):</label>
              <textarea 
                value={token}
                readOnly
                className="w-full h-20 bg-zinc-950 border border-zinc-800 rounded p-2 text-xs font-mono text-teal-400 focus:outline-none select-all resize-none cursor-pointer"
                title="Clique duas vezes para selecionar o token completo"
              />
            </div>

            <Button 
              onClick={testProtectedRoute}
              disabled={apiLoading || !token}
              className="w-full bg-teal-600 hover:bg-teal-500 text-white font-medium"
            >
              {apiLoading ? <Activity className="animate-spin mr-2" size={16} /> : <CheckCircle size={16} className="mr-2" />}
              Enviar requisição (GET /auth/me)
            </Button>

            {apiResult !== null && (
              <div className="space-y-2 mt-4 animate-fade-in">
                <label className="text-xs text-zinc-400 block font-medium">Resposta do Servidor:</label>
                <pre className="p-3 bg-zinc-950 rounded border border-zinc-800 text-xs font-mono text-emerald-400 overflow-x-auto max-h-60 leading-relaxed">
                  {JSON.stringify(apiResult, null, 2)}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
