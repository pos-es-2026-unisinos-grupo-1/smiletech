import type { LucideIcon } from 'lucide-react';
import { ArrowRight, Loader2 } from 'lucide-react';

interface InfoBoxProps {
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
  title: string;
  value: string | number;
  subtitle?: string;
  valueColor?: string;
  loading?: boolean;
}

export function InfoBox({
  icon: Icon,
  iconBg,
  iconColor,
  title,
  value,
  subtitle,
  valueColor,
  loading = false,
}: InfoBoxProps) {
  return (
    <div
      className="rounded-lg border p-4 flex items-center gap-4"
      style={{
        backgroundColor: 'var(--st-card-bg)',
        borderColor: 'var(--st-card-border)',
        boxShadow: 'var(--st-card-shadow)',
      }}
    >
      <div
        className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0"
        style={{ backgroundColor: iconBg, color: iconColor }}
      >
        <Icon size={22} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wider opacity-50">{title}</p>
        {loading ? (
          <Loader2 className="animate-spin mt-1 opacity-50" size={24} />
        ) : (
          <>
            <p className="text-2xl font-bold tracking-tight" style={{ color: valueColor ?? 'var(--st-header-color)' }}>
              {value}
            </p>
            {subtitle && <p className="text-[11px] opacity-40 mt-0.5 truncate">{subtitle}</p>}
          </>
        )}
      </div>
    </div>
  );
}

interface SmallBoxProps {
  icon: LucideIcon;
  bg: string;
  value: string | number;
  label: string;
  linkText?: string;
  onClick?: () => void;
}

export function SmallBox({ icon: Icon, bg, value, label, linkText = 'Mais info', onClick }: SmallBoxProps) {
  return (
    <div className="rounded-lg overflow-hidden relative" style={{ backgroundColor: bg }}>
      <div className="p-4 text-white relative z-10">
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-sm opacity-80">{label}</p>
      </div>
      <div className="absolute top-2 right-3 opacity-15 z-0">
        <Icon size={56} />
      </div>
      {onClick && (
        <button
          onClick={onClick}
          className="w-full py-2 text-xs text-white/80 hover:text-white bg-black/10 hover:bg-black/20 flex items-center justify-center gap-1 transition-colors"
        >
          {linkText} <ArrowRight size={12} />
        </button>
      )}
    </div>
  );
}
