create or replace function public.start_processing_order(p_order_id uuid)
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
  set status = 'processing'
  where id = p_order_id
    and status = 'pending'
    and payment_method = 'cod'
  returning * into v_order;

  if not found then
    raise exception using errcode = '22023', message = 'Pesanan COD belum siap diproses';
  end if;

  return v_order;
end;
$$;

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
    and (
      payment_method = 'cod'
      or payment_status = 'paid'
    )
  returning * into v_order;

  if not found then
    raise exception using errcode = '22023', message = 'Pesanan belum siap diselesaikan';
  end if;

  return v_order;
end;
$$;

revoke all on function public.start_processing_order(uuid) from public;
grant execute on function public.start_processing_order(uuid) to authenticated;

revoke all on function public.complete_order(uuid) from public;
grant execute on function public.complete_order(uuid) to authenticated;

notify pgrst, 'reload schema';
