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
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per day: the intention for the day, and whether it is exempt.
create table public.days (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  intention text not null default '' check (char_length(intention) <= 500),
  -- No reason is asked for or stored.
  exempt boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

create table public.prayer_logs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  prayer text not null check (prayer in ('fajr', 'dhuhr', 'asr', 'maghrib', 'isha')),
  status text not null default 'prayed' check (status in ('prayed', 'missed')),
  updated_at timestamptz not null default now(),
  primary key (user_id, date, prayer)
);

-- Quran, Taraweeh, dhikr, sunnah and personal habits share one structure.
create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('quran', 'taraweeh', 'dhikr', 'sunnah', 'personal')),
  name text not null check (char_length(name) between 1 and 120),
  unit text not null default '' check (char_length(unit) <= 24),
  target integer not null default 1 check (target between 1 and 100000),
  position integer not null default 0,
  start_date date not null default current_date,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create index habits_user_idx on public.habits (user_id);
create unique index habits_one_quran on public.habits (user_id) where kind = 'quran';
create unique index habits_one_taraweeh on public.habits (user_id) where kind = 'taraweeh';

create table public.habit_logs (
  habit_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  amount integer not null default 0 check (amount between 0 and 1000000),
  -- The target on that day, so changing it later never rewrites the past.
  target integer not null check (target between 1 and 100000),
  updated_at timestamptz not null default now(),
  primary key (habit_id, date),
  -- Both columns, so a log can never point at another user's habit.
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade
);
create index habit_logs_user_date_idx on public.habit_logs (user_id, date);
create index habit_logs_habit_user_idx on public.habit_logs (habit_id, user_id);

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

create table public.fasts (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date date not null,
  type text not null check (type in ('ramadan', 'monday_thursday', 'ayyam_al_beed', 'other')),
  status text not null check (status in ('kept', 'missed')),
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
    'profiles', 'days', 'prayer_logs', 'habits', 'habit_logs', 'goals', 'fasts', 'ramadan_seasons'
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
    'profiles', 'days', 'prayer_logs', 'habits', 'habit_logs', 'goals', 'fasts', 'ramadan_seasons'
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
