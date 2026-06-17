import { ChevronRight } from 'lucide-react';

interface Breadcrumb {
  label: string;
  href?: string;
}

interface ContentHeaderProps {
  title: string;
  breadcrumbs?: Breadcrumb[];
}

export function ContentHeader({ title, breadcrumbs = [] }: ContentHeaderProps) {
  return (
    <div
      className="px-6 py-4 border-b flex items-center justify-between"
      style={{
        backgroundColor: 'var(--st-card-bg)',
        borderColor: 'var(--st-card-border)',
      }}
    >
      <h1 className="text-lg font-semibold tracking-tight" style={{ color: 'var(--st-header-color)' }}>
        {title}
      </h1>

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
    </div>
  );
}
