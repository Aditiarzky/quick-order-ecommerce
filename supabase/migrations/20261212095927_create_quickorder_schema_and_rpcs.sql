create extension if not exists pgcrypto;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price numeric(12, 2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  category text,
  image_url text,
  image_public_id text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique
    constraint orders_order_code_format_check
    check (order_code ~ '^QO-[A-Z0-9]{6}$'),
  customer_name text not null,
  customer_phone text not null,
  customer_address text,
  note text,
  payment_method text not null default 'cod'
    check (payment_method in ('cod', 'transfer')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'paid')),
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'completed', 'cancelled')),
  total_amount numeric(12, 2) not null default 0 check (total_amount >= 0),
  created_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  product_name text not null,
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  quantity integer not null check (quantity >= 1),
  subtotal numeric(12, 2) not null
    check (subtotal >= 0 and subtotal = unit_price * quantity)
);

create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index orders_created_at_idx on public.orders (created_at desc);
create index orders_status_idx on public.orders (status);
create index order_items_order_id_idx on public.order_items (order_id);
create index order_items_product_id_idx on public.order_items (product_id);

alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create policy products_public_read
on public.products
for select
to anon, authenticated
using (is_active or (select public.is_admin()));

create policy products_admin_write
on public.products
for all
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy orders_admin_all
on public.orders
for all
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy order_items_admin_read
on public.order_items
for select
to authenticated
using ((select public.is_admin()));

create policy admin_users_self_read
on public.admin_users
for select
to authenticated
using (user_id = (select auth.uid()));

grant usage on schema public to anon, authenticated;

revoke all on table
  public.products,
  public.orders,
  public.order_items,
  public.admin_users
from public, anon, authenticated;

grant select on table public.products to anon, authenticated;
grant insert, update, delete on table public.products to authenticated;

-- Anon SELECT stays subject to RLS, which returns no rows without an anon policy.
grant select on table public.orders, public.order_items to anon;
grant select, insert, update, delete on table public.orders to authenticated;
grant select on table public.order_items, public.admin_users to authenticated;

create or replace function public.generate_order_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
  random_bytes bytea;
  i integer;
begin
  loop
    random_bytes := pg_catalog.uuid_send(pg_catalog.gen_random_uuid());
    code := 'QO-';

    for i in 0..5 loop
      code := code || pg_catalog.substr(
        chars,
        (pg_catalog.get_byte(random_bytes, i) % 32) + 1,
        1
      );
    end loop;

    exit when not exists (
      select 1
      from public.orders
      where order_code = code
    );
  end loop;

  return code;
end;
$$;

revoke all on function public.generate_order_code() from public;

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
    raise exception using
      errcode = '22023',
      message = 'Nama minimal 2 karakter';
  end if;

  if v_customer_phone is null
    or v_customer_phone !~ '^(\+62|62|0)8[0-9]{8,12}$'
  then
    raise exception using
      errcode = '22023',
      message = 'Nomor telepon tidak valid';
  end if;

  if p_payment_method is null
    or p_payment_method not in ('cod', 'transfer')
  then
    raise exception using
      errcode = '22023',
      message = 'Metode pembayaran tidak valid';
  end if;

  if p_items is null or pg_catalog.jsonb_typeof(p_items) <> 'array' then
    raise exception using
      errcode = '22023',
      message = 'Keranjang harus berupa daftar produk';
  end if;

  if pg_catalog.jsonb_array_length(p_items) = 0 then
    raise exception using
      errcode = '22023',
      message = 'Keranjang kosong';
  end if;

  for v_item in
    select items.value
    from pg_catalog.jsonb_array_elements(p_items) as items(value)
  loop
    if pg_catalog.jsonb_typeof(v_item) is distinct from 'object' then
      raise exception using
        errcode = '22023',
        message = 'Item pesanan tidak valid';
    end if;

    if coalesce(v_item ->> 'product_id', '') !~*
      '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then
      raise exception using
        errcode = '22023',
        message = 'Produk tidak valid';
    end if;

    v_quantity_text := v_item ->> 'quantity';
    if v_quantity_text is null
      or v_quantity_text !~ '^[0-9]{1,10}$'
    then
      raise exception using
        errcode = '22023',
        message = 'Kuantitas tidak valid';
    end if;

    v_quantity_bigint := v_quantity_text::bigint;
    if v_quantity_bigint < 1 or v_quantity_bigint > 2147483647 then
      raise exception using
        errcode = '22023',
        message = 'Kuantitas tidak valid';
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
      payment_method
    )
    values (
      v_code,
      v_customer_name,
      v_customer_phone,
      nullif(pg_catalog.btrim(p_customer_address), ''),
      nullif(pg_catalog.btrim(p_note), ''),
      p_payment_method
    )
    on conflict (order_code) do nothing
    returning id into v_order_id;

    if v_order_id is not null then
      exit;
    end if;
  end loop;

  if v_order_id is null then
    raise exception using
      errcode = 'P0001',
      message = 'Tidak dapat membuat kode pesanan. Silakan coba lagi.';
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
      raise exception using
        errcode = '22023',
        message = 'Jumlah total produk tidak valid';
    end if;

    v_quantity := v_product.quantity::integer;

    select products.*
    into v_product_row
    from public.products as products
    where products.id = v_product.product_id
      and products.is_active
    for update;

    if not found then
      raise exception using
        errcode = 'P0001',
        message = 'Produk tidak tersedia';
    end if;

    if v_product_row.stock < v_quantity then
      raise exception using
        errcode = 'P0001',
        message = pg_catalog.format(
          'Stok %s tidak mencukupi',
          v_product_row.name
        );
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

revoke all on function public.create_order(text, text, text, text, text, jsonb)
from public;
grant execute on function public.create_order(text, text, text, text, text, jsonb)
to anon, authenticated;

create or replace function public.get_order_by_code(p_code text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'order_code', orders.order_code,
    'customer_name', orders.customer_name,
    'status', orders.status,
    'payment_method', orders.payment_method,
    'payment_status', orders.payment_status,
    'total_amount', orders.total_amount,
    'created_at', orders.created_at,
    'items', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'product_name', order_items.product_name,
            'unit_price', order_items.unit_price,
            'quantity', order_items.quantity,
            'subtotal', order_items.subtotal
          )
          order by order_items.id
        ),
        '[]'::jsonb
      )
      from public.order_items
      where order_items.order_id = orders.id
    )
  )
  from public.orders
  where orders.order_code = upper(btrim(p_code))
    and upper(btrim(p_code)) ~ '^QO-[A-Z0-9]{6}$';
$$;

revoke all on function public.get_order_by_code(text) from public;
grant execute on function public.get_order_by_code(text) to anon, authenticated;

create or replace function public.get_orders_by_codes(p_codes text[])
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_codes is not null and cardinality(p_codes) > 50 then
    raise exception using
      errcode = '22023',
      message = 'Maksimal 50 kode pesanan';
  end if;

  return (
    select coalesce(
      jsonb_agg(results.order_data order by results.created_at desc),
      '[]'::jsonb
    )
    from (
      select
        orders.created_at,
        jsonb_build_object(
          'order_code', orders.order_code,
          'status', orders.status,
          'payment_method', orders.payment_method,
          'payment_status', orders.payment_status,
          'total_amount', orders.total_amount,
          'created_at', orders.created_at,
          'item_count', (
            select coalesce(sum(order_items.quantity), 0)
            from public.order_items
            where order_items.order_id = orders.id
          )
        ) as order_data
      from public.orders
      join (
        select distinct upper(btrim(codes.code)) as code
        from unnest(coalesce(p_codes, array[]::text[])) as codes(code)
        where upper(btrim(codes.code)) ~ '^QO-[A-Z0-9]{6}$'
        order by upper(btrim(codes.code))
        limit 50
      ) as requested_codes
        on requested_codes.code = orders.order_code
      order by orders.created_at desc
      limit 50
    ) as results
  );
end;
$$;

revoke all on function public.get_orders_by_codes(text[]) from public;
grant execute on function public.get_orders_by_codes(text[]) to anon, authenticated;

create or replace function public.restock_on_cancel()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item record;
begin
  if new.status = 'cancelled' and old.status is distinct from 'cancelled' then
    for v_item in
      select
        order_items.product_id,
        sum(order_items.quantity) as quantity
      from public.order_items
      where order_items.order_id = new.id
      group by order_items.product_id
      order by order_items.product_id
    loop
      update public.products
      set stock = stock + v_item.quantity
      where id = v_item.product_id;
    end loop;
  end if;

  return new;
end;
$$;

revoke all on function public.restock_on_cancel() from public;

create trigger trg_restock_on_cancel
after update of status on public.orders
for each row
execute function public.restock_on_cancel();

create or replace function public.dashboard_summary(
  p_from timestamptz,
  p_to timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_admin()) then
    raise exception using errcode = '42501', message = 'Forbidden';
  end if;

  if p_from is null or p_to is null or p_from > p_to then
    raise exception using
      errcode = '22023',
      message = 'Rentang tanggal tidak valid';
  end if;

  return (
    select jsonb_build_object(
      'total_revenue',
      coalesce(
        sum(orders.total_amount) filter (
          where orders.payment_status = 'paid'
            and orders.status <> 'cancelled'
        ),
        0
      ),
      'total_orders',
      count(*) filter (where orders.status <> 'cancelled'),
      'avg_order_value',
      coalesce(
        avg(orders.total_amount) filter (where orders.status <> 'cancelled'),
        0
      ),
      'pending_orders',
      count(*) filter (where orders.status = 'pending'),
      'items_sold',
      coalesce(
        (
          select sum(order_items.quantity)
          from public.order_items
          join public.orders as item_orders
            on item_orders.id = order_items.order_id
          where item_orders.status <> 'cancelled'
            and item_orders.created_at between p_from and p_to
        ),
        0
      ),
      'status_breakdown',
      jsonb_build_object(
        'pending', count(*) filter (where orders.status = 'pending'),
        'processing', count(*) filter (where orders.status = 'processing'),
        'completed', count(*) filter (where orders.status = 'completed'),
        'cancelled', count(*) filter (where orders.status = 'cancelled')
      )
    )
    from public.orders
    where orders.created_at between p_from and p_to
  );
end;
$$;

create or replace function public.sales_by_day(
  p_from timestamptz,
  p_to timestamptz
)
returns table(day date, revenue numeric, order_count bigint)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_admin()) then
    raise exception using errcode = '42501', message = 'Forbidden';
  end if;

  if p_from is null or p_to is null or p_from > p_to then
    raise exception using
      errcode = '22023',
      message = 'Rentang tanggal tidak valid';
  end if;

  return query
    select
      (orders.created_at at time zone 'Asia/Jakarta')::date,
      coalesce(
        sum(orders.total_amount) filter (where orders.payment_status = 'paid'),
        0
      ),
      count(*)
    from public.orders
    where orders.status <> 'cancelled'
      and orders.created_at between p_from and p_to
    group by 1
    order by 1;
end;
$$;

create or replace function public.top_products(
  p_from timestamptz,
  p_to timestamptz,
  p_limit integer default 5
)
returns table(product_name text, total_qty bigint, total_sales numeric)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_admin()) then
    raise exception using errcode = '42501', message = 'Forbidden';
  end if;

  if p_from is null or p_to is null or p_from > p_to then
    raise exception using
      errcode = '22023',
      message = 'Rentang tanggal tidak valid';
  end if;

  if p_limit is null or p_limit < 1 or p_limit > 50 then
    raise exception using
      errcode = '22023',
      message = 'Batas produk harus antara 1 dan 50';
  end if;

  return query
    select
      order_items.product_name,
      sum(order_items.quantity)::bigint,
      sum(order_items.subtotal)
    from public.order_items
    join public.orders
      on orders.id = order_items.order_id
    where orders.status <> 'cancelled'
      and orders.created_at between p_from and p_to
    group by order_items.product_name
    order by sum(order_items.quantity) desc
    limit p_limit;
end;
$$;

revoke all on function public.dashboard_summary(timestamptz, timestamptz)
from public, anon;
revoke all on function public.sales_by_day(timestamptz, timestamptz)
from public, anon;
revoke all on function public.top_products(timestamptz, timestamptz, integer)
from public, anon;

grant execute on function public.dashboard_summary(timestamptz, timestamptz)
to authenticated;
grant execute on function public.sales_by_day(timestamptz, timestamptz)
to authenticated;
grant execute on function public.top_products(timestamptz, timestamptz, integer)
to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
end;
$$;

insert into public.products (
  name,
  description,
  price,
  stock,
  category,
  image_url
)
values
  (
    'Kabel USB-C ke USB-C 1 m',
    'Kabel braided, mendukung pengisian cepat hingga 60W',
    45000,
    80,
    'Power',
    'https://res.cloudinary.com/ddmtvnh6o/image/upload/v1797068349/my-app-folder/mflbpanuai08cqdh0xbp.webp'
  ),
  (
    'Charger GaN 33W',
    'Charger kecil 2 port (USB-C dan USB-A), pengisian cepat',
    149000,
    35,
    'Power',
    'https://res.cloudinary.com/ddmtvnh6o/image/upload/v1797068395/my-app-folder/swnjwvahresy3u6jxtnh.webp'
  ),
  (
    'Powerbank 10.000 mAh',
    'Powerbank slim dengan output USB-C PD 20W',
    189000,
    25,
    'Power',
    'https://res.cloudinary.com/ddmtvnh6o/image/upload/v1797068434/my-app-folder/r53xx10doew0kblfs65s.webp'
  ),
  (
    'Earbuds Bluetooth TWS',
    'Earbuds nirkabel dengan casing charging, baterai hingga 24 jam',
    175000,
    30,
    'Audio',
    'https://res.cloudinary.com/ddmtvnh6o/image/upload/v1797068473/my-app-folder/mkiqcmlwnsf4d5vwdmqt.webp'
  ),
  (
    'Headphone Bluetooth',
    'Headphone over-ear, bass kuat, bisa dilipat',
    259000,
    12,
    'Audio',
    'https://res.cloudinary.com/ddmtvnh6o/image/upload/v1797068506/my-app-folder/yofvqinxvlp7axalvx6v.webp'
  ),
  (
    'Mouse Wireless 2.4G',
    'Mouse nirkabel senyap dengan receiver USB',
    79000,
    40,
    'Aksesoris',
    'https://res.cloudinary.com/ddmtvnh6o/image/upload/v1797068551/my-app-folder/i5kzh56rotiiwggbdjf9.webp'
  ),
  (
    'Stand Laptop Aluminium',
    'Stand laptop lipat, tinggi bisa diatur',
    119000,
    4,
    'Aksesoris',
    'https://res.cloudinary.com/ddmtvnh6o/image/upload/v1797068587/my-app-folder/lgtjbn7ipetpnr34nibw.webp'
  ),
  (
    'Webcam Full HD 1080p',
    'Webcam dengan mikrofon bawaan untuk meeting online',
    229000,
    0,
    'Aksesoris',
    'https://res.cloudinary.com/ddmtvnh6o/image/upload/v1797068587/my-app-folder/lgtjbn7ipetpnr34nibw.webp'
  );