-- Transfer orders are created before the customer uploads payment proof.
-- Remove only the obsolete wrapper created by the earlier application migration.
drop function if exists public.create_order(text, text, text, text, text, text, jsonb);

-- The database may be using the seven-argument function created manually.
-- Grant it only when the six-argument legacy function exists; otherwise the
-- migration must not fail while the function is being restored.
do $$
begin
  if to_regprocedure('public.create_order(text,text,text,text,text,jsonb)') is not null then
    grant execute on function public.create_order(text, text, text, text, text, jsonb)
      to anon, authenticated;
  end if;
  if to_regprocedure('public.create_order(text,text,text,jsonb,text,text,text)') is not null then
    grant execute on function public.create_order(text, text, text, jsonb, text, text, text)
      to anon, authenticated;
  end if;
end
$$;

notify pgrst, 'reload schema';
