import { useEffect, useMemo, useState } from 'react';
import { TrendingDown, X, Loader2, Search, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApi } from '@/contexts/ApiContext';
import { CurrencyInput } from './CurrencyInput';
import {
  EXPENSE_CATEGORIES,
  fetchExpenseCategories,
  normalizeText,
  todayIso,
  type CreateExpensePayload,
} from './data';

interface ExpenseFormModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: CreateExpensePayload) => Promise<void>;
}

const inputClass =
  'w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30';
const inputStyle = { borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' };

export function ExpenseFormModal({ open, onClose, onCreate }: ExpenseFormModalProps) {
  const { apiUrl } = useApi();

  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState<string[]>(EXPENSE_CATEGORIES);
  const [showCategoryList, setShowCategoryList] = useState(false);
  const [description, setDescription] = useState('');
  const [amountCents, setAmountCents] = useState(0);
  const [date, setDate] = useState(todayIso());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Carrega as categorias já usadas pela clínica (do banco) e mescla com as
  // padrão — sem duplicar e em ordem alfabética.
  useEffect(() => {
    if (!open) return;
    fetchExpenseCategories(apiUrl)
      .then((fromDb) => {
        const merged = Array.from(new Set([...EXPENSE_CATEGORIES, ...fromDb]));
        merged.sort((a, b) => a.localeCompare(b, 'pt-BR'));
        setCategories(merged);
      })
      .catch(() => {
        /* silencioso: cai nas categorias padrão */
      });
  }, [open, apiUrl]);

  const filteredCategories = useMemo(() => {
    const q = normalizeText(category.trim());
    if (!q) return categories;
    return categories.filter((c) => normalizeText(c).includes(q));
  }, [categories, category]);

  // A categoria digitada é nova (não existe na lista) → vira "adicionar categoria".
  const isNewCategory =
    category.trim().length > 0 &&
    !categories.some((c) => normalizeText(c) === normalizeText(category.trim()));

  if (!open) return null;

  const resetAndClose = () => {
    setCategory('');
    setShowCategoryList(false);
    setDescription('');
    setAmountCents(0);
    setDate(todayIso());
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!category.trim()) {
      setError('Informe uma categoria.');
      return;
    }
    if (amountCents <= 0) return;
    setSubmitting(true);
    setError(null);
    try {
      await onCreate({ category: category.trim(), description: description.trim(), amountCents, date });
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

          {/* Categoria: autocomplete que também aceita uma categoria nova. */}
          <div className="space-y-1">
            <label className="text-xs font-semibold opacity-70">Categoria</label>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-30 pointer-events-none" />
              <input
                type="text"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setShowCategoryList(true);
                }}
                onFocus={() => setShowCategoryList(true)}
                onBlur={() => setTimeout(() => setShowCategoryList(false), 120)}
                placeholder="Escolha ou digite uma nova categoria..."
                className={`${inputClass} pl-8`}
                style={inputStyle}
                autoComplete="off"
              />

              {showCategoryList && (filteredCategories.length > 0 || isNewCategory) && (
                <ul
                  className="absolute z-10 left-0 right-0 mt-1 max-h-48 overflow-y-auto rounded-md border shadow-lg"
                  style={{ backgroundColor: 'var(--st-card-bg)', borderColor: 'var(--st-card-border)' }}
                >
                  {filteredCategories.map((c) => (
                    <li key={c}>
                      <button
                        type="button"
                        onMouseDown={() => {
                          setCategory(c);
                          setShowCategoryList(false);
                        }}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                        style={{ color: 'var(--st-header-color)' }}
                      >
                        {c}
                      </button>
                    </li>
                  ))}
                  {isNewCategory && (
                    <li>
                      <button
                        type="button"
                        onMouseDown={() => setShowCategoryList(false)}
                        className="w-full text-left px-3 py-2 text-sm flex items-center gap-1.5 font-semibold text-[var(--st-primary)] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                      >
                        <Plus size={13} />
                        Adicionar categoria "{category.trim()}"
                      </button>
                    </li>
                  )}
                </ul>
              )}
            </div>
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
