import { useState, useEffect } from 'react';
import type { ChangeEvent } from 'react';
import { supabase } from './lib/supabase';
import type { Session } from '@supabase/supabase-js';
import { 
  Shield, 
  Database, 
  Activity, 
  Lock, 
  Unlock, 
  Key, 
  RefreshCw, 
  CheckCircle,
  ExternalLink
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  
  // States for Backend API testing
  const [apiUrl, setApiUrl] = useState(import.meta.env.VITE_API_URL || 'http://localhost:3000/api');
  const [apiToken, setApiToken] = useState('');
  const [apiResult, setApiResult] = useState<unknown>(null);
  const [apiLoading, setApiLoading] = useState(false);
  
  // Real Supabase Connection Check
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
  const supabaseConfigured = !(supabaseUrl.includes('your-project-ref') || supabaseUrl === '');

  useEffect(() => {

    // Get active session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.access_token) {
        setApiToken(session.access_token);
      }
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.access_token) {
        setApiToken(session.access_token);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Helper to generate a Simulated Token from the backend (useful for local offline testing)
  const handleSimulateLogin = async () => {
    setApiLoading(true);
    try {
      // Chama o endpoint de simulação do backend para obter um token assinado de teste
      const response = await fetch(`${apiUrl}/auth/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'dentista.teste@smiletech.com',
          name: 'Dr. Cassio Fiuza',
          role: 'DENTIST'
        })
      });
      const data = await response.json();
      if (data.token) {
        setApiToken(data.token);
        setApiResult({
          message: 'Token simulado gerado com sucesso pelo Backend!',
          payload_decoded_by_backend: data.user,
          simulated_jwt_token: `${data.token.substring(0, 25)}...`
        });
      } else {
        setApiResult({ error: 'Erro ao gerar token simulado. Certifique-se de que o backend está rodando.', details: data });
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      setApiResult({ error: 'Falha de conexão com o backend.', message: errorMessage });
    } finally {
      setApiLoading(false);
    }
  };

  // Test the protected route /auth/me
  const testProtectedRoute = async () => {
    setApiLoading(true);
    setApiResult(null);
    try {
      const response = await fetch(`${apiUrl}/auth/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiToken}`,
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
    <div className="min-h-screen bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(13,148,136,0.15),rgba(255,255,255,0))] text-white font-sans flex flex-col items-center py-10 px-4 md:px-8">
      {/* HEADER */}
      <div className="w-full max-w-5xl flex flex-col items-center text-center mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-400 text-xs font-semibold mb-4 animate-pulse">
          <Activity size={12} />
          BASE DO PROJETO CONFIGURADA
        </div>
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-teal-400 via-cyan-300 to-sky-400 mb-3">
          SmileTech
        </h1>
        <p className="text-gray-400 text-lg max-w-2xl">
          Boilerplate inicial estruturado com NestJS 11, React 19, Tailwind CSS v4, Prisma ORM e Autenticação Supabase (JWT/OAuth).
        </p>
      </div>

      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* LEFT COLUMN: AUTHENTICATION SOURCE */}
        <div className="space-y-8">
          {/* SUPABASE CONFIG CARD */}
          <Card className="bg-zinc-900/50 border-zinc-800 backdrop-blur-sm">
            <CardHeader>
              <div className="flex justify-between items-start">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Database className="text-teal-400" size={20} />
                  Supabase Client
                </CardTitle>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  supabaseConfigured ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                }`}>
                  {supabaseConfigured ? 'CONFIGURADO' : 'PLACEHOLDER'}
                </span>
              </div>
              <CardDescription>
                Status da conexão direta do frontend com o Supabase.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-gray-300">
              <div className="p-3 bg-zinc-950/60 rounded border border-zinc-800 space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-500">URL do Projeto:</span>
                  <code className="text-xs text-teal-300 max-w-[200px] truncate">
                    {import.meta.env.VITE_SUPABASE_URL || 'Não definida'}
                  </code>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Anon Key:</span>
                  <code className="text-xs text-teal-300 max-w-[200px] truncate">
                    {import.meta.env.VITE_SUPABASE_ANON_KEY || 'Não definida'}
                  </code>
                </div>
              </div>

              {!supabaseConfigured && (
                <div className="p-3 bg-amber-500/10 rounded border border-amber-500/20 text-amber-300 text-xs">
                  <strong>Aviso:</strong> O Supabase está com a URL padrão de exemplo. Para usar o fluxo real de OAuth/Email do Supabase, configure as variáveis <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> no arquivo <code>.env</code>.
                </div>
              )}

              {loading ? (
                <div className="flex items-center gap-2 text-gray-400 justify-center py-2">
                  <RefreshCw className="animate-spin" size={16} /> Checking session...
                </div>
              ) : session ? (
                <div className="p-3 bg-emerald-500/10 rounded border border-emerald-500/20 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-400 font-medium">
                    <Unlock size={16} /> Sessão Ativa (Supabase Auth)
                  </div>
                  <div className="text-xs text-gray-400 space-y-1">
                    <p>Email: <span className="text-gray-200">{session.user.email}</span></p>
                    <p>ID: <span className="text-gray-200">{session.user.id}</span></p>
                  </div>
                  <Button 
                    variant="destructive" 
                    className="w-full mt-2 bg-red-950/40 hover:bg-red-900/50 border border-red-500/20 text-red-300"
                    onClick={() => supabase.auth.signOut()}
                  >
                    Fazer Logout (Supabase)
                  </Button>
                </div>
              ) : (
                <div className="p-3 bg-zinc-950/60 rounded border border-zinc-800 space-y-3">
                  <div className="flex items-center gap-2 text-zinc-400 font-medium">
                    <Lock size={16} /> Nenhuma sessão ativa no frontend
                  </div>
                  <p className="text-xs text-gray-400">
                    Você pode conectar com seu Supabase ou usar o simulador abaixo para autenticação local offline.
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    <Button 
                      variant="outline" 
                      disabled={!supabaseConfigured}
                      onClick={() => supabase.auth.signInWithOAuth({ provider: 'google' })}
                      className="border-zinc-800 hover:bg-zinc-800 text-gray-200"
                    >
                      <ExternalLink size={14} className="mr-2" /> Entrar com Google (OAuth)
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* LOCAL SIMULATOR */}
          <Card className="bg-zinc-900/50 border-zinc-800 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-xl flex items-center gap-2">
                <Key className="text-cyan-400" size={20} />
                Simulador de Autenticação Local
              </CardTitle>
              <CardDescription>
                Gere um token JWT de teste assinado pelo backend local sem precisar de conexão com o Supabase.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-gray-400">
                O backend fornecerá um JWT assinado com a chave <code>SUPABASE_JWT_SECRET</code> configurada localmente. O token simulado é estruturado de forma idêntica ao token emitido pelo Supabase real.
              </p>
              <Button 
                onClick={handleSimulateLogin} 
                className="w-full bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 border border-teal-500/20"
                disabled={apiLoading}
              >
                {apiLoading ? <RefreshCw className="animate-spin mr-2" size={16} /> : <Unlock size={16} className="mr-2" />}
                Simular Login & Obter Token
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: BACKEND API CONNECTION TESTER */}
        <div className="space-y-8">
          <Card className="bg-zinc-900/50 border-zinc-800 backdrop-blur-sm h-full flex flex-col">
            <CardHeader>
              <CardTitle className="text-xl flex items-center gap-2">
                <Shield className="text-teal-400" size={20} />
                Testador de API (Backend NestJS)
              </CardTitle>
              <CardDescription>
                Submeta o token JWT de autenticação para o endpoint protegido no backend.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 flex-grow">
              <div className="space-y-2">
                <label className="text-xs text-gray-400 block font-medium">URL da API do Backend:</label>
                <Input 
                  value={apiUrl} 
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setApiUrl(e.target.value)} 
                  className="bg-zinc-950 border-zinc-800 text-gray-200"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs text-gray-400 block font-medium">Token JWT (Bearer Token):</label>
                <textarea 
                  value={apiToken}
                  onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setApiToken(e.target.value)}
                  placeholder="Cole um token JWT ou use o botão 'Simular Login' ao lado para gerar um"
                  className="w-full h-24 bg-zinc-950 border border-zinc-800 rounded p-2 text-xs font-mono text-teal-300 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <Button 
                onClick={testProtectedRoute}
                disabled={apiLoading || !apiToken}
                className="w-full bg-teal-600 hover:bg-teal-500 text-white font-medium"
              >
                {apiLoading ? <RefreshCw className="animate-spin mr-2" size={16} /> : <CheckCircle size={16} className="mr-2" />}
                Enviar GET para /auth/me
              </Button>

              {!!apiResult && (
                <div className="space-y-2 mt-4">
                  <label className="text-xs text-gray-400 block font-medium">Resultado da Requisição:</label>
                  <pre className="p-3 bg-zinc-950 rounded border border-zinc-800 text-xs font-mono text-emerald-400 overflow-x-auto max-h-60">
                    {JSON.stringify(apiResult, null, 2)}
                  </pre>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* SYSTEM CHECKLISTFOOTER */}
      <div className="w-full max-w-5xl mt-12 p-6 bg-zinc-900/30 border border-zinc-800 rounded-xl backdrop-blur-sm">
        <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-teal-300">
          <CheckCircle size={18} />
          Checklist Estrutural da Aplicação
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-400">
          <div className="p-3 bg-zinc-950/40 rounded border border-zinc-800 space-y-2">
            <span className="font-semibold text-gray-200">1. Infraestrutura</span>
            <ul className="space-y-1 list-disc list-inside">
              <li className="text-emerald-400">docker-compose.yml</li>
              <li className="text-emerald-400">.env.example & .env</li>
            </ul>
          </div>
          <div className="p-3 bg-zinc-950/40 rounded border border-zinc-800 space-y-2">
            <span className="font-semibold text-gray-200">2. Backend (NestJS)</span>
            <ul className="space-y-1 list-disc list-inside">
              <li className="text-emerald-400">Prisma Module & Client</li>
              <li className="text-emerald-400">Supabase Passport Strategy</li>
              <li className="text-emerald-400">Custom Auth Guard</li>
            </ul>
          </div>
          <div className="p-3 bg-zinc-950/40 rounded border border-zinc-800 space-y-2">
            <span className="font-semibold text-gray-200">3. Frontend (React 19)</span>
            <ul className="space-y-1 list-disc list-inside">
              <li className="text-emerald-400">Tailwind CSS v4 Integration</li>
              <li className="text-emerald-400">ShadCN UI setup</li>
              <li className="text-emerald-400">Supabase Auth Listener</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
