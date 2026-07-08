import { useCallback, useEffect, useMemo, useState } from 'react';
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
  Loader2,
  AlertCircle,
  Barcode,
  QrCode,
  Pencil,
  Mail,
  Scale,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContentHeader } from '@/components/layout/ContentHeader';
import { InfoBox } from '@/components/widgets/InfoBox';
import { useApi } from '@/contexts/ApiContext';
import { InvoiceFormModal } from './InvoiceFormModal';
import { ExpenseFormModal } from './ExpenseFormModal';
import { BoletoModal } from './BoletoModal';
import { PixModal } from './PixModal';
import { RevenueChart } from './RevenueChart';
import {
  createExpense,
  createInvoice,
  updateInvoice,
  resendInvoiceEmail,
  fetchExpenses,
  fetchIndicators,
  fetchInvoices,
  fetchSummary,
  formatCents,
  formatDate,
  normalizeText,
  payInvoice,
  type EconomicIndicator,
  type CreateExpensePayload,
  type CreateInvoicePayload,
  type UpdateInvoicePayload,
  type Expense,
  type FinancialSummary,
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
  const { apiUrl } = useApi();

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState<FinancialSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const [invoiceForm, setInvoiceForm] = useState<{ invoice: Invoice | null } | null>(null);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [boletoInvoice, setBoletoInvoice] = useState<Invoice | null>(null);
  const [pixInvoice, setPixInvoice] = useState<Invoice | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [indicators, setIndicators] = useState<EconomicIndicator[]>([]);

  const reload = useCallback(async () => {
    try {
      const [inv, exp, sum] = await Promise.all([
        fetchInvoices(apiUrl),
        fetchExpenses(apiUrl),
        fetchSummary(apiUrl),
      ]);
      setInvoices(inv);
      setExpenses(exp);
      setSummary(sum);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dados financeiros.');
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [inv, exp, sum] = await Promise.all([
          fetchInvoices(apiUrl),
          fetchExpenses(apiUrl),
          fetchSummary(apiUrl),
        ]);
        if (!active) return;
        setInvoices(inv);
        setExpenses(exp);
        setSummary(sum);
        setError(null);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Erro ao carregar dados financeiros.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [apiUrl]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  // Indicadores econômicos (BrasilAPI). Buscados uma vez; não mudam com cobranças.
  useEffect(() => {
    let active = true;
    fetchIndicators(apiUrl)
      .then((data) => {
        if (active) setIndicators(data);
      })
      .catch(() => {
        /* silencioso: a faixa some se a API externa falhar */
      });
    return () => {
      active = false;
    };
  }, [apiUrl]);

  const filteredInvoices = useMemo(() => {
    const term = normalizeText(search.trim());
    return invoices
      .filter((i) => statusFilter === 'ALL' || i.status === statusFilter)
      .filter(
        (i) =>
          !term ||
          normalizeText(i.patientName).includes(term) ||
          normalizeText(i.description).includes(term),
      );
  }, [invoices, statusFilter, search]);

  const recentExpenses = useMemo(() => expenses.slice(0, 5), [expenses]);

  const handleMarkPaid = async (id: string) => {
    try {
      await payInvoice(apiUrl, id);
      setToast('Cobrança marcada como paga. 💰');
      await reload();
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao marcar como paga.');
    }
  };

  const handleResendEmail = async (id: string) => {
    try {
      const { message } = await resendInvoiceEmail(apiUrl, id);
      setToast(message || 'E-mail de cobrança reenviado com sucesso.');
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Erro ao reenviar o e-mail.');
    }
  };

  const handleExportCsv = () => {
    const header = 'Vencimento;Paciente;Descricao;Forma;Valor (R$);Status';
    const rows = filteredInvoices.map((i) =>
      [
        formatDate(i.dueDate),
        i.patientName,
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

  const handleCreateInvoice = async (payload: CreateInvoicePayload) => {
    const created = await createInvoice(apiUrl, payload);
    setToast(
      created.length > 1
        ? `${created.length} parcelas emitidas com sucesso!`
        : 'Cobrança emitida com sucesso!',
    );
    await reload();
  };

  const handleUpdateInvoice = async (id: string, payload: UpdateInvoicePayload) => {
    await updateInvoice(apiUrl, id, payload);
    setToast('Cobrança atualizada com sucesso!');
    await reload();
  };

  const handleCreateExpense = async (payload: CreateExpensePayload) => {
    await createExpense(apiUrl, payload);
    setToast('Despesa lançada com sucesso!');
    await reload();
  };

  const currentMonthLabel = MONTH_LABELS_PT[new Date().getMonth()];

  if (loading) {
    return (
      <>
        <ContentHeader
          title="Financeiro"
          breadcrumbs={[{ label: 'Home', href: '/dashboard' }, { label: 'Financeiro' }]}
        />
        <div className="p-12 flex flex-col items-center justify-center gap-3 opacity-60">
          <Loader2 size={28} className="animate-spin" style={{ color: 'var(--st-primary)' }} />
          <p className="text-sm">Carregando dados financeiros...</p>
        </div>
      </>
    );
  }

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
        {error && (
          <div className="flex items-center gap-2 p-3 text-sm bg-red-50 border border-red-200 text-red-700 rounded-lg">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
            <button onClick={reload} className="ml-auto underline font-medium">
              Tentar de novo
            </button>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          <InfoBox
            icon={DollarSign}
            iconBg="rgba(34,197,94,0.1)"
            iconColor="var(--st-success)"
            title="Recebido no Mês"
            value={formatCents(summary?.totalReceivedCents ?? 0)}
            subtitle={`${summary?.paidCount ?? 0} cobranças pagas`}
          />
          <InfoBox
            icon={Clock}
            iconBg="rgba(14,165,233,0.1)"
            iconColor="var(--st-info)"
            title="A Receber"
            value={formatCents(summary?.totalPendingCents ?? 0)}
            subtitle={`${summary?.pendingCount ?? 0} cobranças em aberto`}
          />
          <InfoBox
            icon={AlertTriangle}
            iconBg="rgba(239,68,68,0.1)"
            iconColor="#ef4444"
            title="Vencidas"
            value={formatCents(summary?.totalOverdueCents ?? 0)}
            subtitle={`${summary?.overdueCount ?? 0} cobranças em atraso`}
          />
          <InfoBox
            icon={TrendingDown}
            iconBg="rgba(245,158,11,0.1)"
            iconColor="var(--st-warning)"
            title="Despesas do Mês"
            value={formatCents(summary?.totalExpensesCents ?? 0)}
            subtitle={`${summary?.expenseCount ?? 0} lançamentos`}
          />
          {(() => {
            const balanceCents =
              (summary?.totalReceivedCents ?? 0) - (summary?.totalExpensesCents ?? 0);
            const positive = balanceCents >= 0;
            const color = positive ? '#16a34a' : '#ef4444';
            return (
              <InfoBox
                icon={Scale}
                iconBg={positive ? 'rgba(22,163,74,0.1)' : 'rgba(239,68,68,0.1)'}
                iconColor={color}
                title="Saldo do Mês"
                value={formatCents(balanceCents)}
                valueColor={color}
                subtitle="Recebido − Despesas"
              />
            );
          })()}
        </div>

        {/* Indicadores econômicos (consumindo a BrasilAPI — API externa) */}
        {indicators.length > 0 && (
          <div
            className="rounded-lg border px-5 py-3 flex flex-wrap items-center gap-x-6 gap-y-2"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
              boxShadow: 'var(--st-card-shadow)',
            }}
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider opacity-40">
              Indicadores · BrasilAPI
            </span>
            {indicators.map((ind) => (
              <span key={ind.nome} className="flex items-baseline gap-1.5">
                <span className="text-xs opacity-50">{ind.nome}</span>
                <span className="text-sm font-bold" style={{ color: 'var(--st-primary)' }}>
                  {ind.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}%
                </span>
              </span>
            ))}
            <span className="text-[10px] opacity-30 ml-auto">Fonte: brasilapi.com.br (tempo real)</span>
          </div>
        )}

        {/* Revenue x Expense Chart */}
        {summary && <RevenueChart monthly={summary.monthly} currentLabel={currentMonthLabel} />}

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
                        {invoice.patientName}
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
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setInvoiceForm({ invoice })}
                            title="Editar cobrança"
                            className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-40 hover:opacity-100 transition-opacity"
                          >
                            <Pencil size={15} />
                          </button>
                          {invoice.status !== 'PAID' && (
                            <>
                              {invoice.method === 'Boleto' && (
                              <button
                                onClick={() => setBoletoInvoice(invoice)}
                                title="Gerar boleto (imprimir)"
                                className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-40 hover:opacity-100 transition-opacity"
                              >
                                <Barcode size={15} />
                              </button>
                            )}
                            {invoice.method === 'Pix' && (
                              <button
                                onClick={() => setPixInvoice(invoice)}
                                title="Gerar QR Code Pix"
                                className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-40 hover:opacity-100 transition-opacity"
                              >
                                <QrCode size={15} />
                              </button>
                            )}
                              {invoice.status === 'OVERDUE' && (
                                <button
                                  onClick={() => handleResendEmail(invoice.id)}
                                  title="Reenviar cobrança por e-mail"
                                  className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-40 hover:opacity-100 transition-opacity"
                                >
                                  <Mail size={15} />
                                </button>
                              )}
                              <button
                                onClick={() => handleMarkPaid(invoice.id)}
                                title="Marcar como paga"
                                className="p-1.5 rounded-md hover:bg-emerald-50 text-emerald-600 opacity-40 hover:opacity-100 transition-opacity"
                              >
                                <CheckCircle2 size={15} />
                              </button>
                            </>
                          )}
                        </div>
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
                  onClick={() => setInvoiceForm({ invoice: null })}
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
                {recentExpenses.length === 0 && (
                  <p className="px-5 py-6 text-center text-sm opacity-40">Nenhuma despesa lançada.</p>
                )}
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
                  {formatCents(summary?.totalExpensesCents ?? 0)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {invoiceForm && (
        <InvoiceFormModal
          key={invoiceForm.invoice?.id ?? 'new'}
          invoice={invoiceForm.invoice}
          onClose={() => setInvoiceForm(null)}
          onCreate={handleCreateInvoice}
          onUpdate={handleUpdateInvoice}
        />
      )}
      <ExpenseFormModal
        open={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        onCreate={handleCreateExpense}
      />
      <BoletoModal invoice={boletoInvoice} onClose={() => setBoletoInvoice(null)} />
      <PixModal invoice={pixInvoice} onClose={() => setPixInvoice(null)} />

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
