alter table public.orders
drop constraint if exists orders_payment_status_check;

alter table public.orders
add constraint orders_payment_status_check
check (payment_status in ('pending', 'unpaid', 'paid'));

update public.orders
set payment_status = 'pending'
where payment_method = 'cod'
  and payment_status = 'unpaid';

create or replace function public.create_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_address text,
  p_note text,
  p_payment_method text,
  p_items jsonb
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order_id uuid;
  v_code text;
  v_total numeric(12, 2) := 0;
  v_customer_name text := nullif(pg_catalog.btrim(p_customer_name), '');
  v_customer_phone text := nullif(pg_catalog.btrim(p_customer_phone), '');
  v_item jsonb;
  v_product record;
  v_product_row public.products%rowtype;
  v_quantity_text text;
  v_quantity_bigint bigint;
  v_quantity integer;
  v_attempt integer;
begin
  if v_customer_name is null or pg_catalog.char_length(v_customer_name) < 2 then
    raise exception using errcode = '22023', message = 'Nama minimal 2 karakter';
  end if;

  if v_customer_phone is null
    or v_customer_phone !~ '^(\+62|62|0)8[0-9]{8,12}$'
  then
    raise exception using errcode = '22023', message = 'Nomor telepon tidak valid';
  end if;

  if p_payment_method is null
    or p_payment_method not in ('cod', 'transfer')
  then
    raise exception using errcode = '22023', message = 'Metode pembayaran tidak valid';
  end if;

  if p_items is null or pg_catalog.jsonb_typeof(p_items) <> 'array' then
    raise exception using errcode = '22023', message = 'Keranjang harus berupa daftar produk';
  end if;

  if pg_catalog.jsonb_array_length(p_items) = 0 then
    raise exception using errcode = '22023', message = 'Keranjang kosong';
  end if;

  for v_item in
    select items.value
    from pg_catalog.jsonb_array_elements(p_items) as items(value)
  loop
    if pg_catalog.jsonb_typeof(v_item) is distinct from 'object' then
      raise exception using errcode = '22023', message = 'Item pesanan tidak valid';
    end if;

    if coalesce(v_item ->> 'product_id', '') !~*
      '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then
      raise exception using errcode = '22023', message = 'Produk tidak valid';
    end if;

    v_quantity_text := v_item ->> 'quantity';
    if v_quantity_text is null
      or v_quantity_text !~ '^[0-9]{1,10}$'
    then
      raise exception using errcode = '22023', message = 'Kuantitas tidak valid';
    end if;

    v_quantity_bigint := v_quantity_text::bigint;
    if v_quantity_bigint < 1 or v_quantity_bigint > 2147483647 then
      raise exception using errcode = '22023', message = 'Kuantitas tidak valid';
    end if;
  end loop;

  for v_attempt in 1..5 loop
    v_code := public.generate_order_code();
    insert into public.orders (
      order_code,
      customer_name,
      customer_phone,
      customer_address,
      note,
      payment_method,
      payment_status
    )
    values (
      v_code,
      v_customer_name,
      v_customer_phone,
      nullif(pg_catalog.btrim(p_customer_address), ''),
      nullif(pg_catalog.btrim(p_note), ''),
      p_payment_method,
      case when p_payment_method = 'cod' then 'pending' else 'unpaid' end
    )
    on conflict (order_code) do nothing
    returning id into v_order_id;

    if v_order_id is not null then
      exit;
    end if;
  end loop;

  if v_order_id is null then
    raise exception using errcode = 'P0001', message = 'Tidak dapat membuat kode pesanan. Silakan coba lagi.';
  end if;

  for v_product in
    select
      (items.value ->> 'product_id')::uuid as product_id,
      pg_catalog.sum((items.value ->> 'quantity')::bigint) as quantity
    from pg_catalog.jsonb_array_elements(p_items) as items(value)
    group by (items.value ->> 'product_id')::uuid
    order by (items.value ->> 'product_id')::uuid
  loop
    if v_product.quantity > 2147483647 then
      raise exception using errcode = '22023', message = 'Jumlah total produk tidak valid';
    end if;

    v_quantity := v_product.quantity::integer;

    select products.*
    into v_product_row
    from public.products as products
    where products.id = v_product.product_id
      and products.is_active
    for update;

    if not found then
      raise exception using errcode = 'P0001', message = 'Produk tidak tersedia';
    end if;

    if v_product_row.stock < v_quantity then
      raise exception using
        errcode = 'P0001',
        message = pg_catalog.format('Stok %s tidak mencukupi', v_product_row.name);
    end if;

    update public.products
    set stock = stock - v_quantity
    where id = v_product_row.id;

    insert into public.order_items (
      order_id,
      product_id,
      product_name,
      unit_price,
      quantity,
      subtotal
    )
    values (
      v_order_id,
      v_product_row.id,
      v_product_row.name,
      v_product_row.price,
      v_quantity,
      v_product_row.price * v_quantity
    );

    v_total := v_total + (v_product_row.price * v_quantity);
  end loop;

  update public.orders
  set total_amount = v_total
  where id = v_order_id;

  return v_code;
end;
$$;

revoke all on function public.create_order(text, text, text, text, text, jsonb) from public;
grant execute on function public.create_order(text, text, text, text, text, jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
