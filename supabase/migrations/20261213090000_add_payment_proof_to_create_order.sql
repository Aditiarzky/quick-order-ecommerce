alter table public.orders
  add column if not exists payment_proof_url text;

create or replace function public.create_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_address text,
  p_note text,
  p_payment_method text,
  p_payment_proof_url text,
  p_items jsonb
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
  v_proof_url text := nullif(pg_catalog.btrim(p_payment_proof_url), '');
begin
  if p_payment_method = 'transfer' then
    if v_proof_url is null then
      raise exception using
        errcode = '22023',
        message = 'Bukti pembayaran wajib diunggah untuk transfer';
    end if;

    if pg_catalog.char_length(v_proof_url) > 2048
      or v_proof_url !~ '^https://res[.]cloudinary[.]com/[^/]+/image/upload/(?:[^/]+/)*quickorder/payment-proofs/[^/?#]+([?].*)?$'
    then
      raise exception using
        errcode = '22023',
        message = 'URL bukti pembayaran tidak valid';
    end if;
  else
    v_proof_url := null;
  end if;

  v_code := public.create_order(
    p_customer_name,
    p_customer_phone,
    p_customer_address,
    p_note,
    p_payment_method,
    p_items
  );

  update public.orders
  set
    payment_status = case
      when p_payment_method = 'transfer'
        and v_proof_url is not null
      then 'paid'
      else payment_status
    end,
    payment_proof_url = v_proof_url
  where order_code = v_code;

  return v_code;
end;
$$;

revoke all on function public.create_order(text, text, text, text, text, jsonb)
from anon, authenticated;

revoke all on function public.create_order(text, text, text, text, text, text, jsonb)
from public;
grant execute on function public.create_order(text, text, text, text, text, text, jsonb)
to anon, authenticated;
