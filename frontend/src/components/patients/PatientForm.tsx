import React, { useState, useEffect } from 'react';
import { useNavigate } from '@tanstack/react-router';
import {
  UserPlus,
  Loader2,
  AlertCircle,
  Check,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApi } from '@/contexts/ApiContext';

// Algoritmo de validação de CPF no frontend
function validateCpf(cpf: string): boolean {
  if (!cpf) return false;
  const clean = cpf.replace(/[^\d]/g, '');
  if (clean.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(clean)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(clean.charAt(i)) * (10 - i);
  let rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(clean.charAt(9))) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(clean.charAt(i)) * (11 - i);
  rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(clean.charAt(10))) return false;

  return true;
}

interface PatientData {
  id?: string;
  name: string;
  email: string | null;
  phone: string | null;
  cpf: string | null;
  birthDate: string | null;
  cep?: string | null;
  street?: string | null;
  number?: string | null;
  complement?: string | null;
  neighborhood?: string | null;
  city?: string | null;
  state?: string | null;
}

// Função auxiliar de formatação de CPF
const formatCpfString = (value: string) => {
  const clean = value.replace(/[^\d]/g, '');
  if (clean.length <= 3) return clean;
  if (clean.length <= 6) return `${clean.substring(0, 3)}.${clean.substring(3)}`;
  if (clean.length <= 9) return `${clean.substring(0, 3)}.${clean.substring(3, 6)}.${clean.substring(6)}`;
  return `${clean.substring(0, 3)}.${clean.substring(3, 6)}.${clean.substring(6, 9)}-${clean.substring(9, 11)}`;
};

// Função auxiliar de formatação de Telefone
const formatPhoneString = (value: string) => {
  const clean = value.replace(/[^\d]/g, '');
  if (clean.length <= 2) return clean;
  if (clean.length <= 6) return `(${clean.substring(0, 2)}) ${clean.substring(2)}`;
  if (clean.length <= 10) return `(${clean.substring(0, 2)}) ${clean.substring(2, 6)}-${clean.substring(6)}`;
  return `(${clean.substring(0, 2)}) ${clean.substring(2, 7)}-${clean.substring(7, 11)}`;
};

// Função auxiliar de formatação de CEP (99999-999)
const formatCepString = (value: string) => {
  const clean = value.replace(/[^\d]/g, '');
  if (clean.length <= 5) return clean;
  return `${clean.substring(0, 5)}-${clean.substring(5, 8)}`;
};

interface PatientFormProps {
  patientData?: PatientData; // Se fornecido, entra em modo de edição
  onSuccess?: (updatedPatient: PatientData) => void;
  onCancel?: () => void; // Ação para quando renderizado em modal
}

export function PatientForm({ patientData, onSuccess, onCancel }: PatientFormProps) {
  const { apiUrl } = useApi();
  const navigate = useNavigate();
  const isEditMode = !!patientData;

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    cpf: '',
    birthDate: '',
    cep: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
  });

  const [cpfError, setCpfError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);

  // Inicializar formulário em modo edição
  useEffect(() => {
    if (patientData) {
      const formattedBirthDate = patientData.birthDate
        ? new Date(patientData.birthDate).toISOString().substring(0, 10)
        : '';

      const updatedData = {
        name: patientData.name || '',
        email: patientData.email || '',
        phone: formatPhoneString(patientData.phone || ''),
        cpf: formatCpfString(patientData.cpf || ''),
        birthDate: formattedBirthDate,
        cep: formatCepString(patientData.cep || ''),
        street: patientData.street || '',
        number: patientData.number || '',
        complement: patientData.complement || '',
        neighborhood: patientData.neighborhood || '',
        city: patientData.city || '',
        state: patientData.state || '',
      };

      const timer = setTimeout(() => {
        setFormData(updatedData);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [patientData]);

  const handleCpfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    const formatted = formatCpfString(rawValue);
    setFormData((prev) => ({ ...prev, cpf: formatted }));

    const clean = formatted.replace(/[^\d]/g, '');
    if (clean && !validateCpf(clean)) {
      setCpfError('CPF inválido.');
    } else {
      setCpfError(null);
    }
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneString(e.target.value);
    setFormData((prev) => ({ ...prev, phone: formatted }));
  };

  // Handler de alteração e consulta ao CEP
  const handleCepChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCepString(e.target.value);
    setFormData((prev) => ({ ...prev, cep: formatted }));

    const clean = formatted.replace(/[^\d]/g, '');
    if (clean.length === 8) {
      setCepLoading(true);
      try {
        const response = await fetch(`https://opencep.com/v1/${clean}`);
        if (response.ok) {
          const data = await response.json();
          setFormData((prev) => ({
            ...prev,
            street: data.logradouro || prev.street,
            neighborhood: data.bairro || prev.neighborhood,
            city: data.localidade || prev.city,
            state: data.uf || prev.state,
          }));
        }
      } catch (err) {
        console.error('Erro ao consultar CEP no OpenCEP:', err);
      } finally {
        setCepLoading(false);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Validar CPF se preenchido
    const cleanCpf = formData.cpf.replace(/[^\d]/g, '');
    if (cleanCpf && !validateCpf(cleanCpf)) {
      setCpfError('CPF inválido.');
      setError('Por favor, corrija os erros de validação.');
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('smiletech_token');
      const payload = {
        name: formData.name,
        email: formData.email || null,
        phone: formData.phone.replace(/[^\d]/g, '') || null,
        cpf: cleanCpf || null,
        birthDate: formData.birthDate || null,
        cep: formData.cep.replace(/[^\d]/g, '') || null,
        street: formData.street || null,
        number: formData.number || null,
        complement: formData.complement || null,
        neighborhood: formData.neighborhood || null,
        city: formData.city || null,
        state: formData.state || null,
      };

      const url = isEditMode
        ? `${apiUrl}/patients/${patientData!.id}`
        : `${apiUrl}/patients`;

      const method = isEditMode ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Falha ao salvar paciente.');
      }

      setSuccess(isEditMode ? 'Dados atualizados com sucesso!' : 'Paciente cadastrado com sucesso!');

      if (onSuccess) {
        onSuccess(result);
      } else if (!isEditMode) {
        setTimeout(() => {
          navigate({ to: '/patients' });
        }, 1000);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao processar requisição.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const formFieldsMarkup = (
    <>
      {/* SEÇÃO 1: DADOS PESSOAIS */}
      <div className="space-y-4">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider opacity-60">
          <span>Identificação do Paciente</span>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold opacity-70">Nome Completo *</label>
          <input
            type="text"
            required
            placeholder="Ex: Maria das Dores"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
            style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold opacity-70">CPF</label>
            <input
              type="text"
              placeholder="000.000.000-00"
              value={formData.cpf}
              onChange={handleCpfChange}
              maxLength={14}
              className={`w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 ${
                cpfError
                  ? 'border-red-400 focus:ring-red-400/20'
                  : 'focus:ring-[var(--st-primary)]/30'
              }`}
              style={{ borderColor: cpfError ? undefined : 'var(--st-card-border)', color: 'var(--st-header-color)' }}
            />
            {cpfError && <p className="text-[11px] text-red-500">{cpfError}</p>}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold opacity-70">Data de Nascimento</label>
            <input
              type="date"
              value={formData.birthDate}
              onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
              style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold opacity-70">Telefone</label>
            <input
              type="text"
              placeholder="(00) 00000-0000"
              value={formData.phone}
              onChange={handlePhoneChange}
              maxLength={15}
              className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
              style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold opacity-70">E-mail</label>
            <input
              type="email"
              placeholder="paciente@provedor.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
              style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
            />
          </div>
        </div>
      </div>

      {/* SEÇÃO 2: ENDEREÇO COM AUTO-COMPLETE CEP */}
      <div className="space-y-4 pt-4 border-t" style={{ borderColor: 'var(--st-card-border)' }}>
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider opacity-60">
          <MapPin size={14} className="opacity-70" />
          <span>Endereço Residencial</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold opacity-70 flex items-center justify-between">
              <span>CEP</span>
              {cepLoading && <Loader2 className="animate-spin text-[var(--st-primary)]" size={12} />}
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="00000-000"
                value={formData.cep}
                onChange={handleCepChange}
                maxLength={9}
                className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
              />
              {formData.cep.replace(/[^\d]/g, '').length === 8 && !cepLoading && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center" title="Auto-completado!">
                  <Sparkles size={12} className="text-emerald-500 animate-pulse" />
                </span>
              )}
            </div>
          </div>

          <div className="sm:col-span-2 space-y-1">
            <label className="text-xs font-semibold opacity-70">Logradouro / Rua</label>
            <input
              type="text"
              placeholder="Rua, Avenida, etc."
              value={formData.street}
              onChange={(e) => setFormData({ ...formData, street: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
              style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold opacity-70">Número</label>
            <input
              type="text"
              placeholder="123"
              value={formData.number}
              onChange={(e) => setFormData({ ...formData, number: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
              style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
            />
          </div>

          <div className="sm:col-span-2 space-y-1">
            <label className="text-xs font-semibold opacity-70">Complemento</label>
            <input
              type="text"
              placeholder="Apto 45, Bloco B"
              value={formData.complement}
              onChange={(e) => setFormData({ ...formData, complement: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
              style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold opacity-70">Bairro</label>
            <input
              type="text"
              placeholder="Centro"
              value={formData.neighborhood}
              onChange={(e) => setFormData({ ...formData, neighborhood: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
              style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold opacity-70">Cidade</label>
            <input
              type="text"
              placeholder="São Paulo"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
              style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold opacity-70">UF / Estado</label>
            <input
              type="text"
              placeholder="SP"
              maxLength={2}
              value={formData.state}
              onChange={(e) => setFormData({ ...formData, state: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30 font-bold"
              style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
            />
          </div>
        </div>
      </div>
    </>
  );

  // Modo Edição Inline (Aba do Prontuário)
  if (isEditMode) {
    return (
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold tracking-tight" style={{ color: 'var(--st-header-color)' }}>
            Dados Cadastrais & Endereço
          </h3>
          <p className="text-sm opacity-50">Altere as informações cadastrais e o endereço do paciente.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 max-w-xl">
          {success && (
            <div className="flex items-center gap-2 p-3 text-xs bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-md dark:bg-emerald-950/20 dark:border-emerald-800 dark:text-emerald-300">
              <Check size={16} className="shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 p-3 text-xs bg-red-50 border border-red-200 text-red-700 rounded-md dark:bg-red-950/20 dark:border-red-800 dark:text-red-300">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {formFieldsMarkup}

          <div className="pt-4 flex justify-end gap-2">
            <Button type="submit" variant="teal" disabled={loading}>
              {loading ? (
                <span className="flex items-center gap-1">
                  <Loader2 className="animate-spin" size={14} />
                  Salvando...
                </span>
              ) : (
                'Salvar Alterações'
              )}
            </Button>
          </div>
        </form>
      </div>
    );
  }

  // Modo Criação (Renderizado no Modal do PatientList)
  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-6">
        {success && (
          <div className="flex items-center gap-2 p-3 text-xs bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-md dark:bg-emerald-950/20 dark:border-emerald-800 dark:text-emerald-300">
            <Check size={16} className="shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 p-3 text-xs bg-red-50 border border-red-200 text-red-700 rounded-md dark:bg-red-950/20 dark:border-red-800 dark:text-red-300">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {formFieldsMarkup}

        <div className="border-t pt-4 mt-6 flex justify-end gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
          <Button type="button" variant="outline" onClick={onCancel || (() => navigate({ to: '/patients' }))}>
            Cancelar
          </Button>
          <Button type="submit" variant="teal" disabled={loading}>
            {loading ? (
              <span className="flex items-center gap-1">
                <Loader2 className="animate-spin" size={14} />
                Cadastrando...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <UserPlus size={16} />
                Salvar Cadastro
              </span>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
