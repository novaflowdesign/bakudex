-- Keeps episodes in sync with series.episode_count.
--   INSERT series            -> creates episodes 1..episode_count
--   UPDATE count upward      -> adds the missing episodes
--   UPDATE count downward    -> deletes the trailing episodes, but refuses
--                               if any of them already has appearances
-- Done in the database (not the app) so it is atomic and also works for
-- the SQL seed and for rows inserted by hand in the Supabase dashboard.

create function public.sync_series_episodes()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.episode_count < old.episode_count then
    if exists (
      select 1
      from public.appearances a
      join public.episodes e on e.id = a.episode_id
      where e.series_id = new.id
        and e.number > new.episode_count
    ) then
      raise exception 'Cannot reduce episode_count to %: removed episodes have appearances', new.episode_count
        using errcode = 'check_violation';
    end if;

    delete from public.episodes
    where series_id = new.id
      and number > new.episode_count;
  end if;

  insert into public.episodes (user_id, series_id, number)
  select new.user_id, new.id, n
  from generate_series(1, new.episode_count) as n
  on conflict (series_id, number) do nothing;

  return null;
end;
$$;

create trigger series_sync_episodes
after insert or update of episode_count on public.series
for each row
execute function public.sync_series_episodes();
