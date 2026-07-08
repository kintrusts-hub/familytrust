import Link from "next/link";

export const TRUST_WIZARD_STEPS = [
  { key: "grantor", label: "Grantor", href: "/wizard/trust-grantor" },
  { key: "trustee", label: "Trustee", href: "/wizard/trust-trustee" },
  { key: "beneficiary", label: "Beneficiaries", href: "/wizard/trust-beneficiary" },
  { key: "special-provisions", label: "Special Provisions", href: "/wizard/trust-special-provisions" },
  { key: "assets", label: "Assets", href: "/wizard/trust-assets" },
  { key: "review", label: "Review", href: "/wizard/trust-review" },
] as const;

export type TrustWizardStepKey = (typeof TRUST_WIZARD_STEPS)[number]["key"];

// Same navigational-aid pattern as components/wizard-stepper.tsx (the Wills
// chain) — kept as a separate component rather than a shared/parameterized
// one since the two step lists are conceptually distinct flows, not
// variations of the same one.
export function TrustWizardStepper({ current, planId }: { current: TrustWizardStepKey; planId: string }) {
  const currentIndex = TRUST_WIZARD_STEPS.findIndex((s) => s.key === current);

  return (
    <div className="mb-6">
      <p className="brand-heading mb-2 text-xs font-semibold tracking-wide uppercase">Trusts Bundle</p>
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-2 text-xs">
        {TRUST_WIZARD_STEPS.map((step, i) => {
          const isCurrent = step.key === current;
          const isDone = i < currentIndex;
          return (
            <li key={step.key} className="flex items-center">
              <Link
                href={`${step.href}?plan=${planId}`}
                className={`flex items-center gap-1.5 rounded-full px-2 py-1 transition-colors ${
                  isCurrent
                    ? "bg-[var(--color-accent)] text-[var(--color-accent-contrast)]"
                    : "hover:bg-[var(--color-background)]"
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] ${
                    isCurrent
                      ? "bg-[var(--color-accent-contrast)] text-[var(--color-accent)]"
                      : isDone
                        ? "bg-[var(--color-accent-secondary)] text-[var(--color-accent-contrast)]"
                        : "border border-[var(--color-border-strong)] text-muted"
                  }`}
                >
                  {isDone ? "✓" : i + 1}
                </span>
                <span className={isCurrent ? "font-medium" : "text-muted"}>{step.label}</span>
              </Link>
              {i < TRUST_WIZARD_STEPS.length - 1 && (
                <span aria-hidden="true" className="text-muted mx-1">
                  ·
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
