import { useState } from 'react';
import { Receipt, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DEMO_PATIENTS,
  PAYMENT_METHODS,
  addMonths,
  formatCents,
  todayIso,
  type Invoice,
  type PaymentMethod,
} from './data';

interface InvoiceFormModalProps {
  open: boolean;
  nextId: number;
  onClose: () => void;
  onCreate: (invoices: Invoice[]) => void;
}

const inputClass =
  'w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30';
const inputStyle = { borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' };

export function InvoiceFormModal({ open, nextId, onClose, onCreate }: InvoiceFormModalProps) {
  const [patient, setPatient] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(todayIso());
  const [method, setMethod] = useState<PaymentMethod>('Pix');
  const [installments, setInstallments] = useState(1);

  if (!open) return null;

  const amountCents = Math.round(parseFloat(amount.replace(',', '.')) * 100) || 0;
  const installmentCents = installments > 1 ? Math.floor(amountCents / installments) : amountCents;

  const resetAndClose = () => {
    setPatient('');
    setDescription('');
    setAmount('');
    setDueDate(todayIso());
    setMethod('Pix');
    setInstallments(1);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amountCents <= 0) return;

    const today = todayIso();
    const invoices: Invoice[] = [];
    let allocated = 0;

    for (let i = 0; i < installments; i++) {
      const isLast = i === installments - 1;
      const cents = isLast ? amountCents - allocated : installmentCents;
      allocated += cents;
      const installmentDue = addMonths(dueDate, i);
      invoices.push({
        id: nextId + i,
        dueDate: installmentDue,
        patient,
        description: installments > 1 ? `${description} (${i + 1}/${installments})` : description,
        method,
        amountCents: cents,
        status: installmentDue < today ? 'OVERDUE' : 'PENDING',
      });
    }

    onCreate(invoices);
    resetAndClose();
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
            <Receipt size={18} />
            <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>
              Nova Cobrança
            </h3>
          </div>
          <button
            onClick={resetAndClose}
            className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-55 hover:opacity-100 transition-opacity"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold opacity-70">Paciente</label>
            <select
              required
              value={patient}
              onChange={(e) => setPatient(e.target.value)}
              className={inputClass}
              style={inputStyle}
            >
              <option value="" disabled>
                Selecione o paciente...
              </option>
              {DEMO_PATIENTS.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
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
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                placeholder="0,00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={inputClass}
                style={inputStyle}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold opacity-70">1º Vencimento</label>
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

          <div className="grid grid-cols-2 gap-3">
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
          </div>

          {installments > 1 && amountCents > 0 && (
            <p className="text-[11px] opacity-50">
              Serão geradas {installments} cobranças mensais de aprox.{' '}
              <span className="font-semibold">{formatCents(installmentCents)}</span> a partir de{' '}
              {dueDate.split('-').reverse().join('/')}.
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" className="flex-1 h-10 text-sm" onClick={resetAndClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="teal" className="flex-1 h-10 text-sm">
              Emitir Cobrança
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
