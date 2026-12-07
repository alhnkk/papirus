-- Papirus · Supabase şeması
-- Supabase panelinde SQL Editor'e yapıştırıp bir kez çalıştır.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  settings jsonb not null default '{}'::jsonb,
  updated_at bigint not null default 0
);

create table if not exists public.books (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  title text not null default '',
  author text not null default '',
  format text not null default 'txt',
  size bigint not null default 0,
  added_at bigint not null default 0,
  last_opened_at bigint,
  progress real not null default 0,
  location text,
  page integer not null default 1,
  total_pages integer not null default 0,
  cover text,
  favorite boolean not null default false,
  status text not null default 'unread',
  collections text[] not null default '{}',
  rating integer,
  text_content text,
  storage_path text,
  updated_at bigint not null default 0,
  deleted boolean not null default false,
  primary key (user_id, id)
);

create table if not exists public.sessions (
  user_id uuid not null references auth.users (id) on delete cascade,
  sync_id text not null,
  book_id text not null default '',
  date text not null default '',
  seconds integer not null default 0,
  started_at bigint not null default 0,
  ended_at bigint not null default 0,
  updated_at bigint not null default 0,
  deleted boolean not null default false,
  primary key (user_id, sync_id)
);

create table if not exists public.highlights (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  book_id text not null default '',
  cfi text,
  page integer,
  "text" text not null default '',
  note text,
  color text not null default 'amber',
  chapter text,
  percent real not null default 0,
  created_at bigint not null default 0,
  updated_at bigint not null default 0,
  deleted boolean not null default false,
  primary key (user_id, id)
);

create table if not exists public.bookmarks (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  book_id text not null default '',
  cfi text,
  page integer,
  label text not null default '',
  percent real not null default 0,
  created_at bigint not null default 0,
  updated_at bigint not null default 0,
  deleted boolean not null default false,
  primary key (user_id, id)
);

create table if not exists public.collections (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  name text not null default '',
  color text not null default '#0f766e',
  created_at bigint not null default 0,
  updated_at bigint not null default 0,
  deleted boolean not null default false,
  primary key (user_id, id)
);

create index if not exists books_updated_idx on public.books (user_id, updated_at);
create index if not exists sessions_updated_idx on public.sessions (user_id, updated_at);
create index if not exists highlights_updated_idx on public.highlights (user_id, updated_at);
create index if not exists bookmarks_updated_idx on public.bookmarks (user_id, updated_at);
create index if not exists collections_updated_idx on public.collections (user_id, updated_at);

alter table public.profiles enable row level security;
alter table public.books enable row level security;
alter table public.sessions enable row level security;
alter table public.highlights enable row level security;
alter table public.bookmarks enable row level security;
alter table public.collections enable row level security;

drop policy if exists "profiles own" on public.profiles;
create policy "profiles own" on public.profiles
  for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "books own" on public.books;
create policy "books own" on public.books
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "sessions own" on public.sessions;
create policy "sessions own" on public.sessions
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "highlights own" on public.highlights;
create policy "highlights own" on public.highlights
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "bookmarks own" on public.bookmarks;
create policy "bookmarks own" on public.bookmarks
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "collections own" on public.collections;
create policy "collections own" on public.collections
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, updated_at)
  values (new.id, 0)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into storage.buckets (id, name, public)
values ('books', 'books', false)
on conflict (id) do nothing;

drop policy if exists "books files read" on storage.objects;
create policy "books files read" on storage.objects
  for select to authenticated
  using (bucket_id = 'books' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "books files insert" on storage.objects;
create policy "books files insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'books' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "books files update" on storage.objects;
create policy "books files update" on storage.objects
  for update to authenticated
  using (bucket_id = 'books' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'books' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "books files delete" on storage.objects;
create policy "books files delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'books' and (storage.foldername(name))[1] = auth.uid()::text);
