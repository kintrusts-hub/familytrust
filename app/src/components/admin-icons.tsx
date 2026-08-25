// Same hand-drawn line-icon pattern as document-icons.tsx — one per admin
// nav tab, so the bar reads as buttons rather than a row of plain text
// links.
const ICON_PROPS = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function PlansIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <rect x="4" y="3" width="16" height="18" rx="1.5" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </svg>
  );
}

export function CustomersIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <circle cx="9" cy="8" r="3.25" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
      <path d="M16 4.5c1.7.4 3 2 3 3.9 0 1.9-1.3 3.5-3 3.9" />
      <path d="M21 20c0-2.8-2-5.1-4.7-5.8" />
    </svg>
  );
}

export function OrdersIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <path d="M5 4h14l-1 15a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 4z" />
      <path d="M9 4a3 3 0 0 1 6 0" />
      <path d="M12 9v6M9.5 11.5h5M9.5 13.5h5" />
    </svg>
  );
}

export function DocumentHealthIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <path d="M12 21c-5-3-8-6.5-8-10.5A5.5 5.5 0 0 1 12 7a5.5 5.5 0 0 1 8 3.5C20 14.5 17 18 12 21z" />
      <path d="M8.5 12h2l1.5-2.5 1.5 3.5 1-1.5h2" />
    </svg>
  );
}

export function HouseholdsIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <path d="M4 11l8-6.5L20 11" />
      <path d="M6 10v9a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-9" />
      <path d="M10 20v-5h4v5" />
    </svg>
  );
}

export function LegalRulesIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <path d="M12 3v18M7 6h10" />
      <path d="M7 6l-3 6a3 3 0 0 0 6 0l-3-6zM17 6l-3 6a3 3 0 0 0 6 0l-3-6z" />
      <path d="M9 21h6" />
    </svg>
  );
}

export function ChannelPartnersIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <rect x="3" y="10" width="7" height="10" rx="1" />
      <rect x="14" y="6" width="7" height="14" rx="1" />
      <path d="M6.5 14v.01M17.5 10v.01M17.5 13v.01" />
    </svg>
  );
}

export function AnalyticsIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <path d="M4 20V10M12 20V4M20 20v-7" />
      <path d="M3 20h18" />
    </svg>
  );
}

export function DirectorsIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <circle cx="12" cy="7" r="3.25" />
      <path d="M5.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5" />
      <path d="M12 3v1M12 3l1.5 1M12 3l-1.5 1" />
    </svg>
  );
}
