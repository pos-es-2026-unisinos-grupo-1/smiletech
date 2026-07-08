import { useEffect, useMemo, useState } from 'react';
import {
  DollarSign,
  Clock,
  AlertTriangle,
  TrendingDown,
  Receipt,
  Plus,
  ArrowRight,
  FileDown,
  Wallet,
  Search,
  CheckCircle2,
  Link2,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContentHeader } from '@/components/layout/ContentHeader';
import { InfoBox } from '@/components/widgets/InfoBox';
import { InvoiceFormModal } from './InvoiceFormModal';
import { ExpenseFormModal } from './ExpenseFormModal';
import { RevenueChart } from './RevenueChart';
import {
  EXPENSES_STORAGE_KEY,
  INVOICES_STORAGE_KEY,
  SEED_EXPENSES,
  SEED_INVOICES,
  formatCents,
  formatDate,
  loadStored,
  todayIso,
  type Expense,
  type Invoice,
  type InvoiceStatus,
} from './data';

const statusConfig: Record<InvoiceStatus, { label: string; badge: string }> = {
  PAID: { label: 'Paga', badge: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  PENDING: { label: 'Pendente', badge: 'bg-amber-100 text-amber-700 border-amber-200' },
  OVERDUE: { label: 'Vencida', badge: 'bg-red-100 text-red-700 border-red-200' },
};

type StatusFilter = 'ALL' | InvoiceStatus;

const filterTabs: { key: StatusFilter; label: string }[] = [
  { key: 'ALL', label: 'Todas' },
  { key: 'PAID', label: 'Pagas' },
  { key: 'PENDING', label: 'Pendentes' },
  { key: 'OVERDUE', label: 'Vencidas' },
];

const MONTH_LABELS_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export function FinancialOverview() {
  const [invoices, setInvoices] = useState<Invoice[]>(() =>
    loadStored(INVOICES_STORAGE_KEY, SEED_INVOICES),
  );
  const [expenses, setExpenses] = useState<Expense[]>(() =>
    loadStored(EXPENSES_STORAGE_KEY, SEED_EXPENSES),
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(INVOICES_STORAGE_KEY, JSON.stringify(invoices));
  }, [invoices]);

  useEffect(() => {
    localStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  const sumByStatus = (status: InvoiceStatus) =>
    invoices.filter((i) => i.status === status).reduce((acc, i) => acc + i.amountCents, 0);

  const totalReceived = sumByStatus('PAID');
  const totalPending = sumByStatus('PENDING');
  const totalOverdue = sumByStatus('OVERDUE');
  const totalExpenses = expenses.reduce((acc, e) => acc + e.amountCents, 0);

  const filteredInvoices = useMemo(() => {
    const term = search.trim().toLowerCase();
    return invoices
      .filter((i) => statusFilter === 'ALL' || i.status === statusFilter)
      .filter(
        (i) =>
          !term ||
          i.patient.toLowerCase().includes(term) ||
          i.description.toLowerCase().includes(term),
      )
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [invoices, statusFilter, search]);

  const recentExpenses = useMemo(
    () => [...expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
    [expenses],
  );

  const nextInvoiceId = invoices.reduce((max, i) => Math.max(max, i.id), 0) + 1;
  const nextExpenseId = expenses.reduce((max, e) => Math.max(max, e.id), 0) + 1;

  const handleMarkPaid = (id: number) => {
    setInvoices((prev) =>
      prev.map((i) => (i.id === id ? { ...i, status: 'PAID' as const, paidAt: todayIso() } : i)),
    );
    setToast('Cobrança marcada como paga. 💰');
  };

  const handleCopyLink = async (invoice: Invoice) => {
    const link = `https://pay.smiletech.com.br/c/${invoice.id.toString().padStart(6, '0')}`;
    try {
      await navigator.clipboard.writeText(link);
      setToast('Link de pagamento copiado!');
    } catch {
      setToast(`Link de pagamento: ${link}`);
    }
  };

  const handleExportCsv = () => {
    const header = 'Vencimento;Paciente;Descricao;Forma;Valor (R$);Status';
    const rows = filteredInvoices.map((i) =>
      [
        formatDate(i.dueDate),
        i.patient,
        i.description,
        i.method,
        (i.amountCents / 100).toFixed(2).replace('.', ','),
        statusConfig[i.status].label,
      ].join(';'),
    );
    const blob = new Blob(['﻿' + [header, ...rows].join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'cobrancas-smiletech.csv';
    anchor.click();
    URL.revokeObjectURL(url);
    setToast('Relatório CSV exportado!');
  };

  const handleResetDemo = () => {
    if (!window.confirm('Restaurar os dados de demonstração? Lançamentos criados serão perdidos.')) return;
    setInvoices(SEED_INVOICES);
    setExpenses(SEED_EXPENSES);
    setToast('Dados de demonstração restaurados.');
  };

  const handleCreateInvoices = (created: Invoice[]) => {
    setInvoices((prev) => [...prev, ...created]);
    setToast(
      created.length > 1
        ? `${created.length} parcelas emitidas com sucesso!`
        : 'Cobrança emitida com sucesso!',
    );
  };

  const handleCreateExpense = (expense: Expense) => {
    setExpenses((prev) => [...prev, expense]);
    setToast('Despesa lançada com sucesso!');
  };

  const currentMonthLabel = MONTH_LABELS_PT[new Date().getMonth()];

  return (
    <>
      <ContentHeader
        title="Financeiro"
        breadcrumbs={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Financeiro' },
        ]}
      />

      <div className="p-6 space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <InfoBox
            icon={DollarSign}
            iconBg="rgba(34,197,94,0.1)"
            iconColor="var(--st-success)"
            title="Recebido no Mês"
            value={formatCents(totalReceived)}
            subtitle={`${invoices.filter((i) => i.status === 'PAID').length} cobranças pagas`}
          />
          <InfoBox
            icon={Clock}
            iconBg="rgba(14,165,233,0.1)"
            iconColor="var(--st-info)"
            title="A Receber"
            value={formatCents(totalPending)}
            subtitle={`${invoices.filter((i) => i.status === 'PENDING').length} cobranças em aberto`}
          />
          <InfoBox
            icon={AlertTriangle}
            iconBg="rgba(239,68,68,0.1)"
            iconColor="#ef4444"
            title="Vencidas"
            value={formatCents(totalOverdue)}
            subtitle={`${invoices.filter((i) => i.status === 'OVERDUE').length} cobranças em atraso`}
          />
          <InfoBox
            icon={TrendingDown}
            iconBg="rgba(245,158,11,0.1)"
            iconColor="var(--st-warning)"
            title="Despesas do Mês"
            value={formatCents(totalExpenses)}
            subtitle={`${expenses.length} lançamentos`}
          />
        </div>

        {/* Revenue x Expense Chart */}
        <RevenueChart
          currentLabel={currentMonthLabel}
          currentRevenueCents={totalReceived}
          currentExpenseCents={totalExpenses}
        />

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Invoices Table */}
          <div
            className="lg:col-span-2 rounded-lg border overflow-hidden"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
              boxShadow: 'var(--st-card-shadow)',
            }}
          >
            <div
              className="px-5 py-4 border-b flex flex-wrap items-center gap-3"
              style={{ borderColor: 'var(--st-card-border)' }}
            >
              <Receipt size={16} className="opacity-40" />
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--st-header-color)' }}>
                  Cobranças
                </h3>
                <p className="text-[11px] opacity-40 mt-0.5">
                  Faturamento e cobranças emitidas para pacientes.
                </p>
              </div>
              <div className="flex items-center gap-1">
                {filterTabs.map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setStatusFilter(tab.key)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                      statusFilter === tab.key ? '' : 'opacity-50 hover:opacity-80'
                    }`}
                    style={
                      statusFilter === tab.key
                        ? { backgroundColor: 'rgba(13,148,136,0.1)', color: 'var(--st-primary)' }
                        : {}
                    }
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Toolbar: search */}
            <div
              className="px-5 py-3 border-b flex items-center gap-3"
              style={{ borderColor: 'var(--st-card-border)' }}
            >
              <div className="relative flex-1 max-w-xs">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-30" />
                <input
                  type="text"
                  placeholder="Buscar por paciente ou descrição..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30"
                  style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
                />
              </div>
              <span className="text-[11px] opacity-40 ml-auto">
                {filteredInvoices.length} de {invoices.length} cobranças
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className="border-b text-[11px] uppercase tracking-wider font-semibold opacity-40"
                    style={{ borderColor: 'var(--st-card-border)' }}
                  >
                    <th className="py-3 px-5">Vencimento</th>
                    <th className="py-3 px-4">Paciente</th>
                    <th className="py-3 px-4">Descrição</th>
                    <th className="py-3 px-4">Forma</th>
                    <th className="py-3 px-4 text-right">Valor</th>
                    <th className="py-3 px-4 text-right">Status</th>
                    <th className="py-3 px-5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {filteredInvoices.map((invoice) => (
                    <tr
                      key={invoice.id}
                      className="border-b last:border-b-0 hover:bg-black/[0.02] transition-colors"
                      style={{ borderColor: 'var(--st-card-border)' }}
                    >
                      <td className="py-3 px-5 font-mono font-semibold opacity-60 text-sm">
                        {formatDate(invoice.dueDate)}
                      </td>
                      <td className="py-3 px-4 font-medium" style={{ color: 'var(--st-header-color)' }}>
                        {invoice.patient}
                      </td>
                      <td className="py-3 px-4 opacity-60">{invoice.description}</td>
                      <td className="py-3 px-4 opacity-60">{invoice.method}</td>
                      <td className="py-3 px-4 text-right font-semibold" style={{ color: 'var(--st-header-color)' }}>
                        {formatCents(invoice.amountCents)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full border text-[11px] font-medium ${statusConfig[invoice.status].badge}`}
                          title={invoice.paidAt ? `Paga em ${formatDate(invoice.paidAt)}` : undefined}
                        >
                          {statusConfig[invoice.status].label}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right">
                        {invoice.status !== 'PAID' ? (
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleCopyLink(invoice)}
                              title="Copiar link de pagamento"
                              className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-40 hover:opacity-100 transition-opacity"
                            >
                              <Link2 size={15} />
                            </button>
                            <button
                              onClick={() => handleMarkPaid(invoice.id)}
                              title="Marcar como paga"
                              className="p-1.5 rounded-md hover:bg-emerald-50 text-emerald-600 opacity-40 hover:opacity-100 transition-opacity"
                            >
                              <CheckCircle2 size={15} />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] opacity-30">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredInvoices.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-sm opacity-40">
                        Nenhuma cobrança encontrada para este filtro.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quick Actions + Expenses */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div
              className="rounded-lg border overflow-hidden"
              style={{
                backgroundColor: 'var(--st-card-bg)',
                borderColor: 'var(--st-card-border)',
                boxShadow: 'var(--st-card-shadow)',
              }}
            >
              <div
                className="px-5 py-4 border-b flex items-center gap-2"
                style={{ borderColor: 'var(--st-card-border)' }}
              >
                <Wallet size={16} className="opacity-40" />
                <h3 className="text-sm font-semibold" style={{ color: 'var(--st-header-color)' }}>
                  Ações Financeiras
                </h3>
              </div>
              <div className="p-4 space-y-2">
                <Button
                  variant="teal"
                  className="w-full justify-between text-sm h-10"
                  onClick={() => setInvoiceModalOpen(true)}
                >
                  <span className="flex items-center gap-2">
                    <Plus size={15} />
                    Nova Cobrança
                  </span>
                  <ArrowRight size={13} className="opacity-60" />
                </Button>

                <Button
                  variant="outline"
                  className="w-full justify-between text-sm h-10"
                  onClick={() => setExpenseModalOpen(true)}
                >
                  <span>Lançar Despesa</span>
                  <ArrowRight size={13} className="opacity-40" />
                </Button>

                <Button
                  variant="outline"
                  className="w-full justify-between text-sm h-10"
                  onClick={handleExportCsv}
                >
                  <span className="flex items-center gap-2">
                    <FileDown size={14} />
                    Exportar Relatório (CSV)
                  </span>
                  <ArrowRight size={13} className="opacity-40" />
                </Button>

                <Button
                  variant="ghost"
                  className="w-full justify-between text-xs h-8 opacity-50 hover:opacity-100"
                  onClick={handleResetDemo}
                >
                  <span className="flex items-center gap-2">
                    <RotateCcw size={12} />
                    Restaurar dados demo
                  </span>
                </Button>
              </div>
            </div>

            {/* Recent Expenses */}
            <div
              className="rounded-lg border overflow-hidden"
              style={{
                backgroundColor: 'var(--st-card-bg)',
                borderColor: 'var(--st-card-border)',
                boxShadow: 'var(--st-card-shadow)',
              }}
            >
              <div
                className="px-5 py-4 border-b flex items-center gap-2"
                style={{ borderColor: 'var(--st-card-border)' }}
              >
                <TrendingDown size={16} className="opacity-40" />
                <div>
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--st-header-color)' }}>
                    Despesas Recentes
                  </h3>
                  <p className="text-[11px] opacity-40 mt-0.5">Últimos custos operacionais lançados.</p>
                </div>
              </div>
              <div className="divide-y" style={{ borderColor: 'var(--st-card-border)' }}>
                {recentExpenses.map((expense) => (
                  <div key={expense.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: 'var(--st-header-color)' }}>
                        {expense.description}
                      </p>
                      <p className="text-[11px] opacity-40 mt-0.5">
                        {expense.category} · {formatDate(expense.date)}
                      </p>
                    </div>
                    <span className="text-sm font-semibold shrink-0 text-red-600">
                      -{formatCents(expense.amountCents)}
                    </span>
                  </div>
                ))}
              </div>
              <div
                className="px-5 py-3 border-t flex items-center justify-between text-sm"
                style={{ borderColor: 'var(--st-card-border)' }}
              >
                <span className="opacity-50">Total do mês</span>
                <span className="font-bold" style={{ color: 'var(--st-header-color)' }}>
                  {formatCents(totalExpenses)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <InvoiceFormModal
        open={invoiceModalOpen}
        nextId={nextInvoiceId}
        onClose={() => setInvoiceModalOpen(false)}
        onCreate={handleCreateInvoices}
      />
      <ExpenseFormModal
        open={expenseModalOpen}
        nextId={nextExpenseId}
        onClose={() => setExpenseModalOpen(false)}
        onCreate={handleCreateExpense}
      />

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-[60] px-4 py-3 rounded-lg border shadow-lg text-sm font-medium animate-in fade-in slide-in-from-bottom-2 duration-200"
          style={{
            backgroundColor: 'var(--st-card-bg)',
            borderColor: 'var(--st-card-border)',
            color: 'var(--st-header-color)',
          }}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-500" />
            {toast}
          </span>
        </div>
      )}
    </>
  );
}
