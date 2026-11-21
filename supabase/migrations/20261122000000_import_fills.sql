-- Broker import: remember where each fill came from so re-importing a file cannot duplicate it,
-- and add one RPC that inserts many trades (with their fills) in a single transaction.

alter table public.executions
  add column source      text,   -- e.g. 'tradovate'; null for manually entered fills
  add column external_id text;   -- the broker's fill id

alter table public.executions
  add constraint executions_source_pair
  check ((source is null) = (external_id is null));

create unique index executions_external_uniq
  on public.executions (user_id, source, external_id)
  where external_id is not null;

-- p_trades: [{ instrument_id, direction, source, fills: [{ side, qty, price, fee, executed_at, external_id }] }]
-- Same rules as create_trade, applied to every trade. Any failure rolls back the whole import.
-- SECURITY INVOKER: RLS applies, so users can only use instruments they can see and only write their own rows.
create function public.import_trades(p_trades jsonb) returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  t            jsonb;
  v_trade      uuid;
  v_entry_side text;
  v_entry_qty  integer;
  v_exit_qty   integer;
  v_count      integer := 0;
begin
  if jsonb_typeof(p_trades) is distinct from 'array' or jsonb_array_length(p_trades) = 0 then
    raise exception 'No trades to import';
  end if;

  for t in select * from jsonb_array_elements(p_trades) loop
    if (t->>'direction') not in ('long', 'short') then
      raise exception 'Invalid direction';
    end if;
    if coalesce(t->>'source', '') = '' then
      raise exception 'Import source is required';
    end if;
    if not exists (select 1 from public.instruments where id = (t->>'instrument_id')::uuid) then
      raise exception 'Unknown instrument';
    end if;
    if jsonb_typeof(t->'fills') is distinct from 'array' or jsonb_array_length(t->'fills') = 0 then
      raise exception 'Every trade needs at least one fill';
    end if;

    v_entry_side := case t->>'direction' when 'long' then 'buy' else 'sell' end;

    select
      coalesce(sum(qty) filter (where side = v_entry_side), 0),
      coalesce(sum(qty) filter (where side <> v_entry_side), 0)
    into v_entry_qty, v_exit_qty
    from jsonb_to_recordset(t->'fills') as f(side text, qty integer);

    if v_entry_qty <= 0 then
      raise exception 'Trade needs at least one entry fill';
    end if;
    if v_exit_qty > v_entry_qty then
      raise exception 'Exit quantity exceeds entry quantity';
    end if;

    insert into public.trades (instrument_id, direction)
    values ((t->>'instrument_id')::uuid, t->>'direction')
    returning id into v_trade;

    insert into public.executions (trade_id, side, qty, price, fee, executed_at, source, external_id)
    select v_trade, f.side, f.qty, f.price, coalesce(f.fee, 0), f.executed_at, t->>'source', f.external_id
    from jsonb_to_recordset(t->'fills')
      as f(side text, qty integer, price numeric, fee numeric, executed_at timestamptz, external_id text);

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke all on function public.import_trades(jsonb) from public, anon;
grant execute on function public.import_trades(jsonb) to authenticated;
