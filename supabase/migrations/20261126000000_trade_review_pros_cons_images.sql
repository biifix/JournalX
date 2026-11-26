-- Trade review: written pros and cons, plus screenshots for each (and for the chart).
-- Files live in the private "trade-images" storage bucket under <user_id>/<trade_id>/<file>;
-- trade_images holds one row per file. Every policy is scoped to the owner.

alter table public.trades
  add column pros text,
  add column cons text;

create table public.trade_images (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  trade_id    uuid not null,
  kind        text not null check (kind in ('pro', 'con', 'chart')),
  path        text not null unique,   -- storage object name inside the bucket
  created_at  timestamptz not null default now(),
  -- the trade must belong to the same user; deleting the trade deletes these rows
  foreign key (trade_id, user_id) references public.trades (id, user_id) on delete cascade,
  -- files must sit in the owner's own folder for this trade
  check (path like user_id::text || '/' || trade_id::text || '/%')
);

create index trade_images_trade_idx on public.trade_images (trade_id, created_at);

alter table public.trade_images enable row level security;
create policy trade_images_owner on public.trade_images for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Private bucket: 10 MB per file, images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trade-images', 'trade-images', false, 10485760,
        array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

create policy trade_images_obj_select on storage.objects for select to authenticated
  using (bucket_id = 'trade-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy trade_images_obj_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'trade-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy trade_images_obj_delete on storage.objects for delete to authenticated
  using (bucket_id = 'trade-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
