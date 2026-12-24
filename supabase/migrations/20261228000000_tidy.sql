-- Deletes by itself what the privacy policy says is not kept: once a day, early in the morning UTC.
--   Invitations of an address: when they have expired (they work for 14 days). Codes too.
--   Notifications: after 60 days.
--   Reports that were closed: 12 months after closing.
-- Run it after 20261227000000_circles.sql. Running it again changes nothing.

create or replace function public.tidy_up() returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.circle_invites where expires_at < now();
  delete from public.circle_notices where created_at < now() - interval '60 days';
  delete from public.circle_reports where closed_at < now() - interval '12 months';
  delete from public.learn_reports where closed_at < now() - interval '12 months';
end $$;
-- For the schedule only. Nobody can call it from the app.
revoke execute on function public.tidy_up() from public, anon, authenticated;

-- Supabase has pg_cron. A plain Postgres, as in the database checks, does without the schedule.
do $$ begin
  if exists (select from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron with schema pg_catalog;
    -- The same name replaces the earlier schedule.
    perform cron.schedule('tidy-up', '17 3 * * *', 'select public.tidy_up()');
  else
    raise notice 'pg_cron is not available, so nothing is scheduled';
  end if;
end $$;
