import ar from "./dictionaries/ar";
import en from "./dictionaries/en";
import type { Locale } from "./config";
import type { Dictionary } from "./types";

export * from "./config";
export type { Dictionary } from "./types";

export const dictionaries: Record<Locale, Dictionary> = { ar, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

/**
 * Picks the localized column from a bilingual DB row (`name_ar` / `name_en`),
 * falling back to the other language when one side is empty.
 */
export function localized<K extends string>(
  row: Partial<Record<`${K}_ar` | `${K}_en`, string | null>>,
  field: K,
  locale: Locale,
): string {
  const other: Locale = locale === "ar" ? "en" : "ar";
  return row[`${field}_${locale}`] || row[`${field}_${other}`] || "";
}
