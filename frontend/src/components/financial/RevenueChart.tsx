import { BarChart3 } from 'lucide-react';
import { REVENUE_HISTORY, formatCents } from './data';

interface RevenueChartProps {
  currentLabel: string;
  currentRevenueCents: number;
  currentExpenseCents: number;
}

export function RevenueChart({ currentLabel, currentRevenueCents, currentExpenseCents }: RevenueChartProps) {
  const months = [
    ...REVENUE_HISTORY,
    { label: currentLabel, revenueCents: currentRevenueCents, expenseCents: currentExpenseCents },
  ];

  const maxCents = Math.max(...months.flatMap((m) => [m.revenueCents, m.expenseCents]), 1);
  const barHeight = (cents: number) => Math.max((cents / maxCents) * 100, 2);

  return (
    <div
      className="rounded-lg border overflow-hidden"
      style={{
        backgroundColor: 'var(--st-card-bg)',
        borderColor: 'var(--st-card-border)',
        boxShadow: 'var(--st-card-shadow)',
      }}
    >
      <div
        className="px-5 py-4 border-b flex items-center justify-between gap-2"
        style={{ borderColor: 'var(--st-card-border)' }}
      >
        <div className="flex items-center gap-2">
          <BarChart3 size={16} className="opacity-40" />
          <div>
            <h3 className="text-sm font-semibold" style={{ color: 'var(--st-header-color)' }}>
              Receita × Despesa
            </h3>
            <p className="text-[11px] opacity-40 mt-0.5">Comparativo dos últimos 6 meses ({currentLabel} em tempo real).</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-[11px]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: 'var(--st-primary)' }} />
            <span className="opacity-60">Receita</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-red-400" />
            <span className="opacity-60">Despesa</span>
          </span>
        </div>
      </div>

      <div className="p-5">
        <div className="flex items-end justify-between gap-2 h-44">
          {months.map((month, idx) => {
            const isCurrent = idx === months.length - 1;
            const balance = month.revenueCents - month.expenseCents;
            return (
              <div
                key={month.label}
                className="flex-1 flex flex-col items-center gap-2 h-full justify-end group"
                title={`${month.label} — Receita: ${formatCents(month.revenueCents)} · Despesa: ${formatCents(month.expenseCents)} · Saldo: ${formatCents(balance)}`}
              >
                <div className="flex items-end gap-1 w-full max-w-[64px] h-full justify-center">
                  <div className="flex flex-col items-center justify-end h-full w-1/2">
                    <span className="text-[9px] font-semibold opacity-0 group-hover:opacity-60 transition-opacity mb-1 whitespace-nowrap">
                      {formatCents(month.revenueCents)}
                    </span>
                    <div
                      className="w-full rounded-t transition-all duration-500"
                      style={{
                        height: `${barHeight(month.revenueCents)}%`,
                        backgroundColor: 'var(--st-primary)',
                        opacity: isCurrent ? 1 : 0.75,
                      }}
                    />
                  </div>
                  <div className="flex flex-col items-center justify-end h-full w-1/2">
                    <span className="text-[9px] font-semibold opacity-0 group-hover:opacity-60 transition-opacity mb-1 whitespace-nowrap">
                      {formatCents(month.expenseCents)}
                    </span>
                    <div
                      className="w-full rounded-t bg-red-400 transition-all duration-500"
                      style={{
                        height: `${barHeight(month.expenseCents)}%`,
                        opacity: isCurrent ? 1 : 0.75,
                      }}
                    />
                  </div>
                </div>
                <span
                  className={`text-[11px] ${isCurrent ? 'font-bold' : 'font-medium opacity-40'}`}
                  style={isCurrent ? { color: 'var(--st-primary)' } : {}}
                >
                  {month.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
