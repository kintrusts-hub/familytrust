export function Footer() {
  return (
    <footer className="mt-auto" style={{ borderTop: "1px solid var(--color-border)" }}>
      <div className="text-muted mx-auto flex max-w-5xl flex-col gap-2 px-6 py-6 text-xs sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} Kintrusts. This is a self-help tool, not a substitute for
          a lawyer.
        </p>
        <p>Wills for all 50 states.</p>
      </div>
    </footer>
  );
}
