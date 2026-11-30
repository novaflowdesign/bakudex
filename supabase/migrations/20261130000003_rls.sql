-- Row Level Security: every row is visible/writable only by its owner.
-- `(select auth.uid())` instead of bare `auth.uid()` lets Postgres evaluate
-- the function once per query instead of once per row (Supabase recommendation).
-- WITH CHECK stops inserting/updating rows on behalf of another user.

alter table public.series      enable row level security;
alter table public.episodes    enable row level security;
alter table public.bakugans    enable row level security;
alter table public.variants    enable row level security;
alter table public.appearances enable row level security;
alter table public.owned_items enable row level security;

create policy "Owner full access" on public.series
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Owner full access" on public.episodes
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Owner full access" on public.bakugans
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Owner full access" on public.variants
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Owner full access" on public.appearances
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Owner full access" on public.owned_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Explicit table privileges. RLS already filters rows, but the anonymous
-- role has no business touching these tables at all (defense in depth).
revoke all on public.series, public.episodes, public.bakugans,
              public.variants, public.appearances, public.owned_items
  from anon;

grant select, insert, update, delete
  on public.series, public.episodes, public.bakugans,
     public.variants, public.appearances, public.owned_items
  to authenticated;
