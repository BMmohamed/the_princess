-- Al-Amira Boutique: core schema (catalog, settings, orders, admins)

-- ───────────── Admins ─────────────
create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()));
$$;

-- ───────────── Settings (single row) ─────────────
create table public.store_settings (
  id smallint primary key default 1 check (id = 1),
  currency_code text not null default 'TRY',
  currency_symbol text not null default '₺',
  delivery_fee numeric(12, 2) not null default 0 check (delivery_fee >= 0),
  free_delivery_enabled boolean not null default false,
  free_delivery_threshold numeric(12, 2) not null default 0 check (free_delivery_threshold >= 0),
  whatsapp_number text not null default '' check (whatsapp_number ~ '^[0-9]*$'),
  updated_at timestamptz not null default now()
);

-- ───────────── Catalog ─────────────
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  category text not null check (category in ('dresses', 'blazers', 'abayas', 'bags')),
  name_ar text not null,
  name_en text not null default '',
  subtitle_ar text not null default '',
  subtitle_en text not null default '',
  description_ar text not null default '',
  description_en text not null default '',
  material_ar text not null default '',
  material_en text not null default '',
  fit_ar text not null default '',
  fit_en text not null default '',
  care_ar text not null default '',
  care_en text not null default '',
  price numeric(12, 2) not null check (price >= 0),
  compare_at_price numeric(12, 2) check (compare_at_price is null or compare_at_price >= 0),
  badge text check (badge in ('new', 'sale')),
  is_available boolean not null default true,
  track_inventory boolean not null default false,
  is_published boolean not null default true,
  sizes text[] not null default '{}',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_colors (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  key text not null check (key ~ '^[a-z0-9-]+$'),
  color_ar text not null,
  color_en text not null default '',
  color_hex text not null default '#cccccc' check (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  image_url text not null default '',
  sort_order integer not null default 0,
  unique (product_id, key)
);
create index product_colors_product_idx on public.product_colors (product_id);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  color_key text not null,
  color_ar text not null,
  color_en text not null default '',
  color_hex text not null default '#cccccc',
  size text not null,
  stock_quantity integer check (stock_quantity is null or stock_quantity >= 0),
  is_available boolean not null default true,
  unique (product_id, color_key, size),
  foreign key (product_id, color_key) references public.product_colors (product_id, key) on delete cascade on update cascade
);
create index product_variants_product_idx on public.product_variants (product_id);

-- ───────────── Orders ─────────────
create sequence public.order_number_seq start with 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint not null unique,
  order_code text not null unique,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'shipped', 'completed', 'cancelled')),
  customer_name text not null,
  customer_phone text not null,
  customer_address text not null,
  customer_note text not null default '',
  locale text not null default 'ar' check (locale in ('ar', 'en')),
  currency_code text not null,
  currency_symbol text not null,
  subtotal numeric(12, 2) not null,
  delivery_fee numeric(12, 2) not null,
  total numeric(12, 2) not null,
  whatsapp_message text not null,
  inventory_deducted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_phone_idx on public.orders (customer_phone);
create index orders_created_idx on public.orders (created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  name_ar text not null,
  name_en text not null,
  color_ar text not null,
  color_en text not null,
  size text not null,
  unit_price numeric(12, 2) not null,
  quantity integer not null check (quantity between 1 and 99),
  line_total numeric(12, 2) not null
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);
create index order_items_variant_idx on public.order_items (variant_id);

create table public.order_status_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index order_status_events_order_idx on public.order_status_events (order_id);
create index order_status_events_user_idx on public.order_status_events (changed_by);

-- updated_at triggers
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end; $$;

create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.store_settings for each row execute function public.touch_updated_at();

-- ───────────── Row Level Security ─────────────
alter table public.admin_users enable row level security;
alter table public.store_settings enable row level security;
alter table public.products enable row level security;
alter table public.product_colors enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_events enable row level security;

create policy "admins read own row" on public.admin_users
  for select to authenticated using (user_id = (select auth.uid()));

create policy "settings are public" on public.store_settings for select to anon, authenticated using (true);
create policy "admins update settings" on public.store_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "published products are public" on public.products for select to anon, authenticated
  using (is_published or (select public.is_admin()));
create policy "admins insert products" on public.products for insert to authenticated with check ((select public.is_admin()));
create policy "admins update products" on public.products for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete products" on public.products for delete to authenticated using ((select public.is_admin()));

create policy "colors of published products are public" on public.product_colors for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and (p.is_published or (select public.is_admin()))));
create policy "admins insert colors" on public.product_colors for insert to authenticated with check ((select public.is_admin()));
create policy "admins update colors" on public.product_colors for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete colors" on public.product_colors for delete to authenticated using ((select public.is_admin()));

create policy "variants of published products are public" on public.product_variants for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and (p.is_published or (select public.is_admin()))));
create policy "admins insert variants" on public.product_variants for insert to authenticated with check ((select public.is_admin()));
create policy "admins update variants" on public.product_variants for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete variants" on public.product_variants for delete to authenticated using ((select public.is_admin()));

-- Orders: no direct insert/update for anyone. Created via create_order(), changed via admin_set_order_status().
create policy "admins read orders" on public.orders for select to authenticated using ((select public.is_admin()));
create policy "admins read order items" on public.order_items for select to authenticated using ((select public.is_admin()));
create policy "admins read status events" on public.order_status_events for select to authenticated using ((select public.is_admin()));

revoke all on sequence public.order_number_seq from anon, authenticated;
