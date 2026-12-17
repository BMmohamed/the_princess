# CLAUDE.md — الأميرة · Al-Amira Boutique

Permanent architectural and business rules for this project. Read before any change.
If a request conflicts with a rule here, point out the conflict before you write code.

## 1. Product

A bilingual (Arabic RTL / English LTR) women's fashion e-commerce store with:
- a public storefront (mobile-first),
- a protected admin dashboard at `/admin`,
- WhatsApp checkout backed by **server-side invoice verification**.

Visual reference: `design-refs/` (3 mobile screenshots: home, product page, cart sheet).
Intentional upgrades over those screenshots:
1. **One currency** set in admin settings (default Turkish Lira `₺`, `TRY`). **No** USD/SYP
   switcher anywhere (header or footer). Never show dual prices.
2. A **Favorites (Heart)** icon in the header opens a Favorites drawer stored in localStorage.
3. A refined luxury logo and typography (`src/components/brand/AlAmiraLogo.tsx`).
4. **Mobile-first** and also clean on tablet/iPad, laptop and desktop (use `sm`/`md`/`lg`/`xl` breakpoints;
   never ship a stretched phone layout on desktop. Use a max-width container and multi-column grids.)

## 2. Stack (do not swap without asking)

- **Next.js 15** App Router, **TypeScript** strict, `src/` dir, `@/*` import alias.
- **Tailwind CSS v4** (CSS-first config: tokens live in `src/app/globals.css` under `@theme`. There is no `tailwind.config.ts`).
- **Supabase**: PostgreSQL, Auth (admin only, for `/admin`), Storage for product images.
  Images are compressed to **WebP on the client** before upload.
  - `@supabase/supabase-js` + `@supabase/ssr` (cookie-based server client in route handlers / server components).
  - The service-role key is used **only** server-side (`/api/*`, server actions). Never import it into client code.
- **Zustand** with `persist` (localStorage) for **cart** and **favorites**.
- **Lucide React** for icons.

## 3. Brand system

### Colors (Tailwind tokens → `bg-*`, `text-*`, `border-*`)
| Token              | Hex       | Use                                   |
|--------------------|-----------|---------------------------------------|
| `primary`          | `#4D1932` | Burgundy: primary buttons, active chips |
| `primary-hover`    | `#3A1125` | Hover/pressed primary                 |
| `gold`             | `#C8A062` | Champagne gold: WhatsApp CTA, badges, logo accents |
| `background`       | `#FAF8F5` | Page background                       |
| `surface`          | `#FFFFFF` | Cards                                 |
| `border`           | `#EFEAE4` | Soft borders and dividers             |
| `muted`            | `#F3EEE9` | Muted surfaces, inactive chips, inputs |
| `rose`             | `#F5ECF0` | Soft rose: hero card, tags, icon tiles |
| `ink`              | `#1F181B` | Primary text                          |
| `ink-soft`         | `#6B5E63` | Secondary text                        |

Don't hard-code hex values in components. Use the tokens.

### Typography
| Role            | Arabic                  | English               | Tailwind class |
|-----------------|-------------------------|-----------------------|----------------|
| Display/headings| `Amiri`                 | `Cormorant Garamond`  | `font-display` |
| UI/body         | `IBM Plex Sans Arabic`  | `Plus Jakarta Sans`   | `font-sans`    |

`font-display` / `font-sans` resolve to the right family for the active locale through
`html[lang]` CSS variables. Use these two classes; don't reference a single family directly.

### Layout language (from design-refs)
- Generous rounded corners: cards `rounded-3xl`, chips/buttons fully rounded `rounded-full`.
- Soft 1px borders (`border-border`), very light shadows, no harsh shadows.
- Pill category chips; the active chip is burgundy with white text.
- Product cards: an image tile with a size-range badge (`S-XL`) and a circular `+` quick-add button.
- Sticky bottom bar on mobile (bag summary / add-to-bag); cart opens as a bottom sheet on
  mobile and as a side drawer on `md+`.
- Primary CTA is burgundy. The WhatsApp CTA is gold with dark text.

## 4. Internationalization

- Locales: `ar` (default, `dir="rtl"`) and `en` (`dir="ltr"`).
- `src/lib/i18n/`: dictionaries (`dictionaries/ar.ts`, `dictionaries/en.ts`), a typed `Dictionary`,
  config, and a client `I18nProvider` + `useI18n()` hook. Switching is instant (no reload), updates
  `<html lang dir>`, and persists to **cookie `amira_locale`** (read by the server on first render)
  **and localStorage**.
- All UI strings come from dictionaries, with no hard-coded copy in components.
- Use **logical** Tailwind utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`).
  Mirror directional icons (arrows, chevrons) in RTL with `rtl:-scale-x-100`.
- **Database content is bilingual**: every user-facing text column has `_ar` and `_en` pairs
  (`name_ar`, `name_en`, `description_ar`, `description_en`, `color_ar`, `color_en`, …).
  Use the `localized(row, 'name', locale)` helper, which falls back to the other language if one is empty.

## 5. Catalog & hybrid inventory

Each product has:
- a master `is_available` boolean (the merchant's main switch),
- an optional `track_inventory` boolean,
- optional **variants**: `color_ar`, `color_en`, `color_hex`, `size`, `stock_quantity`, `is_available`.

Two modes for the merchant:
- **Simple mode** (`track_inventory = false`): availability is only the `is_available` switches
  (product and/or variant). `stock_quantity` is ignored.
- **Tracked mode** (`track_inventory = true`): a variant is purchasable only if
  `product.is_available && variant.is_available && variant.stock_quantity > 0`.

A product with `is_available = false` is never purchasable, whatever its variants say.

### Storefront selection rules
- Home cards show the **size range** (e.g. `S-XL`) based on the available sizes.
- The `+` button opens a **Quick-Add modal** that requires choosing **Color and Size**.
  **Never add a random or default variant.**
- The product page requires choosing Color and Size before adding to the bag, and has an
  interactive **Size Guide** modal.
- Cart lines are keyed by `variant_id`. A product **without options** stores one hidden variant
  (`color_key = 'default'`, size `One Size`) that carries its availability and stock, so ordering and
  stock deduction work the same everywhere. The storefront hides the color/size pickers for it (`isSimple()`).

## 6. Checkout & tamper-proof orders

1. The checkout form collects: **Customer Name**, **Phone**, **Address**, optional **Gift/Order Note**.
2. The client sends `POST /api/orders` with **only** `{ items: [{ product_id, variant_id, quantity }], customer: { name, phone, address, note? } }`.
   The client **never** sends prices, totals, delivery fees, or currency. Server code ignores them if present.
3. The server (service role):
   - validates the input (quantities are positive integers, IDs exist, variants belong to the product, items are purchasable),
   - fetches **authoritative prices** from Supabase,
   - fetches the **delivery fee** and **free-delivery promo** (threshold/active flag) from settings,
   - computes `subtotal`, `delivery_fee`, `total` server-side, in the store currency,
   - generates a **sequential invoice code** `AMR-1001`, `AMR-1002`, … (from a Postgres sequence or an
     atomic function, never computed client-side and never `max()+1` in app code),
   - saves the full order: line snapshots (name_ar/en, color, size, unit price, qty, line total),
     customer info, totals, currency, status `pending`, and the **exact official WhatsApp message text**,
   - returns `{ order_code, whatsapp_url }` (`https://wa.me/<store_number>?text=<encoded message>`).
4. The client then opens `whatsapp_url`. The message always includes the invoice code.

### Admin verification (`/admin/orders`)
- Search by **invoice code** or **phone**.
- Show the official server record and stored message so the merchant can compare it with the
  message received on WhatsApp.
- Status flow: `pending` → `confirmed` → `shipped` → `completed`; `cancelled` is allowed from `pending`/`confirmed`.
- **Inventory is deducted only when an order changes to `confirmed`**, and only for products with
  `track_inventory = true`. Deduct atomically in a Postgres function, at most once per order (keep an
  `inventory_deducted` flag). If a confirmed order is cancelled, restock it.

## 7. Settings (admin-managed, single row)

Store name (AR/EN), WhatsApp number, currency (`currency_code` default `TRY`, `currency_symbol` default `₺`,
`currency_position` `before`/`after`, default `after`), delivery fee, free-delivery promo (enabled + threshold +
promo text AR/EN), hero (badge/title/subtitle AR/EN + image) and the size guide table (`size_guide` jsonb).
Format prices with `formatPrice()` (store symbol + position). The DB's `format_money()` mirrors it for WhatsApp messages.

## 8. Security

- Row Level Security on every table. Public read only for published catalog data and public settings.
- `orders` are writable only by the server route and readable only by authenticated admins.
- `/admin/*` is protected through middleware and a server-side session check with Supabase Auth.
- Secrets live in `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`). Never commit them.

## 9. Conventions

- Server Components by default. Add `"use client"` only where needed.
- Components go in `src/components/<area>/`, stores in `src/stores/`, Supabase clients in `src/lib/supabase/`.
- Before finishing a change, `npm run build` and `npm run lint` must pass with zero errors.
- Accessibility: every icon button gets an `aria-label` from the dictionaries; visible focus rings; touch targets ≥ 44px.

## 10. Phase log

- **Phase 0** (done): scaffold, brand tokens, fonts, i18n, logo. Brand reference page now at `/brand`.
- **Phase 1, storefront UI** (done, sample data): homepage, product page `/products/[slug]`, cart sheet,
  favorites drawer, Quick-Add modal and interactive Size Guide, built to match `design-refs/`.
  - Sample images in `public/images/` were cut from `design-refs/` and recolored per color variant.
- **Phase 2, Supabase + orders** (done):
  - Project `al-amira-store`, ref `gtztlueahnbnrdumtouw` (eu-central-1). Do **not** use the `al-yakin` project.
  - Env (`.env.local`, template in `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
    **No service-role key is used**: order creation runs in the `SECURITY DEFINER` function `create_order`
    (callable by `anon`, it validates input and reads prices, settings and the sequence itself). Admin changes run in
    `admin_set_order_status`, which checks `is_admin()`. This satisfies §6/§8 without shipping a privileged key.
  - Migrations in `supabase/migrations/`; sample data in `supabase/seed.sql` (generated from `supabase/sample/seed-products.json`).
  - Catalog: `src/lib/catalog/server.ts` (`getCatalog()`, server-only) → `CatalogProvider` in the root layout →
    `useCatalog()` in client components (`products`, `settings`, `getProduct(idOrSlug)`, `price(amount)`).
    Product/variant IDs are DB UUIDs. Cart/favorites persist version 2 (v1 slug IDs are discarded).
  - `POST /api/orders` → `rpc('create_order')` → `{ order_code, whatsapp_url }`; errors are codes mapped in `cart.errors`.
  - Admin: `src/middleware.ts` guards `/admin/*`; `/admin/login` (Supabase email/password); `/admin/orders`
    (search by code/phone, status filters, official message + paste-to-verify, status actions via server action).
    An admin is a row in `public.admin_users(user_id)`.
- **Phase 3, admin dashboard** (done):
  - Shell: `src/components/admin/AdminShell.tsx` (sidebar on `lg+`, bottom nav below). Pages under
    `src/app/admin/(panel)/`: `orders`, `products` (+ `new`, `[id]`), `categories`, `settings`. Shared form
    pieces live in `src/components/admin/ui.tsx` (`BiField` for AR/EN pairs, `Toggle`, `Card`…).
  - Migrations `20261217170000_admin_dashboard.sql` and `20261217171000_admin_storage_select.sql`:
    - `categories` table (`products.category` → `categories.slug`, on update cascade, on delete restrict).
      Inactive categories hide their chip and their products.
    - `product_images` (gallery, ordered, optional `color_key` link); `product_colors.image_url` was removed.
    - Products gained `badge_ar/en` (replaces the old `badge` enum), `size_label`, `is_featured`.
    - `admin_save_product(p jsonb)`: atomic save of product + colors + variants + images (checks `is_admin()`),
      returns `removed_paths` for Storage cleanup.
  - Seed order: schema → order_functions → `seed.sql` → admin_dashboard (the last one migrates seeded data).
  - Images: compressed to WebP on the client (`src/lib/images/webp.ts`, 1400px, q 0.82) and uploaded to
    the public `product-images` bucket. Files are served by URL; Storage RLS allows select/insert/update/delete
    for admins only, so the bucket can't be listed publicly. Images removed before saving are deleted at once;
    saved ones are deleted when the product no longer references them or is deleted.
  - Deleting a product is a hard delete; `order_items` keep their snapshot (FKs `on delete set null`).
  - Every admin mutation calls `revalidatePath("/", "layout")`; storefront pages are dynamic, so changes show at once.
- **Phase 5, launch polish** (done): `metadataBase` from `NEXT_PUBLIC_SITE_URL` (`src/lib/site.ts`, falls back to the
  Vercel URL, then localhost); dynamic OG/Twitter metadata on `/` and `/products/[slug]`; `icon.svg` + `apple-icon.png`;
  `robots.ts`, `sitemap.ts`; `/admin` is noindex; loading skeletons (`Skeletons.tsx`), `not-found`, `error`, `global-error`
  (`StatusPage.tsx`, strings in `t.states`).
- **Pending-order self-service** (done): migration `20261218090000_customer_self_service.sql` adds `orders.customer_token`
  (uuid, returned only to the buyer), `orders.replaces_order_code` (edited order → cancelled draft) and
  `order_status_events.reason`. `create_order(..., p_replaces_order_code)` adds the "replaces invoice" line to the official
  message. `cancel_pending_order(code, token)` (anon) backs `POST /api/orders/cancel`; `cleanup_stale_pending_orders(hours)`
  (admin) cancels `pending` orders older than 24h. Storefront: `src/stores/draft.ts` keeps the latest draft 24h,
  `useDraftActions` (edit/cancel), `DraftBar`. Admin shows `pending` as "Awaiting WhatsApp", stale tags and cleanup.
