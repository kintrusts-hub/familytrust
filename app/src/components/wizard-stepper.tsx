import Link from "next/link";

export const WIZARD_STEPS = [
  { key: "household", label: "Household", href: "/wizard/household" },
  { key: "executor", label: "Executor", href: "/wizard/executor" },
  { key: "guardian", label: "Guardian", href: "/wizard/guardian" },
  { key: "beneficiary", label: "Beneficiaries", href: "/wizard/beneficiary" },
  { key: "special-provisions", label: "Special Provisions", href: "/wizard/special-provisions" },
  { key: "review", label: "Review", href: "/wizard/review" },
] as const;

export type WizardStepKey = (typeof WIZARD_STEPS)[number]["key"];

// A navigational aid, not a gate — every step is already independently
// reachable via each page's own "Back to X" / "Next: Y" links, so every
// step link here stays clickable regardless of how far along the plan is.
export function WizardStepper({ current, planId }: { current: WizardStepKey; planId: string }) {
  const currentIndex = WIZARD_STEPS.findIndex((s) => s.key === current);

  return (
    <div className="mb-6">
      <p className="brand-heading mb-2 text-xs font-semibold tracking-wide uppercase">Wills Bundle</p>
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-2 text-xs">
        {WIZARD_STEPS.map((step, i) => {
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
              {i < WIZARD_STEPS.length - 1 && (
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
