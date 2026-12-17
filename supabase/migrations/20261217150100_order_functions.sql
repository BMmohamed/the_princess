-- Tamper-proof order creation and admin status changes (CLAUDE.md §6)

alter table public.order_items add column stock_deducted integer not null default 0 check (stock_deducted >= 0);

-- Money formatting used in the official WhatsApp message
create or replace function public.format_money(p_amount numeric, p_symbol text, p_locale text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when p_locale = 'en' then p_symbol || n else n || ' ' || p_symbol end
  from (
    select case
      when p_amount = trunc(p_amount) then to_char(p_amount, 'FM999,999,999,990')
      else to_char(p_amount, 'FM999,999,999,990.00')
    end as n
  ) x;
$$;

/*
  create_order(items, customer, locale)
  items:    [{ "product_id": uuid, "variant_id": uuid, "quantity": int }]
  customer: { "name", "phone", "address", "note"? }
  Prices, delivery fee and totals are read/computed here; the caller can't supply them.
  Returns { order_id, order_code, whatsapp_number, message }.
*/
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

  -- Validate every requested line against the catalog (duplicates merged).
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

  -- Official message snapshot
  for r in select * from public.order_items where order_id = v_order_id order by name_ar loop
    v_lines := v_lines || '• '
      || case when v_locale = 'en' then r.name_en else r.name_ar end
      || ' | ' || case when v_locale = 'en' then r.color_en else r.color_ar end
      || ' | ' || case when r.size = 'One Size' then (case when v_locale = 'en' then 'One size' else 'مقاس واحد' end) else r.size end
      || ' × ' || r.quantity
      || ' = ' || public.format_money(r.line_total, s.currency_symbol, v_locale) || E'\n';
  end loop;

  if v_locale = 'en' then
    v_msg := 'New order · Al-Amira Boutique' || E'\n'
      || 'Invoice: ' || v_code || E'\n\n'
      || v_lines || E'\n'
      || 'Subtotal: ' || public.format_money(v_subtotal, s.currency_symbol, v_locale) || E'\n'
      || 'Delivery: ' || case when v_delivery = 0 then 'Free' else public.format_money(v_delivery, s.currency_symbol, v_locale) end || E'\n'
      || 'Total: ' || public.format_money(v_total, s.currency_symbol, v_locale) || E'\n\n'
      || 'Name: ' || v_name || E'\n'
      || 'Phone: ' || v_phone || E'\n'
      || 'Address: ' || v_address
      || case when v_note <> '' then E'\n' || 'Note: ' || v_note else '' end;
  else
    v_msg := 'طلب جديد · بوتيك الأميرة' || E'\n'
      || 'رقم الفاتورة: ' || v_code || E'\n\n'
      || v_lines || E'\n'
      || 'المجموع الفرعي: ' || public.format_money(v_subtotal, s.currency_symbol, v_locale) || E'\n'
      || 'التوصيل: ' || case when v_delivery = 0 then 'مجاني' else public.format_money(v_delivery, s.currency_symbol, v_locale) end || E'\n'
      || 'الإجمالي: ' || public.format_money(v_total, s.currency_symbol, v_locale) || E'\n\n'
      || 'الاسم: ' || v_name || E'\n'
      || 'الهاتف: ' || v_phone || E'\n'
      || 'العنوان: ' || v_address
      || case when v_note <> '' then E'\n' || 'ملاحظة: ' || v_note else '' end;
  end if;

  update public.orders set whatsapp_message = v_msg where id = v_order_id;
  insert into public.order_status_events (order_id, from_status, to_status) values (v_order_id, null, 'pending');

  return jsonb_build_object(
    'order_id', v_order_id,
    'order_code', v_code,
    'whatsapp_number', s.whatsapp_number,
    'message', v_msg
  );
end;
$$;

/*
  admin_set_order_status(order_id, status)
  pending → confirmed | cancelled
  confirmed → shipped | cancelled
  shipped → completed
  Stock is deducted (tracked products only) when an order becomes confirmed, once,
  and restored if a confirmed order is cancelled.
*/
create or replace function public.admin_set_order_status(p_order_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders;
  r record;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'order_not_found' using errcode = 'P0002';
  end if;

  if o.status = p_status then
    return jsonb_build_object('status', o.status, 'inventory_deducted', o.inventory_deducted);
  end if;

  if not (
    (o.status = 'pending' and p_status in ('confirmed', 'cancelled')) or
    (o.status = 'confirmed' and p_status in ('shipped', 'cancelled')) or
    (o.status = 'shipped' and p_status = 'completed')
  ) then
    raise exception 'invalid_transition' using errcode = '22023';
  end if;

  if p_status = 'confirmed' and not o.inventory_deducted then
    -- lock the variants involved, then check and deduct
    perform 1 from public.product_variants v
      where v.id in (select oi.variant_id from public.order_items oi where oi.order_id = o.id)
      for update;

    for r in
      select oi.id as item_id, oi.quantity, oi.name_ar, v.id as variant_id, v.stock_quantity, p.track_inventory
      from public.order_items oi
      join public.product_variants v on v.id = oi.variant_id
      join public.products p on p.id = v.product_id
      where oi.order_id = o.id and p.track_inventory
    loop
      if coalesce(r.stock_quantity, 0) < r.quantity then
        raise exception 'insufficient_stock' using errcode = 'P0001', detail = r.name_ar;
      end if;
      update public.product_variants set stock_quantity = coalesce(stock_quantity, 0) - r.quantity where id = r.variant_id;
      update public.order_items set stock_deducted = r.quantity where id = r.item_id;
    end loop;

    update public.orders set inventory_deducted = true where id = o.id;
  end if;

  if p_status = 'cancelled' and o.inventory_deducted then
    update public.product_variants v
      set stock_quantity = coalesce(v.stock_quantity, 0) + oi.stock_deducted
      from public.order_items oi
      where oi.order_id = o.id and oi.variant_id = v.id and oi.stock_deducted > 0;
    update public.order_items set stock_deducted = 0 where order_id = o.id;
    update public.orders set inventory_deducted = false where id = o.id;
  end if;

  update public.orders set status = p_status where id = o.id;
  insert into public.order_status_events (order_id, from_status, to_status, changed_by)
    values (o.id, o.status, p_status, (select auth.uid()));

  select * into o from public.orders where id = p_order_id;
  return jsonb_build_object('status', o.status, 'inventory_deducted', o.inventory_deducted);
end;
$$;

revoke execute on function public.create_order(jsonb, jsonb, text) from public;
grant execute on function public.create_order(jsonb, jsonb, text) to anon, authenticated;

revoke execute on function public.admin_set_order_status(uuid, text) from public, anon;
grant execute on function public.admin_set_order_status(uuid, text) to authenticated;

revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

revoke execute on function public.format_money(numeric, text, text) from public, anon, authenticated;

-- ───────────── Storage: product images (public read, admin write) ─────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "admins upload product images" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.is_admin()));
create policy "admins update product images" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));
create policy "admins delete product images" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));
