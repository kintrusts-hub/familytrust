// Chart building blocks for /admin/analytics — plain HTML/CSS bars per the
// dataviz skill (references/marks-and-anatomy.md): bars capped at 24px thick,
// 4px rounded data-end, 2px gap between bars, value labeled at the tip,
// recessive baseline. Colors come from references/palette.md's categorical/
// sequential slots, defined as CSS custom properties in AnalyticsStyles so
// light/dark swap in one place. No client JS — SVG-free, server component,
// native <title> attributes stand in for hover tooltips.

export function AnalyticsStyles() {
  return (
    <style>{`
      .viz-root {
        --surface-1: #fcfcfb;
        --text-primary: #0b0b0b;
        --text-secondary: #52514e;
        --text-muted: #898781;
        --gridline: #e1e0d9;
        --baseline: #c3c2b7;
        --series-blue: #2a78d6;
        --series-aqua: #1baf7a;
        --funnel-1: #86b6ef;
        --funnel-2: #5598e7;
        --funnel-3: #2a78d6;
        --funnel-4: #1c5cab;
      }
      @media (prefers-color-scheme: dark) {
        .viz-root {
          --surface-1: #1a1a19;
          --text-primary: #ffffff;
          --text-secondary: #c3c2b7;
          --text-muted: #898781;
          --gridline: #2c2c2a;
          --baseline: #383835;
          --series-blue: #3987e5;
          --series-aqua: #199e70;
        }
      }
    `}</style>
  );
}

export function StatCard({ label, value, sublabel }: { label: string; value: string; sublabel?: string }) {
  return (
    <div className="viz-root module-panel p-4" style={{ background: "var(--surface-1)" }}>
      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold" style={{ color: "var(--text-primary)" }}>
        {value}
      </p>
      {sublabel && (
        <p className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
          {sublabel}
        </p>
      )}
    </div>
  );
}

type HBarDatum = { label: string; value: number; color?: string; title?: string };

// Horizontal bars — one series, growing right from a baseline label column.
// Used for: plans-by-status funnel, plans-by-state, categorical 2-series
// comparisons (each datum can carry its own color for the categorical case).
export function HorizontalBarChart({
  data,
  formatValue,
  defaultColor = "var(--series-blue)",
}: {
  data: HBarDatum[];
  formatValue: (n: number) => string;
  defaultColor?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="viz-root space-y-1.5">
      {data.map((d) => (
        <div key={d.label} className="flex items-center gap-2 text-sm" title={d.title}>
          <span className="w-28 shrink-0 truncate text-right" style={{ color: "var(--text-secondary)" }}>
            {d.label}
          </span>
          <span className="relative h-6 flex-1" style={{ background: "var(--gridline)", borderRadius: 4 }}>
            <span
              className="absolute top-0 left-0 h-6"
              style={{
                width: `${(d.value / max) * 100}%`,
                background: d.color ?? defaultColor,
                borderRadius: 4,
                minWidth: d.value > 0 ? 4 : 0,
              }}
            />
          </span>
          <span className="w-16 shrink-0 text-xs font-medium" style={{ color: "var(--text-primary)" }}>
            {formatValue(d.value)}
          </span>
        </div>
      ))}
      {!data.length && (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          No data yet.
        </p>
      )}
    </div>
  );
}

type VBarDatum = { label: string; value: number };

// Vertical columns — time series (revenue by month, signups by month). Single
// hue (sequential), never dual-axis — see anti-patterns.md.
export function VerticalBarChart({
  data,
  formatValue,
  color = "var(--series-blue)",
}: {
  data: VBarDatum[];
  formatValue: (n: number) => string;
  color?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="viz-root">
      <div className="flex h-40 items-end gap-2">
        {data.map((d) => (
          <div key={d.label} className="flex flex-1 flex-col items-center justify-end gap-1" title={formatValue(d.value)}>
            <span className="text-[10px] font-medium" style={{ color: "var(--text-primary)" }}>
              {d.value > 0 ? formatValue(d.value) : ""}
            </span>
            <div
              className="w-full max-w-6"
              style={{
                height: `${Math.max(2, (d.value / max) * 130)}px`,
                background: color,
                borderRadius: "4px 4px 0 0",
              }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-2 border-t" style={{ borderColor: "var(--baseline)" }}>
        {data.map((d) => (
          <span
            key={d.label}
            className="flex-1 pt-1 text-center text-[10px]"
            style={{ color: "var(--text-muted)" }}
          >
            {d.label}
          </span>
        ))}
      </div>
      {!data.length && (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          No data yet.
        </p>
      )}
    </div>
  );
}

// Two-series legend swatch — dataviz skill: "a legend is always present for
// two or more series," never rely on color-matching alone.
export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="viz-root mb-2 flex gap-4 text-xs" style={{ color: "var(--text-secondary)" }}>
      {items.map((item) => (
        <span key={item.label} className="flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ background: item.color }}
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}
