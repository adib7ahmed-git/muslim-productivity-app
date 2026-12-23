-- First version of the database.
-- Every row belongs to one user. Row Level Security lets only that user read or change it.
-- Dates are the user's own calendar date, not a timestamp.

-- Tables -------------------------------------------------------------------

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  time_zone text not null default 'UTC' check (char_length(time_zone) <= 64),
  theme text not null default 'system' check (theme in ('system', 'light', 'dark')),
  -- Moves the calculated Hijri date to match local moon sighting.
  hijri_offset smallint not null default 0 check (hijri_offset between -2 and 2),
  -- Pages a day from now on. Past days keep the target stored in "days".
  quran_target smallint not null default 4 check (quran_target between 1 and 604),
  -- Progress is counted from this date.
  started_on date,
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per day, for everything that has a single value per day.
create table public.days (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  intention text not null default '' check (char_length(intention) <= 500),
  -- No reason is asked for or stored.
  exempt boolean not null default false,
  quran_pages smallint not null default 0 check (quran_pages between 0 and 604),
  quran_target smallint check (quran_target between 1 and 604),
  -- Empty means not recorded, which is different from "not tonight".
  taraweeh boolean,
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

-- A row means the prayer was recorded as prayed. Nothing is stored for the others.
create table public.prayer_logs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  prayer text not null check (prayer in ('fajr', 'dhuhr', 'asr', 'maghrib', 'isha')),
  updated_at timestamptz not null default now(),
  primary key (user_id, date, prayer)
);

-- Dhikr, sunnah and personal habits share one structure.
create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('dhikr', 'sunnah', 'personal')),
  -- Set for suggested practices. The app looks up their source by this key.
  key text check (char_length(key) between 1 and 64),
  name text not null check (char_length(name) between 1 and 120),
  arabic text check (char_length(arabic) <= 500),
  target integer not null default 1 check (target between 1 and 100000),
  -- 0 is Sunday. Empty means every day.
  weekdays smallint[] check (
    weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[] and cardinality(weekdays) between 1 and 7
  ),
  position integer not null default 0,
  -- The habit applies from "since" up to, but not including, "until".
  since date not null,
  until date check (until >= since),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, key)
);

create table public.habit_logs (
  habit_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  -- A count for dhikr, or 1 for a habit that was done.
  amount integer not null default 1 check (amount between 0 and 1000000),
  -- The target on that day, so changing it later never rewrites the past.
  target integer not null default 1 check (target between 1 and 100000),
  updated_at timestamptz not null default now(),
  primary key (habit_id, date),
  -- Both columns, so a log can never point at another user's habit.
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);
create index habit_logs_user_date_idx on public.habit_logs (user_id, date);

-- Tasks planned for one day.
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 300),
  planned_date date not null,
  priority text not null default 'medium' check (priority in ('high', 'medium', 'low')),
  deadline date,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index goals_user_date_idx on public.goals (user_id, planned_date);

-- Longer-term goals with a count to reach.
create table public.aims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 300),
  target integer not null default 1 check (target between 1 and 1000000),
  current integer not null default 0 check (current between 0 and 1000000),
  due date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index aims_user_idx on public.aims (user_id);

-- The kind of fast is worked out from the date, so it is not stored.
create table public.fasts (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  status text not null check (status in ('intended', 'kept', 'missed')),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

create table public.ramadan_seasons (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  hijri_year smallint not null check (hijri_year between 1400 and 1600),
  start_date date not null,
  length smallint not null default 30 check (length in (29, 30)),
  updated_at timestamptz not null default now(),
  primary key (user_id, hijri_year)
);

-- Privacy rules ------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'days', 'prayer_logs', 'habits', 'habit_logs', 'goals', 'aims', 'fasts', 'ramadan_seasons'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format(
      'create policy "Users manage only their own rows" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- Automatic updates --------------------------------------------------------

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'days', 'prayer_logs', 'habits', 'habit_logs', 'goals', 'aims', 'fasts', 'ramadan_seasons'
  ] loop
    execute format('create trigger set_updated_at before update on public.%I
                      for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- Every new account starts with a profile.
create function public.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id) values (new.id);
  return new;
end $$;

create trigger create_profile_after_signup after insert on auth.users
  for each row execute function public.create_profile();

-- Lets a signed-in user delete their account, which removes all their rows too.
create function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;

revoke execute on function public.set_updated_at(), public.create_profile(), public.delete_my_account()
  from public, anon, authenticated;
grant execute on function public.delete_my_account() to authenticated;
