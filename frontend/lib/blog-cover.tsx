import { ImageResponse } from "next/og";

export const BLOG_COVER_SIZE = { width: 1200, height: 630 };
export const BLOG_COVER_CONTENT_TYPE = "image/png";

type IconKind = "shield" | "battery" | "plug" | "gear" | "certificate" | "phone" | "search" | "bolt";

const ACCENTS = [
  { name: "blue", main: "#3B82F6", glow: "#1D4ED8", soft: "#93C5FD" },
  { name: "cyan", main: "#22D3EE", glow: "#0891B2", soft: "#A5F3FC" },
  { name: "emerald", main: "#34D399", glow: "#059669", soft: "#A7F3D0" },
  { name: "amber", main: "#FBBF24", glow: "#D97706", soft: "#FDE68A" },
  { name: "violet", main: "#A78BFA", glow: "#7C3AED", soft: "#DDD6FE" },
  { name: "rose", main: "#FB7185", glow: "#E11D48", soft: "#FECDD3" },
];

function hashString(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

function pickIcon(tags: string[], title: string): { kind: IconKind; label: string } {
  const hay = [...tags, title].join(" ").toLowerCase();
  if (/(safety|hv|high-voltage|high voltage|ppe|lockout|hazard)/.test(hay)) return { kind: "shield", label: "EV Safety" };
  if (/(battery|bms|cell|lithium|soc|soh)/.test(hay)) return { kind: "battery", label: "Battery Systems" };
  if (/(charg|charger|charging|connector|ccs|type-2|ac\b|dc\b)/.test(hay)) return { kind: "plug", label: "Charging" };
  if (/(motor|drive|inverter|powertrain|gear|torque)/.test(hay)) return { kind: "gear", label: "Drive Systems" };
  if (/(certif|credential|exam|qualification)/.test(hay)) return { kind: "certificate", label: "Certification" };
  if (/(app|mobile|software|digital|platform)/.test(hay)) return { kind: "phone", label: "EV Tech" };
  if (/(diagnos|fault|scan|troubleshoot|search|inspect)/.test(hay)) return { kind: "search", label: "Diagnostics" };
  return { kind: "bolt", label: tags[0] ? formatLabel(tags[0]) : "EV Academy" };
}

function formatLabel(tag: string): string {
  return tag
    .split(/[-\s]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function Icon({ kind, color }: { kind: IconKind; color: string }) {
  const common = { width: 96, height: 96, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  // simple inline icons (lucide-like paths)
  if (kind === "shield") return (
    <svg {...common}><path d="M12 3l7 3v5c0 5-3 7.5-7 9-4-1.5-7-4-7-9V6l7-3z" fill={color} fillOpacity="0.12" /><path d="M9 12l2 2 4-5" /></svg>
  );
  if (kind === "battery") return (
    <svg {...common}><rect x="3" y="7" width="17" height="10" rx="2" fill={color} fillOpacity="0.12" /><path d="M22 10v4" /><path d="M7 11v2M11 10v4M15 11v2" /></svg>
  );
  if (kind === "plug") return (
    <svg {...common}><path d="M9 3v4M15 3v4" /><path d="M7 7h10v4a5 5 0 01-10 0V7z" fill={color} fillOpacity="0.12" /><path d="M12 16v5" /></svg>
  );
  if (kind === "gear") return (
    <svg {...common}><circle cx="12" cy="12" r="3" fill={color} fillOpacity="0.12" /><path d="M19.4 15a1 1 0 00.2 1.8l.1.1a2 2 0 01-2.8 2.8l-.1-.1a1 1 0 00-1.8.2 1 1 0 00-.2.6V20a2 2 0 01-4 0v-.1a1 1 0 00-1.8-.2 1 1 0 00-1.8-.2l-.1.1a2 2 0 01-2.8-2.8l.1-.1a1 1 0 00-.2-1.8 1 1 0 00-.6-.2H4a2 2 0 010-4h.1a1 1 0 00.2-1.8l-.1-.1a2 2 0 012.8-2.8l.1.1a1 1 0 001.8-.2 1 1 0 00.2-.6V4a2 2 0 014 0v.1a1 1 0 001.8.2 1 1 0 001.8.2l.1-.1a2 2 0 012.8 2.8l-.1.1a1 1 0 00.2 1.8 1 1 0 00.6.2H20a2 2 0 010 4h-.1a1 1 0 00-.5.2z" /></svg>
  );
  if (kind === "certificate") return (
    <svg {...common}><circle cx="12" cy="9" r="5" fill={color} fillOpacity="0.12" /><path d="M8.5 13.5L7 22l5-2 5 2-1.5-8.5" /><path d="M9.5 9l1.8 1.8 3.7-3.8" /></svg>
  );
  if (kind === "phone") return (
    <svg {...common}><rect x="7" y="3" width="10" height="18" rx="2" fill={color} fillOpacity="0.12" /><path d="M10 17h4" /></svg>
  );
  if (kind === "search") return (
    <svg {...common}><circle cx="11" cy="11" r="6" fill={color} fillOpacity="0.12" /><path d="M20 20l-4.2-4.2" /><path d="M8 11h6M11 8v6" /></svg>
  );
  // bolt
  return (
    <svg {...common}><path d="M13 2L4 14h7l-1 8 10-12h-7z" fill={color} fillOpacity="0.18" /></svg>
  );
}

function CircuitPattern({ color, variant }: { color: string; variant: number }) {
  // A few deterministic abstract circuit-line patterns.
  const opacity = 0.22;
  const stroke = color;
  const common = { stroke, strokeWidth: 2, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  // base grid of circuit traces on the right side
  const nodes: Array<[number, number]> = variant % 2 === 0
    ? [[760,120],[920,120],[1040,220],[1040,380],[900,480],[760,360],[640,480],[520,380]]
    : [[700,100],[980,100],[1100,260],[980,420],[780,520],[620,420],[520,260],[640,160]];
  return (
    <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", inset: 0 }}>
      <g opacity={opacity}>
        {/* horizontal/vertical traces */}
        <path {...common} d={`M${nodes[0][0]} ${nodes[0][1]} H${nodes[1][0]} L${nodes[2][0]} ${nodes[2][1]} V${nodes[3][1]} L${nodes[4][0]} ${nodes[4][1]} H${nodes[5][0]} L${nodes[6][0]} ${nodes[6][1]} L${nodes[7][0]} ${nodes[7][1]} Z`} />
        <path {...common} d={`M${nodes[1][0]} ${nodes[1][1]} L${nodes[5][0]} ${nodes[5][1]}`} />
        <path {...common} d={`M${nodes[2][0]} ${nodes[2][1]} H860 V${nodes[5][1]}`} />
        <path {...common} d={`M${nodes[7][0]} ${nodes[7][1]} V${nodes[0][1]}`} />
        <path {...common} d="M80 560 H360 L420 500 H620" />
        <path {...common} d="M1120 560 H860 L800 500 H680" />
        <path {...common} d="M80 70 H260 L320 130 H480" />
        {/* nodes */}
        {nodes.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="6" fill="#0A0A0A" stroke={stroke} strokeWidth="2" />
            <circle cx={x} cy={y} r="2" fill={stroke} />
          </g>
        ))}
        {[[360,560],[620,500],[860,560],[260,70],[480,130]].map(([x,y],i)=>(
          <circle key={`d${i}`} cx={x} cy={y} r="4" fill="#0A0A0A" stroke={stroke} strokeWidth="2" />
        ))}
        {/* small chips */}
        <rect x="900" y="270" width="70" height="44" rx="6" fill="#0A0A0A" stroke={stroke} strokeWidth="2" />
        <rect x="910" y="280" width="10" height="24" rx="2" fill={stroke} fillOpacity="0.25" />
        <rect x="926" y="280" width="10" height="24" rx="2" fill={stroke} fillOpacity="0.25" />
        <rect x="942" y="280" width="10" height="24" rx="2" fill={stroke} fillOpacity="0.25" />
      </g>
      {/* faint dots */}
      <g opacity={0.12} fill={stroke}>
        {Array.from({ length: 60 }).map((_, i) => {
          const x = (i * 137) % 1200;
          const y = (i * 89) % 630;
          return <circle key={i} cx={x} cy={y} r={(i % 3) + 1} />;
        })}
      </g>
    </svg>
  );
}

export function renderBlogCoverImage(opts: { title: string; slug: string; tags?: string[] }) {
  const title = (opts.title || "EV Academy Blog").trim() || "EV Academy Blog";
  const slug = opts.slug || "post";
  const tags = opts.tags || [];
  const h = hashString(slug);
  const accent = ACCENTS[h % ACCENTS.length];
  const { kind, label } = pickIcon(tags, title);
  const variant = h % 4;

  // scale title size based on length
  const titleSize = title.length > 70 ? 48 : title.length > 48 ? 56 : 64;
  const lineHeight = 1.15;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundColor: "#0A0A0A",
          color: "#F5F5F5",
          fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif",
          overflow: "hidden",
        }}
      >
        <CircuitPattern color={accent.main} variant={variant} />

        {/* accent glow */}
        <div style={{ position: "absolute", right: 120, top: 120, width: 420, height: 420, borderRadius: 9999, backgroundColor: accent.glow, opacity: 0.18 }} />
        <div style={{ position: "absolute", left: -60, bottom: -60, width: 320, height: 320, borderRadius: 9999, backgroundColor: accent.main, opacity: 0.10 }} />

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 64px", width: "100%", height: "100%", position: "relative" }}>
          {/* top bar */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 26, height: 26, borderRadius: 9999, backgroundColor: "#1E3A5F" }}>
                <div style={{ width: 12, height: 12, borderRadius: 9999, backgroundColor: accent.main }} />
              </div>
              <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: 0.5, color: "#F5F5F5" }}>EV Academy</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", padding: "10px 18px", borderRadius: 9999, border: `1px solid ${accent.main}55`, backgroundColor: "#111827", color: accent.soft, fontSize: 22, fontWeight: 600 }}>
              {label}
            </div>
          </div>

          {/* main */}
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 40 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 24, maxWidth: 820 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 44, height: 4, backgroundColor: accent.main, borderRadius: 9999 }} />
                <span style={{ fontSize: 22, color: "#9CA3AF", letterSpacing: 2, textTransform: "uppercase" }}>Blog</span>
              </div>
              <div style={{ fontSize: titleSize, fontWeight: 800, lineHeight, letterSpacing: -1, color: "#F9FAFB" }}>
                {title}
              </div>
              <div style={{ fontSize: 24, color: "#9CA3AF" }}>Practical EV safety, diagnostics &amp; training</div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 200, height: 200, borderRadius: 28, backgroundColor: "#111827", border: `2px solid ${accent.main}55` }}>
              <Icon kind={kind} color={accent.main} />
            </div>
          </div>

          {/* bottom */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
            <span style={{ fontSize: 20, color: "#6B7280" }}>ev-academy-1fed.vercel.app</span>
            <div style={{ display: "flex", gap: 8 }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{ width: i === 0 ? 28 : 8, height: 8, borderRadius: 9999, backgroundColor: i === 0 ? accent.main : "#374151" }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    ),
    { ...BLOG_COVER_SIZE }
  );
}
