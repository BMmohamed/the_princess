-- Admin dashboard: categories table, product images, richer products & settings, atomic product save.

-- ───────────── Categories ─────────────
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name_ar text not null check (char_length(name_ar) between 1 and 60),
  name_en text not null default '' check (char_length(name_en) <= 60),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger categories_touch before update on public.categories for each row execute function public.touch_updated_at();

insert into public.categories (slug, name_ar, name_en, sort_order) values
  ('dresses', 'فساتين', 'Dresses', 1),
  ('blazers', 'بليزرات', 'Blazers', 2),
  ('abayas', 'عبايات', 'Abayas', 3),
  ('bags', 'حقائب', 'Bags', 4);

alter table public.products drop constraint products_category_check;
alter table public.products add constraint products_category_fkey
  foreign key (category) references public.categories (slug) on update cascade on delete restrict;
create index products_category_idx on public.products (category);

alter table public.categories enable row level security;
create policy "active categories are public" on public.categories for select to anon, authenticated
  using (is_active or (select public.is_admin()));
create policy "admins insert categories" on public.categories for insert to authenticated with check ((select public.is_admin()));
create policy "admins update categories" on public.categories for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete categories" on public.categories for delete to authenticated using ((select public.is_admin()));

-- ───────────── Products: bilingual badge, size label override, featured ─────────────
alter table public.products
  add column badge_ar text not null default '' check (char_length(badge_ar) <= 30),
  add column badge_en text not null default '' check (char_length(badge_en) <= 30),
  add column size_label text not null default '' check (char_length(size_label) <= 20),
  add column is_featured boolean not null default false;

update public.products set
  badge_ar = case badge when 'new' then 'جديد' when 'sale' then 'تخفيض' else '' end,
  badge_en = case badge when 'new' then 'New' when 'sale' then 'Sale' else '' end;
alter table public.products drop column badge;

-- ───────────── Product images (gallery, optionally tied to a color) ─────────────
create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  url text not null,
  storage_path text,
  color_key text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id);

insert into public.product_images (product_id, url, color_key, sort_order)
select product_id, image_url, key, sort_order from public.product_colors where image_url <> '';
alter table public.product_colors drop column image_url;

alter table public.product_images enable row level security;
create policy "images of published products are public" on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and (p.is_published or (select public.is_admin()))));
create policy "admins insert images" on public.product_images for insert to authenticated with check ((select public.is_admin()));
create policy "admins update images" on public.product_images for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete images" on public.product_images for delete to authenticated using ((select public.is_admin()));

-- ───────────── Settings: store name, currency position, promo text, hero, size guide ─────────────
alter table public.store_settings
  add column store_name_ar text not null default 'الأميرة',
  add column store_name_en text not null default 'Al-Amira',
  add column currency_position text not null default 'after' check (currency_position in ('before', 'after')),
  add column promo_text_ar text not null default '',
  add column promo_text_en text not null default '',
  add column hero_badge_ar text not null default '',
  add column hero_badge_en text not null default '',
  add column hero_title_ar text not null default '',
  add column hero_title_en text not null default '',
  add column hero_subtitle_ar text not null default '',
  add column hero_subtitle_en text not null default '',
  add column hero_image_url text not null default '/images/hero.webp',
  add column hero_image_path text,
  add column size_guide jsonb not null default '{}'::jsonb;

update public.store_settings set
  promo_text_ar = 'توصيل وتبديل مجاني',
  promo_text_en = 'Free delivery & exchange',
  hero_badge_ar = 'تشكيلة الموسم الجديدة',
  hero_badge_en = 'New season collection',
  hero_title_ar = 'أناقة هادئة بتفاصيل راقية.',
  hero_title_en = 'Quiet elegance, refined details.',
  hero_subtitle_ar = 'قصّات عصرية محتشمة من الكتان والحرير الطبيعي، مصممة لإطلالة يومية ومناسباتك الخاصة.',
  hero_subtitle_en = 'Modern modest cuts in linen and natural silk, designed for everyday looks and your special occasions.',
  size_guide = '{
    "columns": [
      {"key": "bust", "label_ar": "الصدر", "label_en": "Bust"},
      {"key": "waist", "label_ar": "الخصر", "label_en": "Waist"},
      {"key": "hip", "label_ar": "الورك", "label_en": "Hip"},
      {"key": "length", "label_ar": "الطول", "label_en": "Length"}
    ],
    "rows": [
      {"size": "XS", "bust": "80–84", "waist": "62–66", "hip": "86–90", "length": "135"},
      {"size": "S", "bust": "84–88", "waist": "66–70", "hip": "90–94", "length": "137"},
      {"size": "M", "bust": "88–94", "waist": "70–76", "hip": "94–100", "length": "139"},
      {"size": "L", "bust": "94–100", "waist": "76–82", "hip": "100–106", "length": "141"},
      {"size": "XL", "bust": "100–108", "waist": "82–90", "hip": "106–114", "length": "143"},
      {"size": "XXL", "bust": "108–116", "waist": "90–98", "hip": "114–122", "length": "145"}
    ],
    "note_ar": "القياسات بالسنتيمتر. إذا كنتِ بين مقاسين، اختاري الأكبر لراحة أكثر.",
    "note_en": "Measurements in centimeters. Between two sizes? Choose the larger one for comfort."
  }'::jsonb
where id = 1;

alter table public.store_settings
  add constraint store_settings_text_lengths check (
    char_length(store_name_ar) <= 60 and char_length(store_name_en) <= 60
    and char_length(currency_code) between 3 and 3 and char_length(currency_symbol) between 1 and 5
    and char_length(promo_text_ar) <= 80 and char_length(promo_text_en) <= 80
    and char_length(hero_title_ar) <= 120 and char_length(hero_title_en) <= 120
    and char_length(hero_subtitle_ar) <= 300 and char_length(hero_subtitle_en) <= 300
    and char_length(hero_badge_ar) <= 60 and char_length(hero_badge_en) <= 60
  );

-- ───────────── Money formatting with symbol position ─────────────
drop function if exists public.format_money(numeric, text, text);
create or replace function public.format_money(p_amount numeric, p_symbol text, p_position text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when p_position = 'before' then p_symbol || n else n || ' ' || p_symbol end
  from (
    select case
      when p_amount = trunc(p_amount) then to_char(p_amount, 'FM999,999,999,990')
      else to_char(p_amount, 'FM999,999,999,990.00')
    end as n
  ) x;
$$;
revoke execute on function public.format_money(numeric, text, text) from public, anon, authenticated;

-- ───────────── create_order: store name, currency position, simple (no-option) products ─────────────
create or replace function public.create_order(p_items jsonb, p_customer jsonb, p_locale text default 'ar')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.store_settings;
  v_locale text := case when p_locale = 'en' then 'en' else 'ar' end;
  v_name text := btrim(coalesce(p_customer ->> 'name', ''));
  v_phone text := regexp_replace(coalesce(p_customer ->> 'phone', ''), '[^0-9+]', '', 'g');
  v_address text := btrim(coalesce(p_customer ->> 'address', ''));
  v_note text := btrim(coalesce(p_customer ->> 'note', ''));
  v_subtotal numeric(12, 2) := 0;
  v_delivery numeric(12, 2);
  v_total numeric(12, 2);
  v_number bigint;
  v_code text;
  v_order_id uuid;
  v_lines text := '';
  v_msg text;
  v_store text;
  v_color text;
  v_size text;
  r record;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 30 then
    raise exception 'invalid_items' using errcode = '22023';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 100 then
    raise exception 'invalid_name' using errcode = '22023';
  end if;
  if v_phone !~ '^\+?[0-9]{7,15}$' then
    raise exception 'invalid_phone' using errcode = '22023';
  end if;
  if char_length(v_address) < 5 or char_length(v_address) > 400 then
    raise exception 'invalid_address' using errcode = '22023';
  end if;
  if char_length(v_note) > 500 then
    raise exception 'invalid_note' using errcode = '22023';
  end if;

  select * into s from public.store_settings where id = 1;
  if not found then
    raise exception 'store_not_configured' using errcode = 'P0001';
  end if;

  for r in
    with req as (
      select (e ->> 'product_id')::uuid as product_id,
             (e ->> 'variant_id')::uuid as variant_id,
             sum((e ->> 'quantity')::integer) as qty,
             min((e ->> 'quantity')::integer) as min_qty
      from jsonb_array_elements(p_items) e
      group by 1, 2
    )
    select req.product_id, req.variant_id, req.qty, req.min_qty,
           v.id as vid, v.product_id as v_product, v.stock_quantity, v.is_available as v_available,
           p.price, p.is_available as p_available, p.is_published, p.track_inventory
    from req
    left join public.product_variants v on v.id = req.variant_id
    left join public.products p on p.id = v.product_id
  loop
    if r.vid is null or r.v_product is distinct from r.product_id then
      raise exception 'invalid_variant' using errcode = '22023';
    end if;
    if r.min_qty < 1 or r.qty > 99 then
      raise exception 'invalid_quantity' using errcode = '22023';
    end if;
    if not (r.p_available and r.is_published and r.v_available)
       or (r.track_inventory and coalesce(r.stock_quantity, 0) < r.qty) then
      raise exception 'unavailable' using errcode = 'P0001', detail = r.variant_id::text;
    end if;
    v_subtotal := v_subtotal + r.price * r.qty;
  end loop;

  v_delivery := case
    when s.free_delivery_enabled and v_subtotal >= s.free_delivery_threshold then 0
    else s.delivery_fee
  end;
  v_total := v_subtotal + v_delivery;

  v_number := nextval('public.order_number_seq');
  v_code := 'AMR-' || v_number;

  insert into public.orders (
    order_number, order_code, customer_name, customer_phone, customer_address, customer_note,
    locale, currency_code, currency_symbol, subtotal, delivery_fee, total, whatsapp_message
  ) values (
    v_number, v_code, v_name, v_phone, v_address, v_note,
    v_locale, s.currency_code, s.currency_symbol, v_subtotal, v_delivery, v_total, ''
  ) returning id into v_order_id;

  insert into public.order_items (order_id, product_id, variant_id, name_ar, name_en, color_ar, color_en, size, unit_price, quantity, line_total)
  select v_order_id, p.id, v.id, p.name_ar, coalesce(nullif(p.name_en, ''), p.name_ar),
         v.color_ar, coalesce(nullif(v.color_en, ''), v.color_ar), v.size, p.price, req.qty, p.price * req.qty
  from (
    select (e ->> 'variant_id')::uuid as variant_id, sum((e ->> 'quantity')::integer) as qty
    from jsonb_array_elements(p_items) e
    group by 1
  ) req
  join public.product_variants v on v.id = req.variant_id
  join public.products p on p.id = v.product_id;

  for r in select * from public.order_items where order_id = v_order_id order by name_ar loop
    v_color := case when v_locale = 'en' then r.color_en else r.color_ar end;
    v_size := case when r.size = 'One Size' then (case when v_locale = 'en' then 'One size' else 'مقاس واحد' end) else r.size end;
    v_lines := v_lines || '• '
      || case when v_locale = 'en' then r.name_en else r.name_ar end
      || case when v_color <> '' then ' | ' || v_color else '' end
      || ' | ' || v_size
      || ' × ' || r.quantity
      || ' = ' || public.format_money(r.line_total, s.currency_symbol, s.currency_position) || E'\n';
  end loop;

  if v_locale = 'en' then
    v_store := coalesce(nullif(s.store_name_en, ''), s.store_name_ar);
    v_msg := 'New order · ' || v_store || E'\n'
      || 'Invoice: ' || v_code || E'\n\n'
      || v_lines || E'\n'
      || 'Subtotal: ' || public.format_money(v_subtotal, s.currency_symbol, s.currency_position) || E'\n'
      || 'Delivery: ' || case when v_delivery = 0 then 'Free' else public.format_money(v_delivery, s.currency_symbol, s.currency_position) end || E'\n'
      || 'Total: ' || public.format_money(v_total, s.currency_symbol, s.currency_position) || E'\n\n'
      || 'Name: ' || v_name || E'\n'
      || 'Phone: ' || v_phone || E'\n'
      || 'Address: ' || v_address
      || case when v_note <> '' then E'\n' || 'Note: ' || v_note else '' end;
  else
    v_store := coalesce(nullif(s.store_name_ar, ''), s.store_name_en);
    v_msg := 'طلب جديد · ' || v_store || E'\n'
      || 'رقم الفاتورة: ' || v_code || E'\n\n'
      || v_lines || E'\n'
      || 'المجموع الفرعي: ' || public.format_money(v_subtotal, s.currency_symbol, s.currency_position) || E'\n'
      || 'التوصيل: ' || case when v_delivery = 0 then 'مجاني' else public.format_money(v_delivery, s.currency_symbol, s.currency_position) end || E'\n'
      || 'الإجمالي: ' || public.format_money(v_total, s.currency_symbol, s.currency_position) || E'\n\n'
      || 'الاسم: ' || v_name || E'\n'
      || 'الهاتف: ' || v_phone || E'\n'
      || 'العنوان: ' || v_address
      || case when v_note <> '' then E'\n' || 'ملاحظة: ' || v_note else '' end;
  end if;

  update public.orders set whatsapp_message = v_msg where id = v_order_id;
  insert into public.order_status_events (order_id, from_status, to_status) values (v_order_id, null, 'pending');

  return jsonb_build_object('order_id', v_order_id, 'order_code', v_code, 'whatsapp_number', s.whatsapp_number, 'message', v_msg);
end;
$$;
revoke execute on function public.create_order(jsonb, jsonb, text) from public;
grant execute on function public.create_order(jsonb, jsonb, text) to anon, authenticated;

/*
  admin_save_product(p jsonb) → { id, removed_paths }
  Saves a product, its colors, variants and images atomically.
  p.variants = [] means a simple product: one hidden variant (color_key 'default', size 'One Size')
  carries availability and stock (p.simple_stock / p.simple_available).
  removed_paths lists Storage objects no longer referenced, for the caller to delete.
*/
create or replace function public.admin_save_product(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_variants jsonb := coalesce(p -> 'variants', '[]'::jsonb);
  v_images jsonb := coalesce(p -> 'images', '[]'::jsonb);
  v_track boolean := coalesce((p ->> 'track_inventory')::boolean, false);
  v_old_paths text[];
  v_removed text[];
  v_keep uuid[];
  e jsonb;

begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if coalesce(p ->> 'slug', '') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'invalid_slug' using errcode = '22023';
  end if;
  if char_length(btrim(coalesce(p ->> 'name_ar', ''))) = 0 then
    raise exception 'invalid_name' using errcode = '22023';
  end if;
  if coalesce((p ->> 'price')::numeric, -1) < 0 then
    raise exception 'invalid_price' using errcode = '22023';
  end if;
  if jsonb_typeof(v_variants) <> 'array' or jsonb_array_length(v_variants) > 200
     or jsonb_typeof(v_images) <> 'array' or jsonb_array_length(v_images) > 20 then
    raise exception 'invalid_payload' using errcode = '22023';
  end if;
  if exists (select 1 from public.products where slug = p ->> 'slug' and id is distinct from v_id) then
    raise exception 'slug_taken' using errcode = '23505';
  end if;

  if jsonb_array_length(v_variants) = 0 then
    v_variants := jsonb_build_array(jsonb_build_object(
      'id', (select id from public.product_variants where product_id = v_id and color_key = 'default' and size = 'One Size'),
      'color_key', 'default', 'color_ar', '', 'color_en', '', 'color_hex', '#cccccc', 'size', 'One Size',
      'stock_quantity', p -> 'simple_stock', 'is_available', coalesce((p ->> 'simple_available')::boolean, true)
    ));
  end if;

  -- variant validation
  for e in select * from jsonb_array_elements(v_variants) loop
    if coalesce(e ->> 'color_key', '') !~ '^[a-z0-9-]+$' or char_length(btrim(coalesce(e ->> 'size', ''))) = 0
       or (e ->> 'color_key' <> 'default' and char_length(btrim(coalesce(e ->> 'color_ar', ''))) = 0)
       or coalesce(e ->> 'color_hex', '#cccccc') !~ '^#[0-9A-Fa-f]{6}$'
       or (e ->> 'stock_quantity' is not null and (e ->> 'stock_quantity')::integer < 0) then
      raise exception 'invalid_variant' using errcode = '22023';
    end if;
  end loop;
  if (select count(*) from jsonb_array_elements(v_variants)) <>
     (select count(distinct (x ->> 'color_key', btrim(x ->> 'size'))) from jsonb_array_elements(v_variants) x) then
    raise exception 'duplicate_variant' using errcode = '22023';
  end if;

  if v_id is null then
    insert into public.products (slug, category, name_ar, price) values (p ->> 'slug', p ->> 'category', p ->> 'name_ar', (p ->> 'price')::numeric)
    returning id into v_id;
  end if;

  update public.products set
    slug = p ->> 'slug',
    category = p ->> 'category',
    name_ar = btrim(p ->> 'name_ar'),
    name_en = btrim(coalesce(p ->> 'name_en', '')),
    subtitle_ar = coalesce(p ->> 'subtitle_ar', ''),
    subtitle_en = coalesce(p ->> 'subtitle_en', ''),
    description_ar = coalesce(p ->> 'description_ar', ''),
    description_en = coalesce(p ->> 'description_en', ''),
    material_ar = coalesce(p ->> 'material_ar', ''),
    material_en = coalesce(p ->> 'material_en', ''),
    fit_ar = coalesce(p ->> 'fit_ar', ''),
    fit_en = coalesce(p ->> 'fit_en', ''),
    care_ar = coalesce(p ->> 'care_ar', ''),
    care_en = coalesce(p ->> 'care_en', ''),
    badge_ar = coalesce(p ->> 'badge_ar', ''),
    badge_en = coalesce(p ->> 'badge_en', ''),
    size_label = coalesce(p ->> 'size_label', ''),
    price = (p ->> 'price')::numeric,
    compare_at_price = nullif(p ->> 'compare_at_price', '')::numeric,
    is_available = coalesce((p ->> 'is_available')::boolean, true),
    track_inventory = v_track,
    is_published = coalesce((p ->> 'is_published')::boolean, true),
    is_featured = coalesce((p ->> 'is_featured')::boolean, false),
    sort_order = coalesce((p ->> 'sort_order')::integer, 0),
    sizes = (
      select coalesce(array_agg(sz order by coalesce(array_position(array['XS','S','M','L','XL','XXL','One Size'], sz), 99), sz), '{}')
      from (select distinct btrim(x ->> 'size') as sz from jsonb_array_elements(v_variants) x) d
    )
  where id = v_id;

  -- colors (one per distinct color_key, first occurrence wins)

  for e in
    select distinct on (x ->> 'color_key') x from jsonb_array_elements(v_variants) with ordinality as t(x, n)
    order by x ->> 'color_key', n
  loop
    insert into public.product_colors (product_id, key, color_ar, color_en, color_hex, sort_order)
    values (v_id, e ->> 'color_key', btrim(coalesce(e ->> 'color_ar', '')), btrim(coalesce(e ->> 'color_en', '')), coalesce(e ->> 'color_hex', '#cccccc'),
            (select min(n) from jsonb_array_elements(v_variants) with ordinality as t(x, n) where x ->> 'color_key' = e ->> 'color_key'))
    on conflict (product_id, key) do update set color_ar = excluded.color_ar, color_en = excluded.color_en,
      color_hex = excluded.color_hex, sort_order = excluded.sort_order;
  end loop;

  -- variants: drop removed ones, then update/insert
  select coalesce(array_agg((x ->> 'id')::uuid), '{}') into v_keep
  from jsonb_array_elements(v_variants) x where nullif(x ->> 'id', '') is not null;
  delete from public.product_variants where product_id = v_id and not (id = any (v_keep));

  for e in select * from jsonb_array_elements(v_variants) loop
    if nullif(e ->> 'id', '') is not null and exists (select 1 from public.product_variants where id = (e ->> 'id')::uuid and product_id = v_id) then
      update public.product_variants set
        color_key = e ->> 'color_key', color_ar = btrim(coalesce(e ->> 'color_ar', '')), color_en = btrim(coalesce(e ->> 'color_en', '')),
        color_hex = coalesce(e ->> 'color_hex', '#cccccc'), size = btrim(e ->> 'size'),
        stock_quantity = (e ->> 'stock_quantity')::integer, is_available = coalesce((e ->> 'is_available')::boolean, true)
      where id = (e ->> 'id')::uuid;
    else
      insert into public.product_variants (product_id, color_key, color_ar, color_en, color_hex, size, stock_quantity, is_available)
      values (v_id, e ->> 'color_key', btrim(coalesce(e ->> 'color_ar', '')), btrim(coalesce(e ->> 'color_en', '')),
              coalesce(e ->> 'color_hex', '#cccccc'), btrim(e ->> 'size'), (e ->> 'stock_quantity')::integer, coalesce((e ->> 'is_available')::boolean, true));
    end if;
  end loop;

  delete from public.product_colors c where c.product_id = v_id
    and not exists (select 1 from jsonb_array_elements(v_variants) x where x ->> 'color_key' = c.key);

  -- images: replace the list in order; report Storage objects no longer used
  select coalesce(array_agg(storage_path), '{}') into v_old_paths from public.product_images where product_id = v_id and storage_path is not null;
  delete from public.product_images where product_id = v_id;
  insert into public.product_images (product_id, url, storage_path, color_key, sort_order)
  select v_id, x ->> 'url', nullif(x ->> 'storage_path', ''), nullif(x ->> 'color_key', ''), n
  from jsonb_array_elements(v_images) with ordinality as t(x, n)
  where coalesce(x ->> 'url', '') <> '';

  select coalesce(array_agg(op), '{}') into v_removed from unnest(v_old_paths) op
  where not exists (select 1 from public.product_images pi where pi.product_id = v_id and pi.storage_path = op);

  return jsonb_build_object('id', v_id, 'removed_paths', to_jsonb(v_removed));
end;
$$;
revoke execute on function public.admin_save_product(jsonb) from public, anon;
grant execute on function public.admin_save_product(jsonb) to authenticated;
