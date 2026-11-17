-- Tag helpers. create_trade is unchanged; the app calls set_trade_tags after it.
-- All functions are SECURITY INVOKER so RLS applies; trade_tags' composite FKs
-- additionally guarantee a tag and trade belong to the same user.

-- Find a tag by (kind, name) case-insensitively, creating it if missing.
create function public.get_or_create_tag(p_kind text, p_name text) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_name text := trim(p_name);
  v_id   uuid;
begin
  if p_kind not in ('setup', 'mistake') then
    raise exception 'Invalid tag kind';
  end if;
  if v_name = '' or length(v_name) > 40 then
    raise exception 'Tag name must be 1 to 40 characters';
  end if;

  select id into v_id from public.tags
   where kind = p_kind and lower(name) = lower(v_name);
  if v_id is not null then
    return v_id;
  end if;

  insert into public.tags (kind, name) values (p_kind, v_name) returning id into v_id;
  return v_id;
end;
$$;

-- Replace a trade's tags with exactly p_tag_ids.
create function public.set_trade_tags(p_trade_id uuid, p_tag_ids uuid[]) returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_ids uuid[] := coalesce(p_tag_ids, '{}');
begin
  if not exists (select 1 from public.trades where id = p_trade_id) then
    raise exception 'Trade not found';
  end if;
  if (select count(*) from public.tags where id = any (v_ids))
     <> (select count(distinct x) from unnest(v_ids) as x) then
    raise exception 'Unknown tag';
  end if;

  delete from public.trade_tags
   where trade_id = p_trade_id and tag_id <> all (v_ids);

  insert into public.trade_tags (trade_id, tag_id)
  select p_trade_id, x from unnest(v_ids) as x
  on conflict do nothing;
end;
$$;

revoke all on function public.get_or_create_tag(text, text) from public, anon;
revoke all on function public.set_trade_tags(uuid, uuid[]) from public, anon;
grant execute on function public.get_or_create_tag(text, text) to authenticated;
grant execute on function public.set_trade_tags(uuid, uuid[]) to authenticated;
