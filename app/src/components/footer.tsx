export function Footer() {
  return (
    <footer className="mt-auto border-t">
      <div className="mx-auto flex max-w-4xl flex-col gap-2 px-6 py-6 text-xs text-gray-400 sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} Kintrusts. This is a self-help tool, not a substitute for
          a lawyer.
        </p>
        <p>Wills for all 50 states.</p>
      </div>
    </footer>
  );
}
