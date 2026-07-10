import Link from "next/link";

// Icons ported verbatim from ../app/src/components/footer.tsx — same social
// accounts, same brand, no reason for a second icon set.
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

function YoutubeIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <rect x="3" y="6" width="18" height="12" rx="3" />
      <path d="M10.5 9.5v5l4.5-2.5-4.5-2.5z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="16.8" cy="7.2" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

const SOCIAL_LINKS: { name: string; url: string | null; icon: (props: { className?: string }) => React.JSX.Element }[] = [
  { name: "X", url: "https://x.com/kintrusts", icon: TwitterIcon },
  { name: "Instagram", url: "https://www.instagram.com/kintrusts/", icon: InstagramIcon },
  { name: "Facebook", url: "https://www.facebook.com/profile.php?id=61591612148661", icon: FacebookIcon },
  { name: "YouTube", url: "https://www.youtube.com/channel/UCa0-KjNZ6YYrV5mVQ-DsiVw", icon: YoutubeIcon },
  { name: "LinkedIn", url: null, icon: LinkedInIcon },
];

// Legal/company links point at kintrusts.com's actual pages rather than
// duplicating hollow placeholders here — same company, same policies, and
// this app has no Terms/Privacy/Contact pages of its own.
const COLUMNS: { heading: string; links: { label: string; href: string; external?: boolean }[] }[] = [
  {
    heading: "Partner Portal",
    links: [
      { label: "Become a partner", href: "/sign-up" },
      { label: "Sign in", href: "/sign-in" },
      { label: "Tier pricing", href: "/#pricing" },
    ],
  },
  {
    heading: "KinTrusts",
    links: [
      { label: "kintrusts.com", href: "https://kintrusts.com", external: true },
      { label: "Wills bundle", href: "https://kintrusts.com/learn/what-is-a-will", external: true },
      { label: "Trusts bundle", href: "https://kintrusts.com/learn/what-is-a-trust", external: true },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Contact us", href: "https://kintrusts.com/contact", external: true },
      { label: "Privacy Policy", href: "https://kintrusts.com/privacy", external: true },
      { label: "Terms of Service", href: "https://kintrusts.com/terms", external: true },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-auto" style={{ borderTop: "1px solid var(--color-border)" }}>
      <div className="mx-auto grid w-full max-w-3xl grid-cols-2 gap-8 px-8 py-10 text-sm sm:grid-cols-4">
        {COLUMNS.map((col) => (
          <div key={col.heading}>
            <h3 className="brand-heading mb-3 text-xs font-semibold tracking-wide uppercase">
              {col.heading}
            </h3>
            <ul className="space-y-2">
              {col.links.map((link) =>
                link.external ? (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted hover:underline"
                    >
                      {link.label}
                    </a>
                  </li>
                ) : (
                  <li key={link.href}>
                    <Link href={link.href} className="text-muted hover:underline">
                      {link.label}
                    </Link>
                  </li>
                )
              )}
            </ul>
          </div>
        ))}

        <div>
          <h3 className="brand-heading mb-3 text-xs font-semibold tracking-wide uppercase">Social</h3>
          <ul className="space-y-2">
            {SOCIAL_LINKS.map((social) => {
              const Icon = social.icon;
              const content = (
                <span className="flex items-center gap-2">
                  <Icon className="h-4 w-4" />
                  {social.name}
                </span>
              );
              return (
                <li key={social.name}>
                  {social.url ? (
                    <a
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted hover:underline"
                    >
                      {content}
                    </a>
                  ) : (
                    <span className="text-muted inline-flex items-center gap-2 opacity-50" title="Coming soon">
                      {content}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div style={{ borderTop: "1px solid var(--color-border)" }}>
        <div className="text-muted mx-auto flex w-full max-w-3xl flex-col gap-2 px-8 py-5 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} KinTrusts. This is a self-help tool, not a substitute for a lawyer.</p>
          <p>KinTrusts Channel Partner Program.</p>
        </div>
      </div>
    </footer>
  );
}
