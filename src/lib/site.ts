/** Absolute site origin for metadata, sitemap and robots: NEXT_PUBLIC_SITE_URL → Vercel URL → localhost. */
export function siteUrl(): URL {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
    process.env.VERCEL_URL ||
    "http://localhost:3000";
  return new URL(/^https?:\/\//.test(raw) ? raw : `https://${raw}`);
}

/** Trims text to a meta-description length on a word boundary. */
export function clip(text: string, max = 160): string {
  const s = text.replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 80 ? cut.lastIndexOf(" ") : cut.length)}…`;
}
