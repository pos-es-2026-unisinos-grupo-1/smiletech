export function AppFooter() {
  return (
    <footer
      className="border-t px-6 py-3 text-xs flex items-center justify-between"
      style={{
        backgroundColor: 'var(--st-footer-bg)',
        borderColor: 'var(--st-footer-border)',
        color: 'var(--st-header-color)',
      }}
    >
      <span className="opacity-60">
        © {new Date().getFullYear()}{' '}
        <strong className="font-semibold">SmileTech</strong>. Todos os direitos reservados.
      </span>
      <span className="opacity-40 hidden sm:inline">v1.0.0</span>
    </footer>
  );
}
