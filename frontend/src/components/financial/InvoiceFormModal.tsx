import { useEffect, useMemo, useState } from 'react';
import { Receipt, Pencil, X, Loader2, Search, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApi } from '@/contexts/ApiContext';
import { PatientForm } from '@/components/patients/PatientForm';
import { CurrencyInput } from './CurrencyInput';
import {
  PAYMENT_METHODS,
  fetchPatientOptions,
  formatCents,
  normalizeText,
  todayIso,
  type CreateInvoicePayload,
  type UpdateInvoicePayload,
  type Invoice,
  type PatientOption,
  type PaymentMethod,
} from './data';

interface InvoiceFormModalProps {
  onClose: () => void;
  onCreate: (payload: CreateInvoicePayload) => Promise<void>;
  // Quando fornecida, o modal entra em modo edição desta cobrança.
  invoice?: Invoice | null;
  onUpdate?: (id: string, payload: UpdateInvoicePayload) => Promise<void>;
}

const inputClass =
  'w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30';
const inputStyle = { borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' };


export function InvoiceFormModal({ onClose, onCreate, invoice, onUpdate }: InvoiceFormModalProps) {
  const { apiUrl } = useApi();
  const isEdit = !!invoice;

  const [patients, setPatients] = useState<PatientOption[]>([]);
  // Estados inicializados a partir da cobrança em edição (o modal é montado do
  // zero a cada abertura, então estes valores refletem a cobrança escolhida).
  const [patientId, setPatientId] = useState(invoice?.patientId ?? '');
  const [patientQuery, setPatientQuery] = useState(invoice?.patientName ?? '');
  const [showPatientList, setShowPatientList] = useState(false);
  const [showNewPatient, setShowNewPatient] = useState(false);
  const [description, setDescription] = useState(invoice?.description ?? '');
  const [amountCents, setAmountCents] = useState(invoice?.amountCents ?? 0);
  const [dueDate, setDueDate] = useState(invoice?.dueDate ?? todayIso());
  const [method, setMethod] = useState<PaymentMethod>(invoice?.method ?? 'Pix');
  const [installments, setInstallments] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPatientOptions(apiUrl)
      .then(setPatients)
      .catch(() => setError('Não foi possível carregar a lista de pacientes.'));
  }, [apiUrl]);

  const filteredPatients = useMemo(() => {
    const q = normalizeText(patientQuery.trim());
    const list = q ? patients.filter((p) => normalizeText(p.name).includes(q)) : patients;
    return list.slice(0, 50); // limita a renderização mesmo com muitos pacientes
  }, [patients, patientQuery]);

  const installmentCents = installments > 1 ? Math.floor(amountCents / installments) : amountCents;

  const selectPatient = (patient: PatientOption) => {
    setPatientId(patient.id);
    setPatientQuery(patient.name);
    setShowPatientList(false);
  };

  // Paciente recém-cadastrado no modal rápido: entra na lista e já fica selecionado.
  const handlePatientCreated = (created: { id?: string; name: string }) => {
    if (!created.id) return;
    const option: PatientOption = { id: created.id, name: created.name };
    setPatients((prev) => [option, ...prev.filter((p) => p.id !== option.id)]);
    selectPatient(option);
    setShowNewPatient(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId) {
      setError('Selecione um paciente da lista.');
      return;
    }
    if (amountCents <= 0) return;
    setSubmitting(true);
    setError(null);
    try {
      if (isEdit && invoice && onUpdate) {
        await onUpdate(invoice.id, { patientId, description: description.trim(), amountCents, dueDate, method });
      } else {
        await onCreate({ patientId, description: description.trim(), amountCents, dueDate, method, installments });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar cobrança.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div
        className="w-full max-w-md rounded-lg border shadow-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        style={{
          backgroundColor: 'var(--st-card-bg)',
          borderColor: 'var(--st-card-border)',
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: 'var(--st-card-border)' }}
        >
          <div className="flex items-center gap-2 text-[var(--st-primary)]">
            {isEdit ? <Pencil size={18} /> : <Receipt size={18} />}
            <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>
              {isEdit ? 'Editar Cobrança' : 'Nova Cobrança'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-55 hover:opacity-100 transition-opacity"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 text-xs bg-red-50 border border-red-200 text-red-700 rounded-md">
              <span>{error}</span>
            </div>
          )}

          {/* Busca de paciente com filtro (autocomplete) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold opacity-70">Paciente</label>
              <button
                type="button"
                onClick={() => setShowNewPatient(true)}
                className="flex items-center gap-1 text-[11px] font-semibold text-[var(--st-primary)] hover:underline"
              >
                <UserPlus size={12} />
                Cadastrar novo
              </button>
            </div>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-30 pointer-events-none" />
              <input
                type="text"
                value={patientQuery}
                onChange={(e) => {
                  setPatientQuery(e.target.value);
                  setPatientId(''); // muda o texto → precisa escolher de novo na lista
                  setShowPatientList(true);
                }}
                onFocus={() => setShowPatientList(true)}
                onBlur={() => setTimeout(() => setShowPatientList(false), 120)}
                placeholder={patients.length ? 'Digite o nome do paciente...' : 'Carregando pacientes...'}
                className={`${inputClass} pl-8`}
                style={inputStyle}
                autoComplete="off"
              />

              {showPatientList && filteredPatients.length > 0 && (
                <ul
                  className="absolute z-10 left-0 right-0 mt-1 max-h-48 overflow-y-auto rounded-md border shadow-lg"
                  style={{ backgroundColor: 'var(--st-card-bg)', borderColor: 'var(--st-card-border)' }}
                >
                  {filteredPatients.map((patient) => (
                    <li key={patient.id}>
                      <button
                        type="button"
                        onMouseDown={() => selectPatient(patient)}
                        className={`w-full text-left px-3 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5 transition-colors ${
                          patient.id === patientId ? 'font-semibold' : ''
                        }`}
                        style={{ color: 'var(--st-header-color)' }}
                      >
                        {patient.name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {showPatientList && patientQuery.trim() && filteredPatients.length === 0 && (
                <div
                  className="absolute z-10 left-0 right-0 mt-1 px-3 py-2 rounded-md border shadow-lg"
                  style={{ backgroundColor: 'var(--st-card-bg)', borderColor: 'var(--st-card-border)' }}
                >
                  <p className="text-sm opacity-50">Nenhum paciente encontrado.</p>
                  <button
                    type="button"
                    onMouseDown={() => setShowNewPatient(true)}
                    className="mt-1 flex items-center gap-1 text-xs font-semibold text-[var(--st-primary)] hover:underline"
                  >
                    <UserPlus size={13} />
                    Cadastrar "{patientQuery.trim()}" como novo paciente
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold opacity-70">Descrição</label>
            <input
              type="text"
              required
              placeholder="Ex: Tratamento de Canal"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputClass}
              style={inputStyle}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold opacity-70">Valor Total (R$)</label>
              <CurrencyInput
                valueCents={amountCents}
                onChangeCents={setAmountCents}
                required
                className={inputClass}
                style={inputStyle}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold opacity-70">
                {isEdit ? 'Vencimento' : '1º Vencimento'}
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={inputClass}
                style={inputStyle}
              />
            </div>
          </div>

          <div className={isEdit ? '' : 'grid grid-cols-2 gap-3'}>
            <div className="space-y-1">
              <label className="text-xs font-semibold opacity-70">Forma de Pagamento</label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className={inputClass}
                style={inputStyle}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            {/* Parcelamento só faz sentido ao criar; ao editar mexemos numa cobrança só. */}
            {!isEdit && (
              <div className="space-y-1">
                <label className="text-xs font-semibold opacity-70">Parcelas</label>
                <select
                  value={installments}
                  onChange={(e) => setInstallments(Number(e.target.value))}
                  className={inputClass}
                  style={inputStyle}
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n}x
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {installments > 1 && amountCents > 0 && (
            <p className="text-[11px] opacity-50">
              Serão geradas {installments} cobranças mensais de aprox.{' '}
              <span className="font-semibold">{formatCents(installmentCents)}</span> a partir de{' '}
              {dueDate.split('-').reverse().join('/')}.
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" className="flex-1 h-10 text-sm" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="teal" className="flex-1 h-10 text-sm" disabled={submitting}>
              {submitting ? <Loader2 size={15} className="animate-spin mr-1" /> : null}
              {isEdit ? 'Salvar Alterações' : 'Emitir Cobrança'}
            </Button>
          </div>
        </form>
      </div>

      {/* Modal aninhado: cadastro rápido de paciente (reusa o mesmo formulário
          da seção Pacientes, com CPF, endereço, consulta de CEP etc.). */}
      {showNewPatient && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-lg border shadow-xl animate-in fade-in zoom-in-95 duration-200"
            style={{ backgroundColor: 'var(--st-card-bg)', borderColor: 'var(--st-card-border)' }}
          >
            <div
              className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 border-b"
              style={{ backgroundColor: 'var(--st-card-bg)', borderColor: 'var(--st-card-border)' }}
            >
              <div className="flex items-center gap-2 text-[var(--st-primary)]">
                <UserPlus size={18} />
                <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>
                  Novo Paciente
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNewPatient(false)}
                className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-55 hover:opacity-100 transition-opacity"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5">
              <PatientForm
                onSuccess={handlePatientCreated}
                onCancel={() => setShowNewPatient(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
