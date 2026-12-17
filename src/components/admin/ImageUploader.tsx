"use client";

/* eslint-disable @next/next/no-img-element -- admin previews of arbitrary uploaded URLs */
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { compressToWebp } from "@/lib/images/webp";
import { removeObjects, uploadWebp } from "@/lib/supabase/storage";
import { inputClass } from "./ui";

export type UploadedImage = { url: string; storage_path: string | null; color_key: string | null };

/**
 * Multi-image uploader: compresses to WebP client-side, uploads to Storage, reorders and removes.
 * Images uploaded in this session and removed before saving are deleted from Storage right away;
 * previously saved ones are cleaned up by the save action once the product no longer references them.
 */
export function ImageUploader({
  images,
  onChange,
  folder,
  colors,
  multiple = true,
}: {
  images: UploadedImage[];
  onChange: (images: UploadedImage[]) => void;
  folder: string;
  colors?: { key: string; label: string }[];
  multiple?: boolean;
}) {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const fresh = useRef(new Set<string>());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    const added: UploadedImage[] = [];
    try {
      for (const file of Array.from(files).slice(0, multiple ? 20 : 1)) {
        const blob = await compressToWebp(file);
        const { url, path } = await uploadWebp(blob, folder);
        fresh.current.add(path);
        added.push({ url, storage_path: path, color_key: null });
      }
    } catch {
      setError(t.admin.products.errors.upload_failed);
    } finally {
      if (added.length) {
        if (multiple) onChange([...images, ...added]);
        else {
          const prev = images[0]?.storage_path;
          if (prev && fresh.current.has(prev)) void removeObjects([prev]);
          onChange(added.slice(0, 1));
        }
      }
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= images.length) return;
    const next = [...images];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  const remove = (i: number) => {
    const img = images[i];
    if (img.storage_path && fresh.current.has(img.storage_path)) {
      fresh.current.delete(img.storage_path);
      void removeObjects([img.storage_path]);
    }
    onChange(images.filter((_, k) => k !== i));
  };

  return (
    <div className="space-y-3">
      {images.length > 0 ? (
        <ul className={`grid gap-3 ${multiple ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4" : "grid-cols-1 sm:max-w-sm"}`}>
          {images.map((img, i) => (
            <li key={`${img.url}-${i}`} className="overflow-hidden rounded-2xl border border-border bg-muted">
              <div className="relative">
                <img src={img.url} alt="" className={`w-full object-cover ${multiple ? "aspect-[3/4]" : "aspect-[1.55]"}`} />
                {multiple && i === 0 && (
                  <span className="absolute start-2 top-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">1</span>
                )}
              </div>
              <div className="space-y-2 bg-surface p-2">
                {colors && colors.length > 0 && (
                  <select
                    aria-label={t.admin.products.fields.imageColor}
                    value={img.color_key ?? ""}
                    onChange={(e) => onChange(images.map((x, k) => (k === i ? { ...x, color_key: e.target.value || null } : x)))}
                    className={`${inputClass} py-1.5 text-xs`}
                  >
                    <option value="">{t.admin.products.fields.anyColor}</option>
                    {colors.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                )}
                <div className="flex items-center justify-between gap-1">
                  {multiple ? (
                    <div className="flex gap-1">
                      <IconBtn label={t.admin.ui.moveUp} onClick={() => move(i, -1)} disabled={i === 0}>
                        <ArrowUp className="size-4 rtl:rotate-0" />
                      </IconBtn>
                      <IconBtn label={t.admin.ui.moveDown} onClick={() => move(i, 1)} disabled={i === images.length - 1}>
                        <ArrowDown className="size-4" />
                      </IconBtn>
                    </div>
                  ) : (
                    <span />
                  )}
                  <IconBtn label={t.admin.ui.remove} onClick={() => remove(i)} danger>
                    <Trash2 className="size-4" />
                  </IconBtn>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-ink-soft">{t.admin.products.fields.noImages}</p>
      )}

      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => pick(e.target.files)}
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-dashed border-gold bg-gold-soft/20 px-5 text-sm font-bold text-ink transition-colors hover:bg-gold-soft/40 disabled:opacity-60"
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
        {busy ? t.admin.products.fields.uploading : multiple ? t.admin.products.fields.upload : t.admin.settingsPage.changeImage}
      </button>
      {error && <p className="text-sm font-semibold text-primary">{error}</p>}
    </div>
  );
}

function IconBtn({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`grid size-11 place-items-center rounded-full border border-border text-ink-soft transition-colors disabled:opacity-30 ${
        danger ? "hover:border-primary hover:text-primary" : "hover:bg-muted hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}
