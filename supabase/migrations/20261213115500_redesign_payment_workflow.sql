alter table public.orders
  add column if not exists payment_proof_url text;

create or replace function public.submit_payment_proof(
  p_code text,
  p_payment_proof_url text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_url text := nullif(btrim(p_payment_proof_url), '');
  v_updated integer;
begin
  if v_url is null
    or length(v_url) > 2048
    or v_url !~ '^https://res[.]cloudinary[.]com/[^/]+/image/upload/(?:[^/]+/)*quickorder/payment-proofs/[^/?#]+([?].*)?$'
  then
    raise exception using errcode = '22023', message = 'URL bukti pembayaran tidak valid';
  end if;

  update public.orders
  set payment_proof_url = v_url
  where order_code = upper(btrim(p_code))
    and payment_method = 'transfer'
    and payment_status = 'unpaid'
    and status = 'pending';

  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$$;

create or replace function public.verify_transfer_payment(p_order_id uuid)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
begin
  if not public.is_admin() then
    raise exception using errcode = '42501', message = 'Akses admin diperlukan';
  end if;

  update public.orders
  set payment_status = 'paid', status = 'processing'
  where id = p_order_id
    and payment_method = 'transfer'
    and payment_proof_url is not null
    and status = 'pending'
  returning * into v_order;

  if not found then
    raise exception using errcode = '22023', message = 'Pesanan tidak siap diverifikasi';
  end if;

  return v_order;
end;
$$;

create or replace function public.start_processing_order(p_order_id uuid)
returns public.orders
language plpgsql security definer set search_path = public
as $$
declare v_order public.orders;
begin
  if not public.is_admin() then
    raise exception using errcode = '42501', message = 'Akses admin diperlukan';
  end if;
  update public.orders set status = 'processing'
  where id = p_order_id and status = 'pending' and payment_method = 'cod'
  returning * into v_order;
  if not found then
    raise exception using errcode = '22023', message = 'Pesanan COD belum siap diproses';
  end if;
  return v_order;
end;
$$;

revoke all on function public.start_processing_order(uuid) from public;
grant execute on function public.start_processing_order(uuid) to authenticated;

create or replace function public.complete_order(p_order_id uuid)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
begin
  if not public.is_admin() then
    raise exception using errcode = '42501', message = 'Akses admin diperlukan';
  end if;

  update public.orders
  set
    status = 'completed',
    payment_status = case
      when payment_method = 'cod' then 'paid'
      else payment_status
    end
  where id = p_order_id
    and status = 'processing'
    and (payment_method = 'cod' or payment_status = 'paid')
  returning * into v_order;

  if not found then
    raise exception using errcode = '22023', message = 'Pesanan belum siap diselesaikan';
  end if;

  return v_order;
end;
$$;

revoke all on function public.submit_payment_proof(text, text) from public;
grant execute on function public.submit_payment_proof(text, text) to anon, authenticated;
revoke all on function public.verify_transfer_payment(uuid) from public;
grant execute on function public.verify_transfer_payment(uuid) to authenticated;
revoke all on function public.complete_order(uuid) from public;
grant execute on function public.complete_order(uuid) to authenticated;

create or replace function public.get_order_by_code(p_code text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'order_code', orders.order_code,
    'customer_name', orders.customer_name,
    'status', orders.status,
    'payment_method', orders.payment_method,
    'payment_proof_url', orders.payment_proof_url,
    'payment_status', orders.payment_status,
    'total_amount', orders.total_amount,
    'created_at', orders.created_at,
    'items', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'product_name', order_items.product_name,
        'unit_price', order_items.unit_price,
        'quantity', order_items.quantity,
        'subtotal', order_items.subtotal
      ) order by order_items.id), '[]'::jsonb)
      from public.order_items
      where order_items.order_id = orders.id
    )
  )
  from public.orders
  where orders.order_code = upper(btrim(p_code))
    and upper(btrim(p_code)) ~ '^QO-[A-Z0-9]{6}$';
$$;

notify pgrst, 'reload schema';
