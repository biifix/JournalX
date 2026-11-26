-- Daily bias journal: one entry per trading day (daily_notes), plus screenshots (daily_images).
-- daily_notes.note holds the reasoning behind the bias. Files share the private "trade-images" bucket,
-- under <user_id>/daily/<date>/<file>, so the existing per-user storage policies already cover them.

alter table public.daily_notes
  add column bias       text check (bias in ('bullish', 'bearish', 'neutral')),
  add column key_levels text,
  add column outcome    text check (outcome in ('right', 'partial', 'wrong')),  -- marked at end of day
  add column recap      text;

create table public.daily_images (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  note_date   date not null,
  kind        text not null check (kind in ('bias', 'recap')),
  path        text not null unique,
  created_at  timestamptz not null default now(),
  check (path like user_id::text || '/daily/' || note_date::text || '/%')
);

create index daily_images_day_idx on public.daily_images (user_id, note_date, created_at);

alter table public.daily_images enable row level security;
create policy daily_images_owner on public.daily_images for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
