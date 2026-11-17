-- Atomic trade creation: one call inserts the trade and its fills, and enforces the
-- checks the schema can't (see docs/data-model.md "Known limitations").
-- SECURITY INVOKER: runs as the caller, so RLS applies. The instruments select policy
-- means an instrument the user can't see is simply not found.
create function public.create_trade(
  p_instrument_id uuid,
  p_direction     text,
  p_planned_stop  numeric,
  p_rating        smallint,
  p_notes         text,
  p_fills         jsonb
) returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_trade      uuid;
  v_entry_side text;
  v_entry_qty  integer;
  v_exit_qty   integer;
begin
  if p_direction not in ('long', 'short') then
    raise exception 'Invalid direction';
  end if;
  if not exists (select 1 from public.instruments where id = p_instrument_id) then
    raise exception 'Unknown instrument';
  end if;
  if jsonb_typeof(p_fills) is distinct from 'array' or jsonb_array_length(p_fills) = 0 then
    raise exception 'At least one fill is required';
  end if;

  v_entry_side := case p_direction when 'long' then 'buy' else 'sell' end;

  select
    coalesce(sum(qty) filter (where side = v_entry_side), 0),
    coalesce(sum(qty) filter (where side <> v_entry_side), 0)
  into v_entry_qty, v_exit_qty
  from jsonb_to_recordset(p_fills) as f(side text, qty integer);

  if v_entry_qty <= 0 then
    raise exception 'Trade needs at least one entry fill';
  end if;
  if v_exit_qty > v_entry_qty then
    raise exception 'Exit quantity exceeds entry quantity';
  end if;

  insert into public.trades (instrument_id, direction, planned_stop_price, rating, notes)
  values (p_instrument_id, p_direction, p_planned_stop, p_rating, nullif(trim(p_notes), ''))
  returning id into v_trade;

  insert into public.executions (trade_id, side, qty, price, fee, executed_at)
  select v_trade, f.side, f.qty, f.price, coalesce(f.fee, 0), f.executed_at
  from jsonb_to_recordset(p_fills)
    as f(side text, qty integer, price numeric, fee numeric, executed_at timestamptz);

  return v_trade;
end;
$$;

revoke all on function public.create_trade(uuid, text, numeric, smallint, text, jsonb) from public, anon;
grant execute on function public.create_trade(uuid, text, numeric, smallint, text, jsonb) to authenticated;
