import { useState } from 'react';
import { TrendingDown, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CurrencyInput } from './CurrencyInput';
import { EXPENSE_CATEGORIES, todayIso, type CreateExpensePayload } from './data';

interface ExpenseFormModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: CreateExpensePayload) => Promise<void>;
}

const inputClass =
  'w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30';
const inputStyle = { borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' };

export function ExpenseFormModal({ open, onClose, onCreate }: ExpenseFormModalProps) {
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [amountCents, setAmountCents] = useState(0);
  const [date, setDate] = useState(todayIso());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const resetAndClose = () => {
    setCategory(EXPENSE_CATEGORIES[0]);
    setDescription('');
    setAmountCents(0);
    setDate(todayIso());
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amountCents <= 0) return;
    setSubmitting(true);
    setError(null);
    try {
      await onCreate({ category, description: description.trim(), amountCents, date });
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao lançar despesa.');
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
            <TrendingDown size={18} />
            <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>
              Lançar Despesa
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
          {error && (
            <div className="flex items-center gap-2 p-3 text-xs bg-red-50 border border-red-200 text-red-700 rounded-md">
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold opacity-70">Categoria</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass}
              style={inputStyle}
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold opacity-70">Descrição</label>
            <input
              type="text"
              required
              placeholder="Ex: Compra de luvas e máscaras"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputClass}
              style={inputStyle}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold opacity-70">Valor (R$)</label>
              <CurrencyInput
                valueCents={amountCents}
                onChangeCents={setAmountCents}
                required
                className={inputClass}
                style={inputStyle}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold opacity-70">Data</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputClass}
                style={inputStyle}
              />
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" className="flex-1 h-10 text-sm" onClick={resetAndClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="teal" className="flex-1 h-10 text-sm" disabled={submitting}>
              {submitting ? <Loader2 size={15} className="animate-spin mr-1" /> : null}
              Lançar Despesa
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
