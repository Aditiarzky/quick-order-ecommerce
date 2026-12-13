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
      count(*) filter (
        where orders.payment_status = 'paid'
          and orders.status <> 'cancelled'
      ),
      'avg_order_value',
      coalesce(
        avg(orders.total_amount) filter (
          where orders.payment_status = 'paid'
            and orders.status <> 'cancelled'
        ),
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
          where item_orders.payment_status = 'paid'
            and item_orders.status <> 'cancelled'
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
      count(*) filter (where orders.payment_status = 'paid')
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
    where orders.payment_status = 'paid'
      and orders.status <> 'cancelled'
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

notify pgrst, 'reload schema';