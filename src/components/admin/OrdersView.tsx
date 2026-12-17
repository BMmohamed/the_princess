"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, CheckCircle2, ChevronLeft, ClipboardCopy, Clock, Link2, Loader2, PackageCheck, Search, ShieldCheck, ShieldX, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import type { Locale } from "@/lib/i18n/config";
import { cleanupStaleOrders, setOrderStatus } from "@/app/admin/(panel)/orders/actions";
import { formatPrice } from "@/lib/catalog";

type Status = "pending" | "confirmed" | "shipped" | "completed" | "cancelled";

export type AdminOrderRow = {
  id: string;
  order_code: string;
  status: Status;
  customer_name: string;
  customer_phone: string;
  total: number | string;
  currency_code: string;
  currency_symbol: string;
  created_at: string;
};

export type AdminOrder = AdminOrderRow & {
  customer_address: string;
  customer_note: string;
  locale: Locale;
  subtotal: number | string;
  delivery_fee: number | string;
  whatsapp_message: string;
  inventory_deducted: boolean;
  replaces_order_code: string | null;
  order_items: {
    id: string;
    name_ar: string;
    name_en: string;
    color_ar: string;
    color_en: string;
    size: string;
    unit_price: number | string;
    quantity: number;
    line_total: number | string;
  }[];
  order_status_events: { id: number; from_status: Status | null; to_status: Status; reason: string | null; created_at: string }[];
};

const NEXT: Record<Status, Exclude<Status, "pending">[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["completed"],
  completed: [],
  cancelled: [],
};

const STATUS_STYLE: Record<Status, string> = {
  pending: "bg-gold-soft/60 text-ink",
  confirmed: "bg-primary text-white",
  shipped: "bg-rose text-primary",
  completed: "bg-muted text-ink",
  cancelled: "bg-muted text-ink-soft line-through",
};

const normalize = (s: string) => s.replace(/\r\n/g, "\n").replace(/[‎‏‪-‮⁦-⁩]/g, "").trim();

const money = (amount: number | string, symbol: string, locale: Locale) => formatPrice(Number(amount), locale, { currency_symbol: symbol });

function date(iso: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : "en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

const STALE_MS = 24 * 60 * 60 * 1000;
const isStale = (o: { status: Status; created_at: string }) => o.status === "pending" && Date.now() - new Date(o.created_at).getTime() > STALE_MS;

function StatusPill({ status, stale }: { status: Status; stale?: boolean }) {
  const { t } = useI18n();
  return (
    <span className="inline-flex flex-wrap items-center justify-end gap-1">
      {stale && (
        <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold text-ink-soft">
          <Clock className="size-3" aria-hidden />
          {t.admin.stale}
        </span>
      )}
      <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLE[status]}`}>{t.admin.status[status]}</span>
    </span>
  );
}

function CleanupButton({ count }: { count: number }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<string | null>(null);
  if (count === 0 && !result) return null;
  const run = () => {
    if (!window.confirm(t.admin.cleanupConfirm.replace("{n}", String(count)))) return;
    startTransition(async () => {
      const res = await cleanupStaleOrders();
      setResult(res.ok ? t.admin.cleanupDone.replace("{n}", String(res.count)) : (t.admin.errors[res.error as keyof typeof t.admin.errors] ?? t.admin.errors.unknown));
      router.refresh();
    });
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      {count > 0 && (
        <button
          type="button"
          onClick={run}
          disabled={pending}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4 text-gold" />}
          {t.admin.cleanupStale}
          <span className="rounded-full bg-muted px-2 text-xs">{count}</span>
        </button>
      )}
      {result && <span className="text-xs text-ink-soft">{result}</span>}
    </div>
  );
}

export function OrdersView({
  orders,
  selected,
  q,
  status,
  staleCount,
}: {
  orders: AdminOrderRow[];
  selected: AdminOrder | null;
  q: string;
  status: string;
  staleCount: number;
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const [term, setTerm] = useState(q);

  const href = (params: Record<string, string>) => {
    const sp = new URLSearchParams();
    const merged = { q, status, ...params };
    for (const [k, v] of Object.entries(merged)) if (v) sp.set(k, v);
    const s = sp.toString();
    return s ? `${pathname}?${s}` : pathname;
  };

  const filters: ("" | Status)[] = ["", "pending", "confirmed", "shipped", "completed", "cancelled"];

  return (
    <main className="container-page py-6 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-ink">{t.admin.orders}</h1>
        <CleanupButton count={staleCount} />
      </div>

      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          router.push(href({ q: term.trim(), id: "" }));
        }}
      >
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-ink-soft" />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder={t.admin.search}
            aria-label={t.admin.search}
            className="min-h-12 w-full rounded-full border border-border bg-surface ps-11 pe-4 text-sm text-ink outline-none focus:border-gold"
          />
        </label>
        <button type="submit" className="min-h-12 rounded-full bg-primary px-6 text-sm font-bold text-white hover:bg-primary-hover">
          {t.admin.searchButton}
        </button>
      </form>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {filters.map((f) => (
          <Link
            key={f || "all"}
            href={href({ status: f, id: "" })}
            className={`inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition-colors ${
              status === f ? "bg-primary text-white" : "bg-muted text-ink-soft hover:text-ink"
            }`}
          >
            {f ? t.admin.status[f] : t.admin.all}
          </Link>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <section className={`${selected ? "hidden lg:block" : ""}`}>
          {orders.length === 0 ? (
            <p className="rounded-3xl border border-border bg-surface p-8 text-center text-sm text-ink-soft">{t.admin.noOrders}</p>
          ) : (
            <ul className="space-y-2">
              {orders.map((o) => (
                <li key={o.id}>
                  <Link
                    href={href({ id: o.id })}
                    className={`block rounded-3xl border bg-surface p-4 transition-colors hover:border-gold ${
                      selected?.id === o.id ? "border-gold ring-1 ring-gold" : "border-border"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold tracking-wide text-primary" dir="ltr">
                        {o.order_code}
                      </span>
                      <StatusPill status={o.status} stale={isStale(o)} />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-sm">
                      <span className="truncate text-ink">{o.customer_name}</span>
                      <span className="shrink-0 font-semibold text-ink">{money(o.total, o.currency_symbol, locale)}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs text-ink-soft">
                      <span dir="ltr">{o.customer_phone}</span>
                      <span>{date(o.created_at, locale)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          {selected ? (
            <OrderDetail key={`${selected.id}:${selected.status}`} order={selected} backHref={href({ id: "" })} />
          ) : (
            <p className="hidden rounded-3xl border border-dashed border-border p-10 text-center text-sm text-ink-soft lg:block">
              {t.admin.selectOrder}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}

function OrderDetail({ order, backHref }: { order: AdminOrder; backHref: string }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pasted, setPasted] = useState("");

  const cur = (n: number | string) => money(n, order.currency_symbol, locale);
  const verdict = useMemo(() => {
    if (!pasted.trim()) return null;
    return normalize(pasted) === normalize(order.whatsapp_message);
  }, [pasted, order.whatsapp_message]);

  const change = (next: Exclude<Status, "pending">) => {
    if (next === "cancelled" && !window.confirm(`${t.admin.actions.cancelled} · ${order.order_code}?`)) return;
    setError(null);
    setBusy(next);
    startTransition(async () => {
      const res = await setOrderStatus(order.id, next);
      if (!res.ok) {
        const msg = t.admin.errors[res.error as keyof typeof t.admin.errors] ?? t.admin.errors.unknown;
        setError(res.error === "insufficient_stock" && res.detail ? `${msg} (${res.detail})` : msg);
      }
      setBusy(null);
      router.refresh();
    });
  };

  const copy = async () => {
    await navigator.clipboard.writeText(order.whatsapp_message);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const events = [...order.order_status_events].sort((a, b) => a.id - b.id);

  return (
    <article className="space-y-4">
      <Link href={backHref} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ink-soft hover:text-primary lg:hidden">
        <ChevronLeft className="size-4 ltr:scale-x-100 rtl:-scale-x-100" />
        {t.admin.orders}
      </Link>

      <div className="rounded-3xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-2xl font-bold tracking-wider text-primary" dir="ltr">
              {order.order_code}
            </p>
            <p className="mt-1 text-xs text-ink-soft">
              {t.admin.created}: {date(order.created_at, locale)}
            </p>
            {order.replaces_order_code && (
              <Link
                href={`/admin/orders?q=${encodeURIComponent(order.replaces_order_code)}`}
                className="mt-2 inline-flex min-h-8 items-center gap-1.5 rounded-full bg-rose px-3 text-xs font-semibold text-primary hover:bg-gold-soft/50"
              >
                <Link2 className="size-3.5" aria-hidden />
                {t.admin.replaces}
                <span dir="ltr" className="font-bold">#{order.replaces_order_code}</span>
              </Link>
            )}
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <StatusPill status={order.status} stale={isStale(order)} />
            <span className="inline-flex items-center gap-1 text-[11px] text-ink-soft">
              <PackageCheck className="size-3.5" />
              {order.inventory_deducted ? t.admin.inventoryDeducted : t.admin.inventoryNotDeducted}
            </span>
          </div>
        </div>

        {NEXT[order.status].length > 0 && (
          <div className="mt-4 border-t border-border pt-4">
            <p className="mb-2 text-xs font-semibold text-ink-soft">{t.admin.changeStatus}</p>
            <div className="flex flex-wrap gap-2">
              {NEXT[order.status].map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={pending}
                  onClick={() => change(s)}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold transition-colors disabled:opacity-60 ${
                    s === "cancelled"
                      ? "border border-border bg-surface text-ink-soft hover:border-primary hover:text-primary"
                      : "bg-primary text-white hover:bg-primary-hover"
                  }`}
                >
                  {busy === s ? <Loader2 className="size-4 animate-spin" /> : s !== "cancelled" && <Check className="size-4" />}
                  {t.admin.actions[s]}
                </button>
              ))}
            </div>
          </div>
        )}
        {error && <p className="mt-3 rounded-2xl bg-rose px-3 py-2 text-sm text-primary">{t.admin.errorPrefix}: {error}</p>}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="rounded-3xl border border-border bg-surface p-5">
          <h2 className="font-bold text-ink">{t.admin.customer}</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div>
              <dt className="text-xs text-ink-soft">{t.cart.name}</dt>
              <dd className="text-ink">{order.customer_name}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-soft">{t.cart.phone}</dt>
              <dd>
                <a href={`https://wa.me/${order.customer_phone.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline-offset-4 hover:underline" dir="ltr">
                  {order.customer_phone}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-soft">{t.cart.address}</dt>
              <dd className="whitespace-pre-line text-ink">{order.customer_address}</dd>
            </div>
            {order.customer_note && (
              <div>
                <dt className="text-xs text-ink-soft">{t.cart.note}</dt>
                <dd className="whitespace-pre-line text-ink">{order.customer_note}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="rounded-3xl border border-border bg-surface p-5">
          <h2 className="font-bold text-ink">{t.admin.items}</h2>
          <ul className="mt-3 divide-y divide-border text-sm">
            {order.order_items.map((it) => (
              <li key={it.id} className="flex items-start justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{locale === "ar" ? it.name_ar : it.name_en}</p>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    {locale === "ar" ? it.color_ar : it.color_en} · {it.size} · {cur(it.unit_price)} × {it.quantity}
                  </p>
                </div>
                <span className="shrink-0 font-bold text-ink">{cur(it.line_total)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-2 space-y-1 border-t border-border pt-3 text-sm">
            <div className="flex justify-between text-ink-soft">
              <dt>{t.cart.subtotal}</dt>
              <dd className="text-ink">{cur(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between text-ink-soft">
              <dt>{t.cart.delivery}</dt>
              <dd className="text-ink">{Number(order.delivery_fee) === 0 ? t.cart.free : cur(order.delivery_fee)}</dd>
            </div>
            <div className="flex justify-between pt-1 text-base font-bold">
              <dt className="text-ink">{t.cart.total}</dt>
              <dd className="text-primary">{cur(order.total)}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="rounded-3xl border border-border bg-surface p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-bold text-ink">
            <ShieldCheck className="size-5 text-gold" />
            {t.admin.officialMessage}
          </h2>
          <button
            type="button"
            onClick={copy}
            aria-label={t.admin.copy}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-muted px-4 text-xs font-semibold text-ink hover:bg-rose"
          >
            {copied ? <CheckCircle2 className="size-4 text-primary" /> : <ClipboardCopy className="size-4" />}
            {copied ? t.admin.copied : t.admin.copy}
          </button>
        </div>
        <pre
          dir={order.locale === "ar" ? "rtl" : "ltr"}
          className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap rounded-2xl bg-background p-4 font-sans text-sm leading-7 text-ink"
        >
          {order.whatsapp_message}
        </pre>

        <div className="mt-4 border-t border-border pt-4">
          <h3 className="text-sm font-bold text-ink">{t.admin.verifyTitle}</h3>
          <p className="mt-1 text-xs text-ink-soft">{t.admin.verifyHint}</p>
          <textarea
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            rows={4}
            aria-label={t.admin.verifyTitle}
            className="mt-2 w-full rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-ink outline-none focus:border-gold"
          />
          {verdict !== null && (
            <p
              className={`mt-2 flex items-center gap-2 rounded-2xl px-3 py-2 text-sm font-semibold ${
                verdict ? "bg-muted text-ink" : "bg-rose text-primary"
              }`}
            >
              {verdict ? <ShieldCheck className="size-4 text-gold" /> : <ShieldX className="size-4" />}
              {verdict ? t.admin.verifyMatch : t.admin.verifyMismatch}
            </p>
          )}
        </div>
      </div>

      {events.length > 0 && (
        <div className="rounded-3xl border border-border bg-surface p-5">
          <h2 className="font-bold text-ink">{t.admin.history}</h2>
          <ol className="mt-3 space-y-2 text-sm">
            {events.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3">
                <span className="text-ink">
                  {e.from_status ? `${t.admin.status[e.from_status]} ${locale === "ar" ? "←" : "→"} ` : ""}
                  {t.admin.status[e.to_status]}
                  {e.reason && e.reason in t.admin.reasons && (
                    <span className="ms-2 text-xs text-ink-soft">· {t.admin.reasons[e.reason as keyof typeof t.admin.reasons]}</span>
                  )}
                </span>
                <span className="text-xs text-ink-soft">{date(e.created_at, locale)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </article>
  );
}
