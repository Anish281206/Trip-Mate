-- =============================================================================
-- Tripmate Initial Database Schema (Supabase Postgres + RLS)
-- Run in Supabase Dashboard -> SQL Editor -> New Query
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- Shared updated_at trigger helper
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. profiles (1:1 with auth.users)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  age smallint check (age is null or (age >= 13 and age <= 120)),
  email text not null default '',
  avatar_url text,
  theme_preference text not null default 'system'
    check (theme_preference in ('light', 'dark', 'system')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Auto-create profile row on auth.users insert (email signup, OTP, or OAuth)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
  v_phone text;
  v_age smallint;
  v_avatar text;
begin
  v_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, ''), '@', 1),
    'Traveler'
  );

  v_phone := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
    nullif(trim(new.phone), '')
  );

  begin
    v_age := nullif(trim(new.raw_user_meta_data ->> 'age'), '')::smallint;
    if v_age is not null and (v_age < 13 or v_age > 120) then
      v_age := null;
    end if;
  exception when others then
    v_age := null;
  end;

  v_avatar := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'picture'), '')
  );

  insert into public.profiles (id, full_name, phone, age, email, avatar_url)
  values (new.id, v_full_name, v_phone, v_age, coalesce(new.email, ''), v_avatar)
  on conflict (id) do update set
    full_name = case
      when public.profiles.full_name = '' then excluded.full_name
      else public.profiles.full_name
    end,
    email = coalesce(nullif(excluded.email, ''), public.profiles.email),
    phone = coalesce(public.profiles.phone, excluded.phone),
    avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 2. chats
-- -----------------------------------------------------------------------------
create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'New trip',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_chats_user_updated
  on public.chats (user_id, updated_at desc);

drop trigger if exists trg_chats_updated_at on public.chats;
create trigger trg_chats_updated_at
  before update on public.chats
  for each row execute function public.set_updated_at();

alter table public.chats enable row level security;

drop policy if exists "chats_select_own" on public.chats;
create policy "chats_select_own"
  on public.chats for select
  using (auth.uid() = user_id);

drop policy if exists "chats_insert_own" on public.chats;
create policy "chats_insert_own"
  on public.chats for insert
  with check (auth.uid() = user_id);

drop policy if exists "chats_update_own" on public.chats;
create policy "chats_update_own"
  on public.chats for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "chats_delete_own" on public.chats;
create policy "chats_delete_own"
  on public.chats for delete
  using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 3. messages
-- -----------------------------------------------------------------------------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'tool')),
  content text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_chat_created
  on public.messages (chat_id, created_at asc);

alter table public.messages enable row level security;

drop policy if exists "messages_select_own" on public.messages;
create policy "messages_select_own"
  on public.messages for select
  using (auth.uid() = user_id);

drop policy if exists "messages_insert_own" on public.messages;
create policy "messages_insert_own"
  on public.messages for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.chats c
      where c.id = chat_id and c.user_id = auth.uid()
    )
  );

drop policy if exists "messages_delete_own" on public.messages;
create policy "messages_delete_own"
  on public.messages for delete
  using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 4. itineraries
-- -----------------------------------------------------------------------------
create table if not exists public.itineraries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  chat_id uuid not null references public.chats (id) on delete cascade,
  title text not null,
  destination text not null,
  origin text,
  start_date date,
  end_date date,
  travellers smallint check (travellers is null or travellers >= 1),
  budget_amount numeric(12, 2),
  currency text not null default 'INR',
  markdown_content text not null,
  structured_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_itineraries_user_created
  on public.itineraries (user_id, created_at desc);

alter table public.itineraries enable row level security;

drop policy if exists "itineraries_select_own" on public.itineraries;
create policy "itineraries_select_own"
  on public.itineraries for select
  using (auth.uid() = user_id);

drop policy if exists "itineraries_insert_own" on public.itineraries;
create policy "itineraries_insert_own"
  on public.itineraries for insert
  with check (auth.uid() = user_id);

drop policy if exists "itineraries_delete_own" on public.itineraries;
create policy "itineraries_delete_own"
  on public.itineraries for delete
  using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 5. search_cache (server-only writes via service role; public read for
--    homepage_featured only)
-- -----------------------------------------------------------------------------
create table if not exists public.search_cache (
  cache_key text primary key,
  engine text not null check (
    engine in (
      'google_flights',
      'google_hotels',
      'google_travel_explore',
      'google_maps',
      'google_images',
      'homepage_featured'
    )
  ),
  query_params jsonb not null default '{}'::jsonb,
  response_data jsonb not null default '{}'::jsonb,
  fetched_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_error text,
  last_error_at timestamptz
);

create index if not exists idx_search_cache_engine_expires
  on public.search_cache (engine, expires_at);

alter table public.search_cache enable row level security;

drop policy if exists "search_cache_read_homepage" on public.search_cache;
create policy "search_cache_read_homepage"
  on public.search_cache for select
  using (engine = 'homepage_featured');

-- -----------------------------------------------------------------------------
-- 6. ai_rate_limits (server-only via RPC)
-- -----------------------------------------------------------------------------
create table if not exists public.ai_rate_limits (
  user_id uuid not null references auth.users (id) on delete cascade,
  window_start timestamptz not null,
  request_count integer not null default 1,
  primary key (user_id, window_start)
);

alter table public.ai_rate_limits enable row level security;

-- Atomic rate-limit checker called by server route handler with service role
create or replace function public.check_ai_rate_limit(
  p_user_id uuid,
  p_limit integer default 15,
  p_window_seconds integer default 60
)
returns table (
  allowed boolean,
  remaining integer,
  reset_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bucket_epoch bigint;
  v_window_start timestamptz;
  v_reset_at timestamptz;
  v_count integer;
begin
  v_bucket_epoch := floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds;
  v_window_start := to_timestamp(v_bucket_epoch);
  v_reset_at := v_window_start + make_interval(secs => p_window_seconds);

  -- Clean up old windows opportunistically (> 1 day old)
  delete from public.ai_rate_limits
  where window_start < now() - interval '1 day';

  insert into public.ai_rate_limits (user_id, window_start, request_count)
  values (p_user_id, v_window_start, 1)
  on conflict (user_id, window_start)
  do update set request_count = public.ai_rate_limits.request_count + 1
  returning request_count into v_count;

  return query
  select
    (v_count <= p_limit) as allowed,
    greatest(p_limit - v_count, 0) as remaining,
    v_reset_at as reset_at;
end;
$$;

revoke all on function public.check_ai_rate_limit(uuid, integer, integer) from public;
grant execute on function public.check_ai_rate_limit(uuid, integer, integer) to service_role;
