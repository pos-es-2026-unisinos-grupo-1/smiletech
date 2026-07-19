import { ChevronRight } from 'lucide-react';

interface Breadcrumb {
  label: string;
  href?: string;
}

interface ContentHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: Breadcrumb[];
  children?: React.ReactNode;
}

export function ContentHeader({ title, subtitle, breadcrumbs = [], children }: ContentHeaderProps) {
  return (
    <div
      className="px-6 py-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      style={{
        backgroundColor: 'var(--st-card-bg)',
        borderColor: 'var(--st-card-border)',
      }}
    >
      <div className="space-y-1">
        <h1 className="text-lg font-semibold tracking-tight" style={{ color: 'var(--st-header-color)' }}>
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs opacity-60" style={{ color: 'var(--st-header-color)' }}>
            {subtitle}
          </p>
        )}
      </div>

      <div className="flex items-center gap-3">
        {breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1 text-xs">
            {breadcrumbs.map((crumb, idx) => (
              <span key={idx} className="flex items-center gap-1">
                {idx > 0 && <ChevronRight size={12} className="opacity-30" />}
                {crumb.href ? (
                  <a
                    href={crumb.href}
                    className="hover:underline"
                    style={{ color: 'var(--st-primary)' }}
                  >
                    {crumb.label}
                  </a>
                ) : (
                  <span className="opacity-50">{crumb.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        {children}
      </div>
    </div>
  );
}
