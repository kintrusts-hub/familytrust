export function Footer() {
  return (
    <footer className="mt-auto" style={{ borderTop: "1px solid var(--color-border)" }}>
      <div className="text-muted flex flex-col gap-2 px-6 py-6 text-xs sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} Kintrusts. This is a self-help tool, not a substitute for
          a lawyer.
        </p>
        <p>Estate planning, Wills &amp; Trusts for all 50 states in USA.</p>
      </div>
    </footer>
  );
}
