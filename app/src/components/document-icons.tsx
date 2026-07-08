// Simple hand-drawn line icons (no icon-library dependency) — one per
// bundled document type, used on the dashboard so the 5 documents are
// visually distinguishable at a glance rather than reading as one long list.
const ICON_PROPS = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function WillIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <path d="M6 3h9l3 3v15a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
      <path d="M15 3v3h3" />
      <path d="M8 10h8M8 13h8M8 16h5" />
    </svg>
  );
}

function PoaIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M3 12h18" />
    </svg>
  );
}

function HealthcarePoaIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  );
}

function AdvanceDirectiveIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <rect x="9" y="2" width="6" height="4" rx="1" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

function HipaaIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <rect x="7" y="11" width="10" height="9" rx="1.5" />
      <circle cx="12" cy="15" r="1.2" fill="currentColor" stroke="none" />
      <path d="M9.5 11V9a2.5 2.5 0 0 1 5 0v2" />
    </svg>
  );
}

function TrustIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <rect x="4" y="8" width="16" height="12" rx="1.5" />
      <path d="M4 8l8-5 8 5" />
      <path d="M9 12v4M12 12v4M15 12v4" />
    </svg>
  );
}

function CertificateIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <rect x="4" y="4" width="16" height="12" rx="1.5" />
      <path d="M7 8h10M7 11h7" />
      <circle cx="9" cy="18" r="2.2" />
      <path d="M7.5 19.5L6 22l3-1 3 1-1.5-2.5" />
    </svg>
  );
}

function TransferIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <path d="M4 8h13M17 8l-3-3M17 8l-3 3" />
      <path d="M20 16H7M7 16l3-3M7 16l3 3" />
    </svg>
  );
}

const DOCUMENT_ICONS: Record<string, (props: { className?: string }) => React.JSX.Element> = {
  last_will: WillIcon,
  durable_poa: PoaIcon,
  healthcare_poa: HealthcarePoaIcon,
  advance_directive: AdvanceDirectiveIcon,
  hipaa_authorization: HipaaIcon,
  rlt: TrustIcon,
  pour_over_will: WillIcon,
  certificate_of_trust: CertificateIcon,
  personal_property_assignment: TransferIcon,
};

export function DocumentIcon({ documentType, className }: { documentType: string; className?: string }) {
  const Icon = DOCUMENT_ICONS[documentType] ?? WillIcon;
  return <Icon className={className} />;
}
