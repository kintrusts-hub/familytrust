import Link from "next/link";

// Empty until real profiles exist — the icon row below only renders entries
// with a url set, so adding a link here is the entire integration step.
const SOCIAL_LINKS: { name: string; url: string | null }[] = [
  { name: "Twitter / X", url: null },
  { name: "LinkedIn", url: null },
  { name: "Facebook", url: null },
];

const ICON_PROPS = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function TwitterIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <path d="M4 4l7.5 9.5L4.5 20H7l5.5-5.5L17 20h3l-8-10L19 4h-2.5l-5 5L7 4H4z" />
    </svg>
  );
}

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M8 10.5V16M8 8v.01M12 16v-3.2c0-1 .8-1.8 1.8-1.8s1.7.8 1.7 1.8V16" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <path d="M14 8.5h2V5h-2c-1.7 0-3 1.3-3 3v2H9v3.5h2V20h3v-6.5h2.2l.8-3.5H14V8.5z" />
    </svg>
  );
}

const SOCIAL_ICONS: Record<string, (props: { className?: string }) => React.JSX.Element> = {
  "Twitter / X": TwitterIcon,
  LinkedIn: LinkedInIcon,
  Facebook: FacebookIcon,
};

const COLUMNS: { heading: string; links: { label: string; href: string }[] }[] = [
  {
    heading: "Product",
    links: [
      { label: "Wills bundle", href: "/learn/what-is-a-will" },
      { label: "Trusts bundle", href: "/learn/what-is-a-trust" },
      { label: "Pricing", href: "/#pricing" },
      { label: "Get started", href: "/sign-up" },
    ],
  },
  {
    heading: "Learn",
    links: [
      { label: "All articles", href: "/learn" },
      { label: "What is a Will?", href: "/learn/what-is-a-will" },
      { label: "What is a Trust?", href: "/learn/what-is-a-trust" },
      { label: "Will vs. Trust", href: "/learn/wills-vs-trusts" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
];

const COMPLIANCE_NOTES = [
  "One-time payments via Stripe — we never see or store your card details.",
  "Delete your account and all of your data at any time.",
  "This is a self-help tool, not a substitute for a lawyer.",
];

export function Footer() {
  const activeSocial = SOCIAL_LINKS.filter((s): s is { name: string; url: string } => Boolean(s.url));

  return (
    <footer className="mt-auto" style={{ borderTop: "1px solid var(--color-border)" }}>
      <div className="grid grid-cols-2 gap-8 px-6 py-10 text-sm sm:grid-cols-4">
        {COLUMNS.map((col) => (
          <div key={col.heading}>
            <h3 className="brand-heading mb-3 text-xs font-semibold tracking-wide uppercase">
              {col.heading}
            </h3>
            <ul className="space-y-2">
              {col.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-muted hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <h3 className="brand-heading mb-3 text-xs font-semibold tracking-wide uppercase">
            Security &amp; Compliance
          </h3>
          <ul className="text-muted space-y-2">
            {COMPLIANCE_NOTES.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      </div>

      <div
        className="text-muted flex flex-col gap-2 px-6 py-5 text-xs sm:flex-row sm:items-center sm:justify-between"
        style={{ borderTop: "1px solid var(--color-border)" }}
      >
        <p>
          © {new Date().getFullYear()} Kintrusts. Estate planning, Wills &amp; Trusts for all 50
          states in USA.
        </p>
        {activeSocial.length > 0 && (
          <div className="flex items-center gap-3">
            {activeSocial.map((social) => {
              const Icon = SOCIAL_ICONS[social.name];
              return (
                <a
                  key={social.name}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.name}
                  className="hover:opacity-70"
                >
                  <Icon className="h-4 w-4" />
                </a>
              );
            })}
          </div>
        )}
      </div>
    </footer>
  );
}
