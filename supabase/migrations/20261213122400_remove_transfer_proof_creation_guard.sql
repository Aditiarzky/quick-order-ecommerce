do $$
declare
  v_function record;
  v_definition text;
  v_updated_definition text;
  v_updated_count integer := 0;
begin
  for v_function in
    select
      p.oid,
      pg_get_functiondef(p.oid) as definition
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'create_order'
      and pg_get_functiondef(p.oid) like '%Bukti pembayaran wajib diunggah untuk transfer%'
  loop
    v_definition := v_function.definition;
    v_updated_definition := regexp_replace(
      v_definition,
      'raise[[:space:]]+exception[^;]*Bukti pembayaran wajib diunggah untuk transfer[^;]*;',
      'null;',
      'gi'
    );

    if v_updated_definition = v_definition then
      raise exception 'Guard pembayaran transfer ditemukan tetapi statement RAISE-nya tidak dapat diubah';
    end if;

    execute v_updated_definition;
    v_updated_count := v_updated_count + 1;
  end loop;

  if v_updated_count = 0 then
    raise exception 'Tidak ada function public.create_order dengan guard bukti transfer; periksa definisi function aktif';
  end if;
end
$$;

notify pgrst, 'reload schema';
