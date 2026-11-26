-- Emotions felt during a trade: picked from a fixed list in the app (src/lib/emotions.ts), plus a free-text note.
alter table public.trades
  add column emotions      text[] not null default '{}',
  add column emotion_notes text;
