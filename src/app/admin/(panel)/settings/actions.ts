"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { IMAGE_BUCKET } from "@/lib/supabase/storage-bucket";
import type { SizeGuide } from "@/lib/catalog";

export type SettingsInput = {
  store_name_ar: string;
  store_name_en: string;
  whatsapp_number: string;
  currency_code: string;
  currency_symbol: string;
  currency_position: "before" | "after";
  delivery_fee: number;
  free_delivery_enabled: boolean;
  free_delivery_threshold: number;
  promo_text_ar: string;
  promo_text_en: string;
  hero_badge_ar: string;
  hero_badge_en: string;
  hero_title_ar: string;
  hero_title_en: string;
  hero_subtitle_ar: string;
  hero_subtitle_en: string;
  hero_image_url: string;
  hero_image_path: string | null;
  size_guide: SizeGuide;
};

export type SettingsResult = { ok: true } | { ok: false; error: string };

const s = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function saveSettings(input: SettingsInput): Promise<SettingsResult> {
  const whatsapp = s(input.whatsapp_number, 20);
  if (!/^[0-9]{8,15}$/.test(whatsapp)) return { ok: false, error: "invalid_whatsapp" };
  const code = s(input.currency_code, 3).toUpperCase();
  const symbol = s(input.currency_symbol, 5);
  if (!/^[A-Z]{3}$/.test(code) || !symbol) return { ok: false, error: "invalid_currency" };
  const fee = Number(input.delivery_fee);
  const threshold = Number(input.free_delivery_threshold);
  if (!Number.isFinite(fee) || fee < 0 || !Number.isFinite(threshold) || threshold < 0) return { ok: false, error: "invalid_amount" };

  const g = input.size_guide;
  const keys = new Set(["bust", "waist", "hip", "length"]);
  if (
    !g ||
    !Array.isArray(g.columns) ||
    !Array.isArray(g.rows) ||
    g.rows.length > 20 ||
    !g.columns.every((c) => keys.has(c.key)) ||
    !g.rows.every((r) => typeof r.size === "string" && r.size.trim() !== "")
  ) {
    return { ok: false, error: "invalid_guide" };
  }
  const size_guide: SizeGuide = {
    columns: g.columns.map((c) => ({ key: c.key, label_ar: s(c.label_ar, 30), label_en: s(c.label_en, 30) })),
    rows: g.rows.map((r) => {
      const row: Record<string, string> = { size: s(r.size, 12) };
      for (const c of g.columns) row[c.key] = s(r[c.key], 20);
      return row as SizeGuide["rows"][number];
    }),
    note_ar: s(g.note_ar, 300),
    note_en: s(g.note_en, 300),
  };

  const heroUrl = s(input.hero_image_url, 500);
  const supabase = await createClient();
  const { data: before } = await supabase.from("store_settings").select("hero_image_path").eq("id", 1).single();

  const { error, count } = await supabase
    .from("store_settings")
    .update(
      {
        store_name_ar: s(input.store_name_ar, 60),
        store_name_en: s(input.store_name_en, 60),
        whatsapp_number: whatsapp,
        currency_code: code,
        currency_symbol: symbol,
        currency_position: input.currency_position === "before" ? "before" : "after",
        delivery_fee: fee,
        free_delivery_enabled: !!input.free_delivery_enabled,
        free_delivery_threshold: threshold,
        promo_text_ar: s(input.promo_text_ar, 80),
        promo_text_en: s(input.promo_text_en, 80),
        hero_badge_ar: s(input.hero_badge_ar, 60),
        hero_badge_en: s(input.hero_badge_en, 60),
        hero_title_ar: s(input.hero_title_ar, 120),
        hero_title_en: s(input.hero_title_en, 120),
        hero_subtitle_ar: s(input.hero_subtitle_ar, 300),
        hero_subtitle_en: s(input.hero_subtitle_en, 300),
        hero_image_url: heroUrl || "/images/hero.webp",
        hero_image_path: heroUrl ? input.hero_image_path : null,
        size_guide,
      },
      { count: "exact" },
    )
    .eq("id", 1);
  if (error || count === 0) {
    console.error("saveSettings failed", error);
    return { ok: false, error: "unknown" };
  }

  const oldPath = before?.hero_image_path;
  if (oldPath && oldPath !== input.hero_image_path) await supabase.storage.from(IMAGE_BUCKET).remove([oldPath]);

  revalidatePath("/", "layout");
  return { ok: true };
}
