-- =============================================================================
-- Tripmate 0002: Explicit table privileges for Supabase API roles
-- Newer Supabase projects do not auto-grant privileges on tables created via
-- SQL. RLS policies (from 0001) still restrict WHICH rows each user can access;
-- these grants only allow the roles to reach the tables at all.
-- Run in Supabase Dashboard -> SQL Editor -> New Query.
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Signed-in users: own rows only (enforced by RLS policies in 0001)
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.chats to authenticated;
grant select, insert, delete on public.messages to authenticated;
grant select, insert, delete on public.itineraries to authenticated;

-- Public read of the homepage cache only (RLS limits to engine = 'homepage_featured')
grant select on public.search_cache to anon, authenticated;

-- Server-side service role (cache writes, rate limiting). Never exposed to browsers.
grant all privileges on all tables in schema public to service_role;
grant execute on function public.check_ai_rate_limit(uuid, integer, integer) to service_role;

-- Apply the same service_role access to tables created in future migrations
alter default privileges in schema public grant all on tables to service_role;
