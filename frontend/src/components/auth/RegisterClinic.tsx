import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  Stethoscope,
  Building,
  Mail,
  Phone,
  MapPin,
  User,
  Lock,
  ArrowLeft,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useApi } from '@/contexts/ApiContext';

interface RegisterClinicProps {
  onNavigateToLogin: () => void;
}

export function RegisterClinic({ onNavigateToLogin }: RegisterClinicProps) {
  const { apiUrl } = useApi();

  // Form states
  const [clinicName, setClinicName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [clinicPhone, setClinicPhone] = useState('');
  const [clinicEmail, setClinicEmail] = useState('');
  const [clinicAddress, setClinicAddress] = useState('');

  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    // Validations
    if (password !== confirmPassword) {
      setErrorMsg('As senhas não coincidem.');
      setLoading(false);
      return;
    }

    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setErrorMsg('A senha do administrador deve ter no mínimo 8 caracteres e conter letras e números.');
      setLoading(false);
      return;
    }

    const cleanedCnpj = cnpj.replace(/\D/g, '');
    if (cleanedCnpj.length !== 14) {
      setErrorMsg('O CNPJ deve conter exatamente 14 dígitos.');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${apiUrl}/clinics/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clinicName,
          cnpj: cleanedCnpj,
          clinicPhone,
          clinicEmail,
          clinicAddress,
          adminName,
          adminEmail,
          password,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccessMsg(data.message || 'Clínica registrada com sucesso!');
      } else {
        setErrorMsg(data.message || 'Falha ao registrar clínica.');
      }
    } catch {
      setErrorMsg('Falha ao conectar com o servidor.');
    } finally {
      setLoading(false);
    }
  };

  // CNPJ mask helper
  const handleCnpjChange = (val: string) => {
    const clean = val.replace(/\D/g, '');
    let formatted = clean;
    if (clean.length > 2) formatted = `${clean.slice(0, 2)}.${clean.slice(2)}`;
    if (clean.length > 5) formatted = `${formatted.slice(0, 6)}.${clean.slice(5)}`;
    if (clean.length > 8) formatted = `${formatted.slice(0, 10)}/${clean.slice(8)}`;
    if (clean.length > 12) formatted = `${formatted.slice(0, 15)}-${clean.slice(12, 14)}`;
    setCnpj(formatted.slice(0, 18));
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 py-8" style={{ background: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 50%, #ccfbf1 100%)' }}>
      <div className="w-full max-w-2xl">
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
            <h2 className="text-lg font-semibold text-slate-800">Cadastrar Nova Clínica</h2>
            <p className="text-xs text-slate-400 mt-1">Crie a sua unidade e configure o primeiro acesso administrativo.</p>
          </div>

          <div className="px-8 pb-8 pt-4">
            {!successMsg ? (
              <form onSubmit={handleSubmit} className="space-y-6">
                
                {/* 1. Dados da Clínica */}
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-[var(--st-primary)] uppercase tracking-wider border-b pb-1">
                    1. Dados da Clínica
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Clinic Name */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                        <Building size={12} /> Razão Social / Nome Fantasia *
                      </label>
                      <Input
                        type="text"
                        value={clinicName}
                        onChange={(e) => setClinicName(e.target.value)}
                        placeholder="Ex: Consultório Sorriso"
                        required
                        className="bg-slate-50 border-slate-200 text-slate-800 focus-visible:ring-[var(--st-primary)]/30"
                      />
                    </div>

                    {/* CNPJ */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                        <FileText size={12} /> CNPJ *
                      </label>
                      <Input
                        type="text"
                        value={cnpj}
                        onChange={(e) => handleCnpjChange(e.target.value)}
                        placeholder="00.000.000/0000-00"
                        required
                        className="bg-slate-50 border-slate-200 text-slate-800 focus-visible:ring-[var(--st-primary)]/30 font-mono text-sm"
                      />
                    </div>

                    {/* Phone */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                        <Phone size={12} /> Telefone / WhatsApp
                      </label>
                      <Input
                        type="text"
                        value={clinicPhone}
                        onChange={(e) => setClinicPhone(e.target.value)}
                        placeholder="(51) 99999-9999"
                        className="bg-slate-50 border-slate-200 text-slate-800 focus-visible:ring-[var(--st-primary)]/30"
                      />
                    </div>

                    {/* Email */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                        <Mail size={12} /> E-mail de Contato
                      </label>
                      <Input
                        type="email"
                        value={clinicEmail}
                        onChange={(e) => setClinicEmail(e.target.value)}
                        placeholder="contato@clinica.com"
                        className="bg-slate-50 border-slate-200 text-slate-800 focus-visible:ring-[var(--st-primary)]/30"
                      />
                    </div>
                  </div>

                  {/* Address */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                      <MapPin size={12} /> Endereço Completo
                    </label>
                    <Input
                      type="text"
                      value={clinicAddress}
                      onChange={(e) => setClinicAddress(e.target.value)}
                      placeholder="Rua, número, complemento, cidade e estado"
                      className="bg-slate-50 border-slate-200 text-slate-800 focus-visible:ring-[var(--st-primary)]/30"
                    />
                  </div>
                </div>

                {/* 2. Dados do Administrador */}
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-[var(--st-primary)] uppercase tracking-wider border-b pb-1">
                    2. Conta do Administrador
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Admin Name */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                        <User size={12} /> Nome Completo *
                      </label>
                      <Input
                        type="text"
                        value={adminName}
                        onChange={(e) => setAdminName(e.target.value)}
                        placeholder="Ex: Dr. Marcelo"
                        required
                        className="bg-slate-50 border-slate-200 text-slate-800 focus-visible:ring-[var(--st-primary)]/30"
                      />
                    </div>

                    {/* Admin Email */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                        <Mail size={12} /> E-mail de Acesso *
                      </label>
                      <Input
                        type="email"
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        placeholder="admin@clinica.com"
                        required
                        className="bg-slate-50 border-slate-200 text-slate-800 focus-visible:ring-[var(--st-primary)]/30"
                      />
                    </div>

                    {/* Password */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                        <Lock size={12} /> Senha de Acesso *
                      </label>
                      <Input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Mínimo 8 caracteres (letras e números)"
                        required
                        className="bg-slate-50 border-slate-200 text-slate-800 focus-visible:ring-[var(--st-primary)]/30"
                      />
                    </div>

                    {/* Confirm Password */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                        <Lock size={12} /> Confirmar Senha *
                      </label>
                      <Input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repita a senha de acesso"
                        required
                        className="bg-slate-50 border-slate-200 text-slate-800 focus-visible:ring-[var(--st-primary)]/30"
                      />
                    </div>
                  </div>
                </div>

                {errorMsg && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs flex items-center gap-2">
                    <AlertCircle size={14} className="shrink-0" />
                    <span>{errorMsg}</span>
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
                    'Cadastrar Clínica e Administrador'
                  )}
                </Button>
              </form>
            ) : (
              <div className="space-y-6 py-4 text-center">
                <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-lg text-sm space-y-3 flex flex-col items-center">
                  <CheckCircle size={32} className="text-emerald-600" />
                  <div className="text-emerald-800 font-semibold text-base">Registro Concluído!</div>
                  <p className="text-emerald-600 text-xs leading-relaxed max-w-sm">
                    {successMsg}. A sua clínica está cadastrada e você já pode acessar o sistema com seu e-mail e senha.
                  </p>
                </div>
                <Button variant="teal" onClick={onNavigateToLogin} className="w-full h-11 text-sm font-semibold">
                  Acessar o Painel agora
                </Button>
              </div>
            )}

            <div className="pt-6 text-center border-t border-slate-100 mt-6">
              <button
                onClick={onNavigateToLogin}
                className="inline-flex items-center gap-2 text-xs font-medium transition-colors hover:underline text-slate-500 hover:text-slate-800"
              >
                <ArrowLeft size={14} /> Já possui uma conta? Entrar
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
