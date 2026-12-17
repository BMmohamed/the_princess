-- Customer self-service for pending WhatsApp orders: cancel/edit with a private token, and admin stale-draft cleanup.

-- Secret per order, handed only to the customer who created it. orders has no anon/customer SELECT policy.
alter table public.orders add column customer_token uuid not null default gen_random_uuid();
-- An edited order points at the cancelled draft it replaces.
alter table public.orders add column replaces_order_code text
  references public.orders (order_code) on update cascade on delete set null;
create unique index orders_replaces_order_code_key on public.orders (replaces_order_code) where replaces_order_code is not null;
-- Why a status changed when nobody signed in did it: customer_cancelled, stale_cleanup.
alter table public.order_status_events add column reason text;

-- ───────────── create_order: optional replaces_order_code, returns customer_token ─────────────
drop function if exists public.create_order(jsonb, jsonb, text);
create or replace function public.create_order(p_items jsonb, p_customer jsonb, p_locale text default 'ar', p_replaces_order_code text default null)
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
  v_token uuid;
  v_replaces text := nullif(upper(btrim(coalesce(p_replaces_order_code, ''))), '');
  v_replaces_line text := '';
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

  -- An edited order may only replace a cancelled invoice that nothing else replaces yet.
  if v_replaces is not null then
    if v_replaces !~ '^AMR-[0-9]{1,12}$'
       or not exists (select 1 from public.orders o where o.order_code = v_replaces and o.status = 'cancelled')
       or exists (select 1 from public.orders o where o.replaces_order_code = v_replaces) then
      raise exception 'invalid_replaces' using errcode = '22023';
    end if;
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
    locale, currency_code, currency_symbol, subtotal, delivery_fee, total, whatsapp_message, replaces_order_code
  ) values (
    v_number, v_code, v_name, v_phone, v_address, v_note,
    v_locale, s.currency_code, s.currency_symbol, v_subtotal, v_delivery, v_total, '', v_replaces
  ) returning id, customer_token into v_order_id, v_token;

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

  if v_replaces is not null then
    v_replaces_line := case when v_locale = 'en' then 'Note: Replaces earlier invoice #' else 'ملاحظة: تعديل للفاتورة السابقة #' end
      || v_replaces || E'\n';
  end if;

  if v_locale = 'en' then
    v_store := coalesce(nullif(s.store_name_en, ''), s.store_name_ar);
    v_msg := 'New order · ' || v_store || E'\n'
      || 'Invoice: ' || v_code || E'\n' || v_replaces_line || E'\n'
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
      || 'رقم الفاتورة: ' || v_code || E'\n' || v_replaces_line || E'\n'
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

  return jsonb_build_object('order_id', v_order_id, 'order_code', v_code, 'customer_token', v_token, 'whatsapp_number', s.whatsapp_number, 'message', v_msg);
end;
$$;
revoke execute on function public.create_order(jsonb, jsonb, text, text) from public;
grant execute on function public.create_order(jsonb, jsonb, text, text) to anon, authenticated;

/*
  cancel_pending_order(order_code, customer_token)
  pending            → cancelled (reason customer_cancelled; no stock was deducted while pending)
  cancelled          → { status: 'cancelled' } (idempotent)
  confirmed/shipped/completed → { status: 'already_processed', current_status }
  Wrong code or token → order_not_found (same error, so codes can't be probed).
*/
create or replace function public.cancel_pending_order(p_order_code text, p_customer_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders;
begin
  select * into o from public.orders
    where order_code = upper(btrim(coalesce(p_order_code, '')))
      and customer_token::text = lower(btrim(coalesce(p_customer_token, '')))
    for update;
  if not found then
    raise exception 'order_not_found' using errcode = 'P0002';
  end if;

  if o.status = 'cancelled' then
    return jsonb_build_object('status', 'cancelled');
  end if;
  if o.status <> 'pending' then
    return jsonb_build_object('status', 'already_processed', 'current_status', o.status);
  end if;

  update public.orders set status = 'cancelled' where id = o.id;
  insert into public.order_status_events (order_id, from_status, to_status, reason)
    values (o.id, 'pending', 'cancelled', 'customer_cancelled');
  return jsonb_build_object('status', 'cancelled');
end;
$$;
revoke execute on function public.cancel_pending_order(text, text) from public;
grant execute on function public.cancel_pending_order(text, text) to anon, authenticated;

/* cleanup_stale_pending_orders(hours) → number of pending orders older than `hours` that were cancelled. Admins only. */
create or replace function public.cleanup_stale_pending_orders(p_older_than_hours integer default 24)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  with stale as (
    update public.orders set status = 'cancelled'
    where status = 'pending'
      and created_at < now() - make_interval(hours => greatest(coalesce(p_older_than_hours, 24), 1))
    returning id
  ), logged as (
    insert into public.order_status_events (order_id, from_status, to_status, changed_by, reason)
    select id, 'pending', 'cancelled', (select auth.uid()), 'stale_cleanup' from stale
    returning 1
  )
  select count(*) into v_count from logged;
  return v_count;
end;
$$;
revoke execute on function public.cleanup_stale_pending_orders(integer) from public, anon;
grant execute on function public.cleanup_stale_pending_orders(integer) to authenticated;
