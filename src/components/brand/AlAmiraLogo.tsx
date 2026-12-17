import { useId } from "react";

type Variant = "light" | "dark";
type Layout = "horizontal" | "stacked";

type EmblemProps = {
  variant?: Variant;
  size?: number;
  className?: string;
  title?: string;
};

/**
 * Monogram emblem: a calligraphic Arabic "أ" set beneath a slender arch and a
 * three-point geometric crown, framed by a fine double ring.
 * - light: burgundy seal with champagne-gold linework (headers, light surfaces)
 * - dark: transparent seal with gold linework (footer, burgundy surfaces)
 */
export function AlAmiraEmblem({ variant = "light", size = 44, className, title = "Al-Amira" }: EmblemProps) {
  const uid = useId().replace(/:/g, "");
  const gold = `amira-gold-${uid}`;
  const sheen = `amira-sheen-${uid}`;
  const isLight = variant === "light";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}
      className={className}
    >
      <defs>
        <linearGradient id={gold} x1="12" y1="6" x2="52" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#E6CC9A" />
          <stop offset="0.45" stopColor="#C8A062" />
          <stop offset="1" stopColor="#9E7A40" />
        </linearGradient>
        <radialGradient id={sheen} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#6A2747" />
          <stop offset="1" stopColor="#4D1932" />
        </radialGradient>
      </defs>

      {/* Seal */}
      <circle cx="32" cy="32" r="31" fill={isLight ? `url(#${sheen})` : "none"} />
      <circle cx="32" cy="32" r="30" fill="none" stroke={`url(#${gold})`} strokeWidth="1" />
      <circle cx="32" cy="32" r="27.25" fill="none" stroke={`url(#${gold})`} strokeWidth="0.4" opacity="0.55" />

      {/* Crown: three slender points with pearl tips */}
      <g fill={`url(#${gold})`}>
        <path d="M25.6 17.4 L26.9 12.2 L29.6 15.3 L32 10.4 L34.4 15.3 L37.1 12.2 L38.4 17.4 Z" />
        <circle cx="26.9" cy="11.4" r="0.85" />
        <circle cx="32" cy="9.5" r="0.95" />
        <circle cx="37.1" cy="11.4" r="0.85" />
      </g>
      <rect x="25.4" y="18.2" width="13.2" height="0.6" rx="0.3" fill={`url(#${gold})`} />

      {/* Arch */}
      <path
        d="M20.5 50 V33.5 C20.5 26 25.6 21.6 32 20.4 C38.4 21.6 43.5 26 43.5 33.5 V50"
        fill="none"
        stroke={`url(#${gold})`}
        strokeWidth="0.75"
        strokeLinecap="round"
      />
      <line x1="17.5" y1="50" x2="46.5" y2="50" stroke={`url(#${gold})`} strokeWidth="0.75" strokeLinecap="round" />

      {/* Monogram */}
      <text
        x="32"
        y="45.2"
        textAnchor="middle"
        fontSize="25"
        fill={isLight ? "#F1E3C8" : `url(#${gold})`}
        style={{ fontFamily: "var(--font-amiri), 'Amiri', serif", fontWeight: 400 }}
      >
        أ
      </text>
    </svg>
  );
}

type LogoProps = {
  variant?: Variant;
  layout?: Layout;
  /** Emblem size in px. The wordmark scales with it. */
  size?: number;
  /** Hide the wordmark and render the emblem only. */
  markOnly?: boolean;
  className?: string;
};

/** Full logo: emblem plus a bilingual wordmark (الأميرة / AL-AMIRA). */
export function AlAmiraLogo({
  variant = "light",
  layout = "horizontal",
  size = 44,
  markOnly = false,
  className = "",
}: LogoProps) {
  if (markOnly) return <AlAmiraEmblem variant={variant} size={size} className={className} />;

  const isLight = variant === "light";
  const arabicColor = isLight ? "text-primary" : "text-[#F7EFE6]";
  const latinColor = isLight ? "text-ink-soft" : "text-gold";
  const ruleColor = isLight ? "bg-gold/70" : "bg-gold/60";
  const stacked = layout === "stacked";

  return (
    <span
      className={`inline-flex items-center ${stacked ? "flex-col gap-3 text-center" : "gap-3"} ${className}`}
      aria-label="الأميرة · AL-AMIRA"
      role="img"
    >
      <AlAmiraEmblem variant={variant} size={stacked ? size * 1.5 : size} title="" />
      <span className={`flex flex-col ${stacked ? "items-center" : "items-start"} leading-none`} aria-hidden>
        <span
          lang="ar"
          className={`${arabicColor} font-bold`}
          style={{
            fontFamily: "var(--font-amiri), serif",
            fontSize: (stacked ? size * 0.78 : size * 0.6) + "px",
            lineHeight: 1.15,
          }}
        >
          الأميرة
        </span>
        <span className={`flex items-center gap-1.5 ${latinColor}`} style={{ marginTop: size * 0.06 + "px" }}>
          <span className={`h-px w-3 ${ruleColor}`} />
          <span
            lang="en"
            className="font-semibold"
            style={{
              fontFamily: "var(--font-cormorant), serif",
              fontSize: (stacked ? size * 0.3 : size * 0.25) + "px",
              letterSpacing: "0.34em",
              paddingInlineStart: "0.34em",
            }}
          >
            AL-AMIRA
          </span>
          <span className={`h-px w-3 ${ruleColor}`} />
        </span>
      </span>
    </span>
  );
}

export default AlAmiraLogo;
