create or replace function public.mark_transfer_order_paid_on_insert()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.payment_method = 'transfer'
    and nullif(btrim(new.payment_proof_url), '') is not null
  then
    new.payment_status := 'paid';
  end if;

  return new;
end;
$$;

revoke all on function public.mark_transfer_order_paid_on_insert() from public;

drop trigger if exists orders_mark_transfer_paid_on_insert on public.orders;

create trigger orders_mark_transfer_paid_on_insert
before insert on public.orders
for each row
execute function public.mark_transfer_order_paid_on_insert();

update public.orders
set payment_status = 'paid'
where payment_method = 'transfer'
  and nullif(btrim(payment_proof_url), '') is not null
  and payment_status <> 'paid';
