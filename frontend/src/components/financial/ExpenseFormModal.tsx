import { useState } from 'react';
import { TrendingDown, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EXPENSE_CATEGORIES, todayIso, type Expense } from './data';

interface ExpenseFormModalProps {
  open: boolean;
  nextId: number;
  onClose: () => void;
  onCreate: (expense: Expense) => void;
}

const inputClass =
  'w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30';
const inputStyle = { borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' };

export function ExpenseFormModal({ open, nextId, onClose, onCreate }: ExpenseFormModalProps) {
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayIso());

  if (!open) return null;

  const resetAndClose = () => {
    setCategory(EXPENSE_CATEGORIES[0]);
    setDescription('');
    setAmount('');
    setDate(todayIso());
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountCents = Math.round(parseFloat(amount.replace(',', '.')) * 100) || 0;
    if (amountCents <= 0) return;

    onCreate({ id: nextId, date, category, description, amountCents });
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
            <Button type="submit" variant="teal" className="flex-1 h-10 text-sm">
              Lançar Despesa
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
