import { ContentHeader } from '@/components/layout/ContentHeader';

export function Appointments() {
  return (
    <>
      <ContentHeader
        title="Agenda"
        breadcrumbs={[{ label: 'Home', href: '/dashboard' }, { label: 'Agenda' }]}
      />
      <div className="p-6">
        <div className="rounded-lg border p-6" style={{ backgroundColor: 'var(--st-card-bg)', borderColor: 'var(--st-card-border)' }}>
          <h2 className="text-lg font-semibold" style={{ color: 'var(--st-header-color)' }}>Agenda clínica</h2>
          <p className="mt-2 text-sm opacity-60">Tela em desenvolvimento.</p>
        </div>
      </div>
    </>
  );
}
