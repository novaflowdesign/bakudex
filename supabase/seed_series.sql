-- One-off seed: run ONCE in Supabase Dashboard → SQL Editor, AFTER creating
-- your user account (Authentication → Users → Add user).
--
-- Not a migration, because every row needs your user_id, which does not exist
-- when migrations run. Safe to re-run: existing series are skipped.
-- Episodes are created automatically by the series_sync_episodes trigger.

do $$
declare
  v_user_id uuid;
  v_user_count int;
begin
  select count(*) into v_user_count from auth.users;
  if v_user_count <> 1 then
    raise exception 'Expected exactly 1 user in auth.users, found %', v_user_count;
  end if;

  select id into v_user_id from auth.users limit 1;

  insert into public.series (user_id, name, sort_order, episode_count)
  values
    (v_user_id, 'Battle Brawlers',    1, 52),
    (v_user_id, 'New Vestroia',       2, 52),
    (v_user_id, 'Gundalian Invaders', 3, 39),
    (v_user_id, 'Mechtanium Surge',   4, 46)
  on conflict (user_id, name) do nothing;
end;
$$;

-- Sanity check: should list 4 series with episode counts 52 / 52 / 39 / 46.
select s.name, s.episode_count, count(e.id) as episodes_created
from public.series s
left join public.episodes e on e.series_id = s.id
group by s.id
order by s.sort_order;
