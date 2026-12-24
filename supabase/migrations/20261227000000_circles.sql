-- The Accountability Circle: small private groups with shared challenges, check-ins and encouragement.
--
-- Nobody can read or write these tables directly, signed in or not. Row Level Security is on
-- without a policy, and every way in is a function below that first asks who is calling and what
-- they are in that Circle. A check-in that is private leaves this file only for its own author.

-- Tables -------------------------------------------------------------------

create table public.circles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  description text not null default '' check (char_length(description) <= 400),
  purpose text not null check (purpose in ('faith', 'quran', 'wellbeing', 'growth', 'ramadan', 'general')),
  cover text not null check (cover in ('forest', 'olive', 'night', 'clay', 'plum', 'stone')),
  -- A listed Circle shows its name, description and size to people who look for one. They have to ask.
  listed boolean not null default false,
  -- Also someone with an invitation link waits for a yes.
  approval boolean not null default false,
  members_invite boolean not null default false,
  members_challenge boolean not null default true,
  -- The last day. Empty means that it goes on.
  ends_on date,
  created_at timestamptz not null default now()
);

-- Everything a person does in a Circle hangs on this row, so leaving takes all of it away.
create table public.circle_members (
  circle_id uuid not null references public.circles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('creator', 'moderator', 'member')),
  -- What this Circle calls them. The profile itself is never shown to anyone.
  name text not null check (char_length(name) between 1 and 40),
  -- How their check-ins start out. "general" says that a goal was met, and not which one.
  visibility text not null default 'private' check (visibility in ('private', 'general', 'circle')),
  muted boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);
create index circle_members_user_idx on public.circle_members (user_id);
create unique index circle_one_creator_idx on public.circle_members (circle_id) where role = 'creator';

-- A link with a code, or an invitation for one address.
create table public.circle_invites (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  invited_by uuid not null,
  code text unique,
  email text check (char_length(email) between 3 and 254),
  max_uses smallint check (max_uses between 1 and 30),
  uses smallint not null default 0,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  check ((code is null) <> (email is null)),
  unique (circle_id, email),
  foreign key (circle_id, invited_by) references public.circle_members (circle_id, user_id) on delete cascade
);
create index circle_invites_email_idx on public.circle_invites (email) where email is not null;
create index circle_invites_by_idx on public.circle_invites (circle_id, invited_by);

create table public.circle_requests (
  circle_id uuid not null references public.circles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  note text not null default '' check (char_length(note) <= 300),
  declined_at timestamptz,
  -- Taken back by the person after a no, which they are not told about.
  withdrawn boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);
create index circle_requests_user_idx on public.circle_requests (user_id);

-- Removed for good. They cannot come back with a link, an invitation or a request.
create table public.circle_bans (
  circle_id uuid not null references public.circles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);
create index circle_bans_user_idx on public.circle_bans (user_id);

-- Two people who do not see each other's words, in any Circle.
create table public.circle_blocks (
  user_id uuid not null references auth.users (id) on delete cascade,
  blocked uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, blocked),
  check (user_id <> blocked)
);
create index circle_blocks_blocked_idx on public.circle_blocks (blocked);

-- "each": everyone keeps it for themselves. "together": one total that the Circle adds up.
create table public.circle_challenges (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  created_by uuid,
  kind text not null check (kind in ('each', 'together')),
  title text not null check (char_length(title) between 1 and 100),
  description text not null default '' check (char_length(description) <= 600),
  category text not null check (category in ('faith', 'growth', 'fitness', 'ramadan', 'other')),
  frequency text check (frequency in ('daily', 'weekly', 'custom')),
  -- How many days of each week, for "weekly". Weeks are counted from the first day.
  times smallint check (times between 1 and 7),
  -- 0 is Sunday, for "custom".
  weekdays smallint[] check (weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[] and cardinality(weekdays) between 1 and 7),
  -- For one check-in, or for the whole Circle when it is counted together.
  target integer not null default 1 check (target between 1 and 1000000),
  unit text not null default '' check (char_length(unit) <= 20),
  starts_on date not null,
  ends_on date,
  late_join boolean not null default true,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, circle_id),
  foreign key (circle_id, created_by) references public.circle_members (circle_id, user_id) on delete set null (created_by),
  check (ends_on between starts_on and starts_on + 366),
  check (kind = 'together' or (ends_on is not null and frequency is not null)),
  check (frequency is distinct from 'weekly' or times is not null),
  check (frequency is distinct from 'custom' or weekdays is not null)
);
create index circle_challenges_circle_idx on public.circle_challenges (circle_id, starts_on);
create index circle_challenges_by_idx on public.circle_challenges (circle_id, created_by);

create table public.circle_participants (
  challenge_id uuid not null,
  circle_id uuid not null,
  user_id uuid not null,
  visibility text not null default 'private' check (visibility in ('private', 'general', 'circle')),
  joined_at timestamptz not null default now(),
  primary key (challenge_id, user_id),
  foreign key (challenge_id, circle_id) references public.circle_challenges (id, circle_id) on delete cascade,
  foreign key (circle_id, user_id) references public.circle_members (circle_id, user_id) on delete cascade
);
create index circle_participants_member_idx on public.circle_participants (circle_id, user_id);

-- One a day for each person and challenge.
create table public.circle_checkins (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null,
  user_id uuid not null,
  date date not null,
  amount integer not null check (amount between 0 and 1000000),
  met boolean not null,
  visibility text not null check (visibility in ('private', 'general', 'circle')),
  -- Always theirs alone, whatever the check-in itself says.
  reflection text not null default '' check (char_length(reflection) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (challenge_id, user_id, date),
  foreign key (challenge_id, user_id) references public.circle_participants (challenge_id, user_id) on delete cascade
);

-- What the Circle sees, newest first. A check-in is here only while it is shared, and a general
-- one is stored without its challenge, so that nothing that reads this table can give it away.
create table public.circle_posts (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  -- Empty for something the Circle did as a whole.
  author uuid,
  kind text not null check (kind in ('announcement', 'reflection', 'discussion', 'encouragement', 'checkin', 'milestone', 'joined', 'challenge')),
  body text not null default '' check (char_length(body) <= 2000),
  challenge_id uuid references public.circle_challenges (id) on delete cascade,
  checkin_id uuid unique references public.circle_checkins (id) on delete cascade,
  -- Who is encouraged.
  person uuid,
  -- Check-ins for a person. For the Circle, percent of the goal.
  milestone smallint,
  created_at timestamptz not null default now(),
  unique (id, circle_id),
  foreign key (circle_id, author) references public.circle_members (circle_id, user_id) on delete cascade,
  foreign key (circle_id, person) references public.circle_members (circle_id, user_id) on delete cascade
);
create index circle_posts_feed_idx on public.circle_posts (circle_id, created_at desc);
create index circle_posts_author_idx on public.circle_posts (circle_id, author, created_at);
create index circle_posts_person_idx on public.circle_posts (circle_id, person) where person is not null;
create index circle_posts_challenge_idx on public.circle_posts (challenge_id) where challenge_id is not null;
create unique index circle_posts_milestone_idx on public.circle_posts (challenge_id, author, milestone) nulls not distinct where kind = 'milestone';

create table public.circle_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null,
  circle_id uuid not null,
  author uuid not null,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  foreign key (post_id, circle_id) references public.circle_posts (id, circle_id) on delete cascade,
  foreign key (circle_id, author) references public.circle_members (circle_id, user_id) on delete cascade
);
create index circle_comments_post_idx on public.circle_comments (post_id, created_at);
create index circle_comments_author_idx on public.circle_comments (circle_id, author, created_at);

create table public.circle_reactions (
  post_id uuid not null,
  circle_id uuid not null,
  user_id uuid not null,
  emoji text not null check (emoji in ('❤️', '🤲', '⭐', '💪')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id, emoji),
  foreign key (post_id, circle_id) references public.circle_posts (id, circle_id) on delete cascade,
  foreign key (circle_id, user_id) references public.circle_members (circle_id, user_id) on delete cascade
);
create index circle_reactions_member_idx on public.circle_reactions (circle_id, user_id);

-- Notifications. The same key is one line: ten reactions to a post do not become ten.
create table public.circle_notices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  circle_id uuid not null references public.circles (id) on delete cascade,
  kind text not null check (kind in ('invitations', 'requests', 'challenges', 'deadlines', 'checkins', 'encouragement', 'announcements', 'milestones')),
  what text not null,
  key text not null,
  actor uuid references auth.users (id) on delete cascade,
  others smallint not null default 0,
  post_id uuid references public.circle_posts (id) on delete cascade,
  challenge_id uuid references public.circle_challenges (id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique (user_id, key)
);
create index circle_notices_user_idx on public.circle_notices (user_id, created_at desc);
create index circle_notices_circle_idx on public.circle_notices (circle_id);
create index circle_notices_actor_idx on public.circle_notices (actor);
create index circle_notices_post_idx on public.circle_notices (post_id);
create index circle_notices_challenge_idx on public.circle_notices (challenge_id);

-- What someone does not want to hear about. Every check-in would be too much, so that starts off.
create table public.circle_prefs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  muted text[] not null default '{checkins}' check (muted <@ array['invitations', 'requests', 'challenges', 'reminders', 'deadlines', 'checkins', 'encouragement', 'announcements', 'milestones'])
);

-- For the moderators of the Circle, and for whoever runs NIYYAH, also after the Circle is gone.
create table public.circle_reports (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid references public.circles (id) on delete set null,
  reporter uuid references auth.users (id) on delete set null,
  person uuid references auth.users (id) on delete set null,
  kind text not null check (kind in ('post', 'comment', 'member', 'circle')),
  target uuid not null,
  -- The words as they were, because they may be deleted before anyone looks.
  words text not null default '',
  reason text not null check (reason in ('unkind', 'harassment', 'inappropriate', 'spam', 'other')),
  note text not null default '' check (char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create index circle_reports_circle_idx on public.circle_reports (circle_id) where closed_at is null;
create index circle_reports_reporter_idx on public.circle_reports (reporter, created_at);
create index circle_reports_person_idx on public.circle_reports (person);

-- Wrong codes, counted by the hour, so that codes cannot be guessed.
create table public.circle_tries (user_id uuid primary key references auth.users (id) on delete cascade, hour timestamptz not null, tries smallint not null);

do $$
declare t text;
begin
  foreach t in array array['circles', 'circle_members', 'circle_invites', 'circle_requests', 'circle_bans', 'circle_blocks', 'circle_challenges', 'circle_participants', 'circle_checkins',
    'circle_posts', 'circle_comments', 'circle_reactions', 'circle_notices', 'circle_prefs', 'circle_reports', 'circle_tries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- Helpers. Only the functions after them can call these. --------------------

-- A refusal that the app can explain. See src/lib/circles/problems.ts.
create function public.circle_fail(p_what text) returns void language plpgsql set search_path = '' as $$
begin raise exception '%', p_what using errcode = 'check_violation'; end $$;

create function public.circle_role(p_circle uuid) returns text language sql stable set search_path = '' as $$
  select role from public.circle_members where circle_id = p_circle and user_id = auth.uid();
$$;
-- The same answer for a Circle that does not exist and for one that is someone else's.
create function public.circle_need(p_circle uuid, variadic p_roles text[] default array['creator', 'moderator', 'member']) returns void language plpgsql stable set search_path = '' as $$
begin
  if public.circle_role(p_circle) is null then raise exception 'not-a-member' using errcode = 'insufficient_privilege'; end if;
  if not public.circle_role(p_circle) = any (p_roles) then raise exception 'not-allowed' using errcode = 'insufficient_privilege'; end if;
end $$;
create function public.circle_signed_in() returns uuid language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'signed-out' using errcode = 'insufficient_privilege'; end if;
  return auth.uid();
end $$;
-- The person's own calendar date, which is at most a day away from the date in Greenwich.
create function public.circle_day(p_today date) returns date language plpgsql stable set search_path = '' as $$
begin
  if p_today is null or abs(p_today - (now() at time zone 'utc')::date) > 1 then perform public.circle_fail('wrong-date'); end if;
  return p_today;
end $$;
-- For reading, a device whose clock is wrong is shown the nearest day that it can be somewhere.
create function public.circle_near_day(p_today date) returns date language sql stable set search_path = '' as $$
  select least(greatest(coalesce(p_today, d), d - 1), d + 1) from (select (now() at time zone 'utc')::date as d) x;
$$;
create function public.circle_apart(p_one uuid, p_other uuid) returns boolean language sql stable set search_path = '' as $$
  select exists (select from public.circle_blocks where (user_id = p_one and blocked = p_other) or (user_id = p_other and blocked = p_one));
$$;
create function public.circle_name(p_name text) returns text language sql stable set search_path = '' as $$
  select left(coalesce(nullif(trim(p_name), ''), (select nullif(trim(display_name), '') from public.profiles where user_id = auth.uid()), 'A member'), 40);
$$;
create function public.circle_moderators(p_circle uuid) returns uuid[] language sql stable set search_path = '' as $$
  select coalesce(array_agg(user_id), '{}') from public.circle_members where circle_id = p_circle and role <> 'member';
$$;
-- Only an address that was confirmed, so nobody can take an invitation by signing up as someone else.
create function public.circle_my_email() returns text language sql stable set search_path = '' as $$
  select lower(email) from auth.users where id = auth.uid() and email_confirmed_at is not null;
$$;
-- Ten characters of 32, which is fifty random bits. Without I, L, O and U, which are misread.
create function public.circle_code() returns text language sql volatile set search_path = '' as $$
  select string_agg(substr('0123456789ABCDEFGHJKMNPQRSTVWXYZ', get_byte(b, i) % 32 + 1, 1), '')
  from (select uuid_send(gen_random_uuid()) as b) r, unnest(array[0, 1, 2, 3, 4, 5, 9, 10, 11, 12]) i;
$$;
create function public.circle_read_code(p_code text) returns text language sql immutable set search_path = '' as $$
  select translate(regexp_replace(upper(p_code), '[^0-9A-Z]', '', 'g'), 'OIL', '011');
$$;

create function public.circle_notify(p_circle uuid, p_to uuid[], p_kind text, p_what text, p_key text, p_post uuid default null, p_challenge uuid default null) returns void language sql set search_path = '' as $$
  insert into public.circle_notices as n (user_id, circle_id, kind, what, key, actor, post_id, challenge_id)
  select distinct t, p_circle, p_kind, p_what, p_key, auth.uid(), p_post, p_challenge
  from unnest(p_to) t
  left join public.circle_members m on m.circle_id = p_circle and m.user_id = t
  left join public.circle_prefs f on f.user_id = t
  where t is distinct from auth.uid() and not coalesce(m.muted, false) and p_kind <> all (coalesce(f.muted, '{checkins}')) and not public.circle_apart(t, auth.uid())
  on conflict (user_id, key) do update
    set actor = excluded.actor, what = excluded.what, created_at = now(), read_at = null, others = case when n.read_at is null then least(n.others + 1, 99) else 0 end
    where n.read_at is not null or n.actor is distinct from excluded.actor;
$$;

create function public.circle_card(p_circle uuid) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', c.id, 'name', c.name, 'description', c.description, 'purpose', c.purpose, 'cover', c.cover, 'endsOn', c.ends_on,
    'count', (select count(*) from public.circle_members m where m.circle_id = c.id))
  from public.circles c where c.id = p_circle;
$$;

-- Days on which a check-in counts, over the whole challenge. src/lib/circles/progress.ts has the same rule.
create function public.circle_planned(p_challenge uuid) returns integer language sql stable set search_path = '' as $$
  select case c.frequency
    when 'daily' then c.ends_on - c.starts_on + 1
    when 'weekly' then (c.ends_on - c.starts_on + 1) / 7 * c.times + least((c.ends_on - c.starts_on + 1) % 7, c.times)
    when 'custom' then (select count(*) from generate_series(0, c.ends_on - c.starts_on) i where extract(dow from c.starts_on + i) = any (c.weekdays))
  end::integer from public.circle_challenges c where c.id = p_challenge;
$$;
-- What each person has shared of a challenge. Nothing here says that anything is missing or private.
create function public.circle_shared(p_challenge uuid) returns table (user_id uuid, shared bigint) language sql stable set search_path = '' as $$
  select w.user_id, sum(w.n)::bigint from (
    select k.user_id, case when c.kind = 'together' then sum(k.amount) when c.frequency = 'weekly' then least(count(*), c.times) else count(*) end as n
    from public.circle_challenges c join public.circle_checkins k on k.challenge_id = c.id
    where c.id = p_challenge and k.visibility = 'circle' and k.met
    group by k.user_id, c.kind, c.frequency, c.times, case when c.frequency = 'weekly' then (k.date - c.starts_on) / 7 end
  ) w group by w.user_id;
$$;
-- A challenge that this person can still check in to today and has not.
create function public.circle_due(p_circle uuid, p_today date) returns integer language sql stable set search_path = '' as $$
  select count(*)::integer
  from public.circle_challenges c join public.circle_participants p on p.challenge_id = c.id and p.user_id = auth.uid() join public.circles g on g.id = c.circle_id
  where c.circle_id = p_circle and c.kind = 'each' and c.closed_at is null and p_today between c.starts_on and c.ends_on and (g.ends_on is null or g.ends_on >= p_today)
    and not exists (select from public.circle_checkins k where k.challenge_id = c.id and k.user_id = auth.uid() and k.date = p_today)
    and case c.frequency when 'daily' then true when 'custom' then extract(dow from p_today) = any (c.weekdays)
      else (select count(*) from public.circle_checkins k where k.challenge_id = c.id and k.user_id = auth.uid() and k.met and (k.date - c.starts_on) / 7 = (p_today - c.starts_on) / 7) < c.times end;
$$;

-- When someone leaves, is removed or deletes their account, the rows above go by themselves. This
-- does the rest: a Circle without its creator goes to the moderator or member who has been there longest.
create function public.circle_member_left() returns trigger language plpgsql security definer set search_path = '' as $$
declare next uuid;
begin
  if not exists (select from public.circles where id = old.circle_id) then return null; end if;
  delete from public.circle_notices where circle_id = old.circle_id and (user_id = old.user_id or actor = old.user_id);
  if old.role = 'creator' then
    select user_id into next from public.circle_members where circle_id = old.circle_id order by (role = 'moderator') desc, joined_at, user_id limit 1;
    if next is null then delete from public.circles where id = old.circle_id;
    else update public.circle_members set role = 'creator' where circle_id = old.circle_id and user_id = next; end if;
  end if;
  return null;
end $$;
create trigger circle_member_left after delete on public.circle_members for each row execute function public.circle_member_left();

-- The one way into a Circle. Says "joined", "requested", "full", "ended" or "invalid".
create function public.circle_enter(p_circle uuid, p_name text, p_note text, p_ask boolean) returns text language plpgsql set search_path = '' as $$
declare me uuid := public.circle_signed_in(); c public.circles;
begin
  -- One at a time, so that the last place is given once.
  select * into c from public.circles where id = p_circle for update;
  -- Nobody is told that they were removed.
  if c.id is null or exists (select from public.circle_bans where circle_id = p_circle and user_id = me) then return 'invalid'; end if;
  if public.circle_role(p_circle) is not null then return 'joined'; end if;
  if c.ends_on < (now() at time zone 'utc')::date - 1 then return 'ended'; end if;
  if p_ask then
    -- Asking again after a no has to wait a month, and looks the same meanwhile.
    insert into public.circle_requests as r (circle_id, user_id, name, note) values (p_circle, me, public.circle_name(p_name), left(trim(coalesce(p_note, '')), 300))
      on conflict (circle_id, user_id) do update set name = excluded.name, note = excluded.note, declined_at = null, withdrawn = false, created_at = now()
      where r.declined_at < now() - interval '30 days';
    if not found then update public.circle_requests set withdrawn = false where circle_id = p_circle and user_id = me;
    else perform public.circle_notify(p_circle, public.circle_moderators(p_circle), 'requests', 'asked', 'requests:' || p_circle); end if;
    return 'requested';
  end if;
  if (select count(*) from public.circle_members where circle_id = p_circle) >= 30 then return 'full'; end if;
  if (select count(*) from public.circle_members where user_id = me) >= 20 then perform public.circle_fail('too-many-circles'); end if;
  insert into public.circle_members (circle_id, user_id, name) values (p_circle, me, public.circle_name(p_name));
  insert into public.circle_posts (circle_id, author, kind) values (p_circle, me, 'joined');
  delete from public.circle_requests where circle_id = p_circle and user_id = me;
  delete from public.circle_invites where circle_id = p_circle and email = public.circle_my_email();
  return 'joined';
end $$;

-- Circles -------------------------------------------------------------------

-- Makes a Circle, or changes one that this person created.
create function public.save_circle(p_circle uuid, p_details jsonb, p_name text default null) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := public.circle_signed_in(); made uuid := p_circle; d public.circles;
begin
  d := jsonb_populate_record(null::public.circles, p_details - 'id' - 'created_at');
  d.name := trim(d.name); d.description := coalesce(trim(d.description), '');
  if d.ends_on < (now() at time zone 'utc')::date - 1 then perform public.circle_fail('wrong-date'); end if;
  if p_circle is null then
    if (select count(*) from public.circle_members where user_id = me) >= 20 then perform public.circle_fail('too-many-circles'); end if;
    insert into public.circles (name, description, purpose, cover, listed, approval, members_invite, members_challenge, ends_on)
      values (d.name, d.description, d.purpose, d.cover, coalesce(d.listed, false), coalesce(d.approval, false), coalesce(d.members_invite, false), coalesce(d.members_challenge, true), d.ends_on)
      returning id into made;
    insert into public.circle_members (circle_id, user_id, role, name) values (made, me, 'creator', public.circle_name(p_name));
  else
    perform public.circle_need(p_circle, 'creator');
    update public.circles set name = d.name, description = d.description, purpose = d.purpose, cover = d.cover, listed = coalesce(d.listed, listed), approval = coalesce(d.approval, approval),
      members_invite = coalesce(d.members_invite, members_invite), members_challenge = coalesce(d.members_challenge, members_challenge), ends_on = d.ends_on where id = p_circle;
  end if;
  return made;
end $$;
create function public.delete_circle(p_circle uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform public.circle_need(p_circle, 'creator'); delete from public.circles where id = p_circle; end $$;
create function public.leave_circle(p_circle uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform public.circle_need(p_circle); delete from public.circle_members where circle_id = p_circle and user_id = auth.uid(); end $$;

-- How this person is in one Circle: the name it sees, how check-ins start out, and silence.
create function public.set_my_circle(p_circle uuid, p_name text, p_visibility text, p_muted boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.circle_need(p_circle);
  update public.circle_members set name = public.circle_name(p_name), visibility = p_visibility, muted = p_muted where circle_id = p_circle and user_id = auth.uid();
end $$;

create function public.circles_home(p_today date) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := public.circle_signed_in(); mail text := public.circle_my_email(); muted text[];
begin
  p_today := public.circle_near_day(p_today);
  select f.muted into muted from public.circle_prefs f where f.user_id = me;
  muted := coalesce(muted, '{checkins}');
  delete from public.circle_notices where user_id = me and created_at < now() - interval '60 days';
  delete from public.circle_invites where email = mail and expires_at < now();
  if 'deadlines' <> all (muted) then
    insert into public.circle_notices (user_id, circle_id, kind, what, key, challenge_id)
      select me, c.circle_id, 'deadlines', 'ends', 'ends:' || c.id || ':' || c.ends_on, c.id
      from public.circle_participants p join public.circle_challenges c on c.id = p.challenge_id join public.circle_members m on m.circle_id = p.circle_id and m.user_id = p.user_id
      where p.user_id = me and not m.muted and c.closed_at is null and c.starts_on < p_today and c.ends_on between p_today and p_today + 2
      on conflict (user_id, key) do nothing;
  end if;
  return jsonb_build_object(
    'circles', (select coalesce(jsonb_agg(public.circle_card(m.circle_id) || jsonb_build_object('role', m.role, 'due', public.circle_due(m.circle_id, p_today),
        'names', (select jsonb_agg(x.name) from (select o.name from public.circle_members o where o.circle_id = m.circle_id order by o.user_id = me, o.joined_at limit 4) x),
        'waiting', case when m.role = 'member' then 0 else (select count(*) from public.circle_requests r where r.circle_id = m.circle_id and r.declined_at is null) end) order by m.joined_at), '[]')
      from public.circle_members m where m.user_id = me),
    'invitations', (select coalesce(jsonb_agg(jsonb_build_object('invite', i.id, 'circle', public.circle_card(i.circle_id), 'from', b.name) order by i.created_at desc), '[]')
      from public.circle_invites i join public.circle_members b on b.circle_id = i.circle_id and b.user_id = i.invited_by
      where i.email = mail and i.expires_at > now() and not public.circle_apart(me, i.invited_by)
        and not exists (select from public.circle_members o where o.circle_id = i.circle_id and o.user_id = me) and not exists (select from public.circle_bans o where o.circle_id = i.circle_id and o.user_id = me)),
    'asked', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'cover', c.cover) order by r.created_at), '[]') from public.circle_requests r join public.circles c on c.id = r.circle_id where r.user_id = me and not r.withdrawn and (r.declined_at is null or r.declined_at > now() - interval '30 days')),
    'unread', (select count(*) from public.circle_notices n where n.user_id = me and n.read_at is null),
    'muted', to_jsonb(muted));
end $$;

create function public.find_circles(p_search text default '', p_purpose text default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := public.circle_signed_in();
begin
  return (select coalesce(jsonb_agg(public.circle_card(c.id) || jsonb_build_object('asked', exists (select from public.circle_requests r where r.circle_id = c.id and r.user_id = me and not r.withdrawn and (r.declined_at is null or r.declined_at > now() - interval '30 days'))) order by c.created_at desc), '[]')
    from (select * from public.circles c where c.listed and (c.ends_on is null or c.ends_on >= current_date) and (p_purpose is null or c.purpose = p_purpose)
        and (trim(coalesce(p_search, '')) = '' or strpos(lower(c.name || ' ' || c.description), lower(trim(p_search))) > 0)
        and not exists (select from public.circle_members m where m.circle_id = c.id and (m.user_id = me or (m.role = 'creator' and public.circle_apart(me, m.user_id))))
        and not exists (select from public.circle_bans b where b.circle_id = c.id and b.user_id = me)
      order by c.created_at desc limit 50) c);
end $$;

-- Invitations and requests --------------------------------------------------

create function public.circle_may_invite(p_circle uuid) returns void language plpgsql stable set search_path = '' as $$
begin
  perform public.circle_need(p_circle);
  if public.circle_role(p_circle) = 'member' and not (select members_invite from public.circles where id = p_circle) then perform public.circle_need(p_circle, 'creator', 'moderator'); end if;
end $$;
create function public.create_circle_link(p_circle uuid, p_days integer, p_uses integer default null) returns text language plpgsql security definer set search_path = '' as $$
declare made text := public.circle_code();
begin
  perform public.circle_may_invite(p_circle);
  if p_days not between 1 and 30 then perform public.circle_fail('wrong-date'); end if;
  if (select count(*) from public.circle_invites where circle_id = p_circle and code is not null and expires_at > now()) >= 20 then perform public.circle_fail('too-many-links'); end if;
  insert into public.circle_invites (circle_id, invited_by, code, max_uses, expires_at) values (p_circle, auth.uid(), made, p_uses, now() + make_interval(days => p_days));
  return made;
end $$;
-- Gives no sign of whether the address has an account. Anyone could look people up otherwise.
create function public.invite_to_circle(p_circle uuid, p_email text) returns void language plpgsql security definer set search_path = '' as $$
declare address text := lower(trim(p_email)); them uuid; made uuid;
begin
  perform public.circle_may_invite(p_circle);
  if address !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then perform public.circle_fail('wrong-email'); end if;
  if (select count(*) from public.circle_invites where invited_by = auth.uid() and email is not null and created_at > now() - interval '1 day') >= 20 then perform public.circle_fail('slow-down'); end if;
  insert into public.circle_invites (circle_id, invited_by, email, expires_at) values (p_circle, auth.uid(), address, now() + interval '14 days')
    on conflict (circle_id, email) do update set invited_by = excluded.invited_by, expires_at = excluded.expires_at returning id into made;
  select id into them from auth.users where lower(email) = address and email_confirmed_at is not null;
  if them is not null and not exists (select from public.circle_members where circle_id = p_circle and user_id = them) and not exists (select from public.circle_bans where circle_id = p_circle and user_id = them) then
    perform public.circle_notify(p_circle, array[them], 'invitations', 'invited', 'invite:' || made);
  end if;
end $$;
create function public.withdraw_circle_invite(p_invite uuid) returns void language plpgsql security definer set search_path = '' as $$
declare i public.circle_invites;
begin
  select * into i from public.circle_invites where id = p_invite;
  perform public.circle_need(i.circle_id);
  if i.invited_by <> auth.uid() then perform public.circle_need(i.circle_id, 'creator', 'moderator'); end if;
  delete from public.circle_notices where key = 'invite:' || p_invite;
  delete from public.circle_invites where id = p_invite;
end $$;

-- The invitation behind a code, or null. Twenty wrong codes in an hour close it for that hour.
create function public.circle_try_code(p_code text) returns public.circle_invites language plpgsql set search_path = '' as $$
declare me uuid := public.circle_signed_in(); i public.circle_invites; this_hour timestamptz := date_trunc('hour', now());
begin
  if (select tries from public.circle_tries where user_id = me and hour = this_hour) >= 20 then return null; end if;
  select * into i from public.circle_invites where code = public.circle_read_code(p_code) and expires_at > now() and (max_uses is null or uses < max_uses)
    and not exists (select from public.circle_bans b where b.circle_id = circle_invites.circle_id and b.user_id = me);
  if i.id is null then
    insert into public.circle_tries as t (user_id, hour, tries) values (me, this_hour, 1)
      on conflict (user_id) do update set hour = excluded.hour, tries = case when t.hour = excluded.hour then t.tries + 1 else 1 end;
    return null;
  end if;
  return i;
end $$;
create function public.open_circle_code(p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i public.circle_invites := public.circle_try_code(p_code);
begin
  if i.id is null then return null; end if;
  return jsonb_build_object('circle', public.circle_card(i.circle_id), 'from', (select name from public.circle_members where circle_id = i.circle_id and user_id = i.invited_by),
    'asks', (select approval from public.circles where id = i.circle_id), 'member', public.circle_role(i.circle_id) is not null);
end $$;
create function public.join_circle(p_code text, p_name text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i public.circle_invites := public.circle_try_code(p_code); state text; already boolean;
begin
  if i.id is null then return jsonb_build_object('state', 'invalid'); end if;
  -- Held until the end, so that a link for one person lets in one.
  select * into i from public.circle_invites where id = i.id and (max_uses is null or uses < max_uses) for update;
  if i.id is null then return jsonb_build_object('state', 'invalid'); end if;
  already := public.circle_role(i.circle_id) is not null or exists (select from public.circle_requests where circle_id = i.circle_id and user_id = auth.uid());
  state := public.circle_enter(i.circle_id, p_name, '', (select approval from public.circles where id = i.circle_id));
  if state in ('joined', 'requested') and not already then update public.circle_invites set uses = uses + 1 where id = i.id; end if;
  return jsonb_build_object('state', state, 'circle', i.circle_id);
end $$;
create function public.answer_circle_invitation(p_invite uuid, p_accept boolean, p_name text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare i public.circle_invites; state text := 'declined';
begin
  perform public.circle_signed_in();
  select * into i from public.circle_invites where id = p_invite and email = public.circle_my_email() and expires_at > now();
  if i.id is null then return jsonb_build_object('state', 'invalid'); end if;
  if p_accept then
    -- The word of a moderator is enough. A member's invitation follows the Circle's own rule.
    state := public.circle_enter(i.circle_id, p_name, '', (select approval from public.circles where id = i.circle_id)
      and (select role from public.circle_members where circle_id = i.circle_id and user_id = i.invited_by) = 'member');
  end if;
  if state in ('joined', 'requested', 'declined') then
    delete from public.circle_notices where key = 'invite:' || i.id;
    delete from public.circle_invites where id = i.id;
  end if;
  return jsonb_build_object('state', state, 'circle', i.circle_id);
end $$;

create function public.ask_to_join_circle(p_circle uuid, p_name text default null, p_note text default '') returns text language plpgsql security definer set search_path = '' as $$
begin
  perform public.circle_signed_in();
  if not exists (select from public.circles where id = p_circle and listed) then return 'invalid'; end if;
  if (select count(*) from public.circle_requests where user_id = auth.uid() and created_at > now() - interval '1 day') >= 10 then perform public.circle_fail('slow-down'); end if;
  return public.circle_enter(p_circle, p_name, p_note, true);
end $$;
create function public.withdraw_circle_request(p_circle uuid) returns void language sql security definer set search_path = '' as $$
  update public.circle_requests set withdrawn = true where circle_id = p_circle and user_id = auth.uid() and declined_at is not null;
  delete from public.circle_requests where circle_id = p_circle and user_id = auth.uid() and declined_at is null;
$$;
create function public.answer_circle_request(p_circle uuid, p_person uuid, p_accept boolean) returns void language plpgsql security definer set search_path = '' as $$
declare r public.circle_requests;
begin
  perform public.circle_need(p_circle, 'creator', 'moderator');
  perform from public.circles where id = p_circle for update;
  select * into r from public.circle_requests where circle_id = p_circle and user_id = p_person and declined_at is null;
  if r.user_id is null then perform public.circle_fail('gone'); end if;
  -- The notification follows what is still open.
  delete from public.circle_notices where circle_id = p_circle and what = 'asked' and (actor = p_person or not exists (select from public.circle_requests o where o.circle_id = p_circle and o.declined_at is null and o.user_id <> p_person));
  update public.circle_notices set others = greatest(others - 1, 0) where circle_id = p_circle and what = 'asked';
  if not p_accept then update public.circle_requests set declined_at = now() where circle_id = p_circle and user_id = p_person; return; end if;
  if (select count(*) from public.circle_members where circle_id = p_circle) >= 30 then perform public.circle_fail('full'); end if;
  insert into public.circle_members (circle_id, user_id, name) values (p_circle, p_person, r.name);
  insert into public.circle_posts (circle_id, author, kind) values (p_circle, p_person, 'joined');
  delete from public.circle_requests where circle_id = p_circle and user_id = p_person;
  perform public.circle_notify(p_circle, array[p_person], 'requests', 'accepted', 'accepted:' || p_circle);
end $$;

-- Members -------------------------------------------------------------------

create function public.set_circle_role(p_circle uuid, p_person uuid, p_role text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.circle_need(p_circle, 'creator');
  if p_person = auth.uid() or not exists (select from public.circle_members where circle_id = p_circle and user_id = p_person) then perform public.circle_fail('gone'); end if;
  if p_role = 'creator' then update public.circle_members set role = 'moderator' where circle_id = p_circle and user_id = auth.uid(); end if;
  update public.circle_members set role = p_role where circle_id = p_circle and user_id = p_person;
end $$;
create function public.remove_circle_member(p_circle uuid, p_person uuid, p_for_good boolean default false) returns void language plpgsql security definer set search_path = '' as $$
declare them public.circle_members;
begin
  perform public.circle_need(p_circle, 'creator', 'moderator');
  select * into them from public.circle_members where circle_id = p_circle and user_id = p_person;
  if them.user_id is null then perform public.circle_fail('gone'); end if;
  if them.role <> 'member' or p_person = auth.uid() then perform public.circle_need(p_circle, 'creator'); end if;
  if p_person = auth.uid() then perform public.circle_fail('gone'); end if;
  if p_for_good then insert into public.circle_bans (circle_id, user_id, name) values (p_circle, p_person, them.name) on conflict do nothing; end if;
  delete from public.circle_members where circle_id = p_circle and user_id = p_person;
end $$;
create function public.let_back_into_circle(p_circle uuid, p_person uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform public.circle_need(p_circle, 'creator', 'moderator'); delete from public.circle_bans where circle_id = p_circle and user_id = p_person; end $$;

create function public.block_person(p_person uuid, p_on boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.circle_signed_in(); called text;
begin
  if not p_on then delete from public.circle_blocks where user_id = me and blocked = p_person; return; end if;
  -- Only someone they share a Circle with, so that an id from elsewhere tells nothing.
  select t.name into called from public.circle_members t join public.circle_members m on m.circle_id = t.circle_id and m.user_id = me where t.user_id = p_person limit 1;
  if called is null then perform public.circle_fail('gone'); end if;
  insert into public.circle_blocks (user_id, blocked, name) values (me, p_person, called) on conflict do nothing;
  delete from public.circle_notices where user_id = me and actor = p_person;
end $$;

-- What moderators look after. Members who may invite see their own invitations only.
create function public.circle_desk(p_circle uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare lead boolean;
begin
  perform public.circle_need(p_circle);
  lead := public.circle_role(p_circle) <> 'member';
  return jsonb_build_object(
    'invites', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'code', i.code, 'email', i.email, 'by', i.invited_by, 'uses', i.uses, 'maxUses', i.max_uses, 'expires', i.expires_at) order by i.created_at desc), '[]')
      from public.circle_invites i where i.circle_id = p_circle and i.expires_at > now() and (i.max_uses is null or i.uses < i.max_uses) and (lead or i.invited_by = auth.uid())),
    'requests', (select coalesce(jsonb_agg(jsonb_build_object('id', r.user_id, 'name', r.name, 'note', r.note, 'at', r.created_at) order by r.created_at), '[]') from public.circle_requests r where lead and r.circle_id = p_circle and r.declined_at is null),
    'removed', (select coalesce(jsonb_agg(jsonb_build_object('id', b.user_id, 'name', b.name) order by b.created_at desc), '[]') from public.circle_bans b where lead and b.circle_id = p_circle),
    -- Without who sent it, and never to the person it is about.
    'reports', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'kind', r.kind, 'target', r.target, 'person', m.name, 'words', r.words, 'reason', r.reason, 'note', r.note, 'at', r.created_at) order by r.created_at), '[]')
      from public.circle_reports r left join public.circle_members m on m.circle_id = r.circle_id and m.user_id = r.person
      where lead and r.circle_id = p_circle and r.closed_at is null and r.kind <> 'circle' and r.person is distinct from auth.uid()));
end $$;

-- Challenges and shared goals -------------------------------------------------

create function public.circle_may_change(p_challenge uuid) returns public.circle_challenges language plpgsql stable set search_path = '' as $$
declare c public.circle_challenges;
begin
  select * into c from public.circle_challenges where id = p_challenge;
  perform public.circle_need(c.circle_id);
  if c.created_by is distinct from auth.uid() then perform public.circle_need(c.circle_id, 'creator', 'moderator'); end if;
  return c;
end $$;
create function public.save_challenge(p_circle uuid, p_challenge uuid, p_details jsonb, p_today date) returns uuid language plpgsql security definer set search_path = '' as $$
declare d public.circle_challenges; c public.circle_challenges; g public.circles; made uuid;
begin
  perform public.circle_day(p_today);
  perform public.circle_need(p_circle);
  select * into g from public.circles where id = p_circle;
  d := jsonb_populate_record(null::public.circle_challenges, p_details - 'id' - 'circle_id' - 'created_by' - 'created_at' - 'closed_at');
  d.title := trim(d.title); d.description := coalesce(trim(d.description), ''); d.unit := coalesce(trim(d.unit), '');
  if d.kind = 'together' then d.frequency := null; end if;
  if d.frequency is distinct from 'weekly' then d.times := null; end if;
  if d.frequency is distinct from 'custom' then d.weekdays := null; end if;
  if d.ends_on < p_today or d.ends_on > g.ends_on or g.ends_on < p_today then perform public.circle_fail('wrong-date'); end if;
  if p_challenge is null then
    if public.circle_role(p_circle) = 'member' and not g.members_challenge then perform public.circle_need(p_circle, 'creator', 'moderator'); end if;
    if d.starts_on not between p_today and p_today + 366 then perform public.circle_fail('wrong-date'); end if;
    if (select count(*) from public.circle_challenges x where x.circle_id = p_circle and x.closed_at is null and (x.ends_on is null or x.ends_on >= p_today)) >= 20 then perform public.circle_fail('too-many-challenges'); end if;
    insert into public.circle_challenges (circle_id, created_by, kind, title, description, category, frequency, times, weekdays, target, unit, starts_on, ends_on, late_join)
      values (p_circle, auth.uid(), d.kind, d.title, d.description, d.category, d.frequency, d.times, d.weekdays, coalesce(d.target, 1), d.unit, d.starts_on, d.ends_on, coalesce(d.late_join, true)) returning id into made;
    -- Whoever suggests it takes part, and can leave it again.
    insert into public.circle_participants (challenge_id, circle_id, user_id, visibility) select made, p_circle, m.user_id, m.visibility from public.circle_members m where m.circle_id = p_circle and m.user_id = auth.uid();
    insert into public.circle_posts (circle_id, author, kind, challenge_id) values (p_circle, auth.uid(), 'challenge', made);
    perform public.circle_notify(p_circle, (select array_agg(user_id) from public.circle_members where circle_id = p_circle), 'challenges', d.kind, 'challenge:' || made, null, made);
    return made;
  end if;
  c := public.circle_may_change(p_challenge);
  if c.circle_id <> p_circle or c.closed_at is not null or c.ends_on < p_today then perform public.circle_fail('gone'); end if;
  if d.ends_on is distinct from c.ends_on and d.ends_on < c.starts_on then perform public.circle_fail('wrong-date'); end if;
  update public.circle_challenges set title = d.title, description = d.description, category = d.category, ends_on = d.ends_on, late_join = coalesce(d.late_join, late_join),
    target = case when kind = 'together' then d.target else target end where id = p_challenge;
  -- Once someone has checked in, what they checked in to stays the same.
  if not exists (select from public.circle_checkins where challenge_id = p_challenge) then
    update public.circle_challenges set frequency = case when kind = 'each' then d.frequency end, times = d.times, weekdays = d.weekdays, target = d.target, unit = d.unit, starts_on = d.starts_on where id = p_challenge;
  end if;
  return p_challenge;
end $$;
-- Finishes it early and keeps what was recorded.
create function public.close_challenge(p_challenge uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform public.circle_may_change(p_challenge); update public.circle_challenges set closed_at = now() where id = p_challenge and closed_at is null; end $$;
-- Takes it away with everyone's check-ins, so a member can only do that while nobody else has any.
create function public.delete_challenge(p_challenge uuid) returns void language plpgsql security definer set search_path = '' as $$
declare c public.circle_challenges := public.circle_may_change(p_challenge);
begin
  if exists (select from public.circle_checkins where challenge_id = p_challenge and user_id <> auth.uid()) then perform public.circle_need(c.circle_id, 'creator', 'moderator'); end if;
  delete from public.circle_challenges where id = p_challenge;
end $$;

create function public.join_challenge(p_challenge uuid, p_visibility text, p_today date) returns void language plpgsql security definer set search_path = '' as $$
declare c public.circle_challenges;
begin
  perform public.circle_day(p_today);
  select * into c from public.circle_challenges where id = p_challenge;
  perform public.circle_need(c.circle_id);
  -- Someone who takes part already can always change how much they share.
  if not exists (select from public.circle_participants where challenge_id = p_challenge and user_id = auth.uid()) then
    if c.closed_at is not null or c.ends_on < p_today then perform public.circle_fail('gone'); end if;
    if c.kind = 'each' and not c.late_join and c.starts_on < p_today then perform public.circle_fail('too-late'); end if;
  end if;
  insert into public.circle_participants (challenge_id, circle_id, user_id, visibility) values (p_challenge, c.circle_id, auth.uid(), p_visibility)
    on conflict (challenge_id, user_id) do update set visibility = excluded.visibility;
end $$;
create function public.leave_challenge(p_challenge uuid) returns void language sql security definer set search_path = '' as $$
  delete from public.circle_participants where challenge_id = p_challenge and user_id = auth.uid();
$$;

-- A shared goal says when half of it and all of it is done. Counted from what was shared only.
create function public.circle_mark_goal(p_challenge uuid) returns void language plpgsql set search_path = '' as $$
declare c public.circle_challenges; done bigint; step smallint; made uuid;
begin
  select * into c from public.circle_challenges where id = p_challenge and kind = 'together';
  if c.id is null then return; end if;
  select coalesce(sum(shared), 0) into done from public.circle_shared(p_challenge);
  delete from public.circle_posts where challenge_id = p_challenge and kind = 'milestone' and author is null and done * 100 < c.target::bigint * milestone;
  foreach step in array array[100, 50]::smallint[] loop
    if done * 100 >= c.target::bigint * step and not exists (select from public.circle_posts where challenge_id = p_challenge and kind = 'milestone' and author is null and milestone >= step) then
      insert into public.circle_posts (circle_id, kind, challenge_id, milestone) values (c.circle_id, 'milestone', p_challenge, step) returning id into made;
      perform public.circle_notify(c.circle_id, (select array_agg(user_id) from public.circle_members where circle_id = c.circle_id), 'milestones', step::text, 'milestone:' || p_challenge || ':' || step, made, p_challenge);
    end if;
  end loop;
end $$;

-- Records one day. What the Circle sees of it depends on "visibility", and the reflection stays private.
create function public.check_in(p_challenge uuid, p_date date, p_today date, p_amount integer, p_visibility text, p_reflection text default '', p_message text default '') returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c public.circle_challenges; k uuid; post uuid; fresh boolean;
begin
  perform public.circle_day(p_today);
  select * into c from public.circle_challenges where id = p_challenge;
  perform public.circle_need(c.circle_id);
  if c.closed_at is not null or exists (select from public.circles where id = c.circle_id and ends_on < p_date) then perform public.circle_fail('gone'); end if;
  if p_date not between greatest(c.starts_on, p_today - 7) and least(c.ends_on, p_today) or (c.frequency = 'custom' and extract(dow from p_date) <> all (c.weekdays)) then perform public.circle_fail('wrong-date'); end if;
  if c.kind = 'together' then
    insert into public.circle_participants (challenge_id, circle_id, user_id, visibility) values (p_challenge, c.circle_id, me, p_visibility) on conflict do nothing;
  elsif not exists (select from public.circle_participants where challenge_id = p_challenge and user_id = me) then perform public.circle_fail('not-taking-part');
  end if;
  insert into public.circle_checkins (challenge_id, user_id, date, amount, met, visibility, reflection)
    values (p_challenge, me, p_date, p_amount, case when c.kind = 'each' then p_amount >= c.target else p_amount > 0 end, p_visibility, trim(coalesce(p_reflection, '')))
    on conflict (challenge_id, user_id, date) do update set amount = excluded.amount, met = excluded.met, visibility = excluded.visibility, reflection = excluded.reflection, updated_at = now()
    returning id into k;
  if p_visibility = 'private' then delete from public.circle_posts where checkin_id = k;
  else
    fresh := not exists (select from public.circle_posts where checkin_id = k);
    insert into public.circle_posts (circle_id, author, kind, body, challenge_id, checkin_id) values (c.circle_id, me, 'checkin', left(trim(coalesce(p_message, '')), 500), case when p_visibility = 'circle' then p_challenge end, k)
      on conflict (checkin_id) do update set body = excluded.body, challenge_id = excluded.challenge_id returning id into post;
    if fresh then perform public.circle_notify(c.circle_id, (select array_agg(user_id) from public.circle_members where circle_id = c.circle_id), 'checkins', 'checkin', 'checkins:' || c.circle_id || ':' || p_today); end if;
  end if;
  perform public.circle_mark_goal(p_challenge);
end $$;
create function public.undo_check_in(p_challenge uuid, p_date date) returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.circle_checkins where challenge_id = p_challenge and user_id = auth.uid() and date = p_date;
  if found then perform public.circle_mark_goal(p_challenge); end if;
end $$;

-- One Circle, with this person's own check-ins and only what others chose to share.
create function public.circle_view(p_circle uuid, p_today date) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  perform public.circle_need(p_circle);
  p_today := public.circle_near_day(p_today);
  return (select public.circle_card(g.id) || jsonb_build_object(
    'listed', g.listed, 'approval', g.approval, 'membersInvite', g.members_invite, 'membersChallenge', g.members_challenge,
    'me', (select jsonb_build_object('id', me, 'role', m.role, 'name', m.name, 'visibility', m.visibility, 'muted', m.muted) from public.circle_members m where m.circle_id = g.id and m.user_id = me),
    'members', (select jsonb_agg(jsonb_build_object('id', m.user_id, 'name', m.name, 'role', m.role, 'since', m.joined_at::date, 'blocked', exists (select from public.circle_blocks b where b.user_id = me and b.blocked = m.user_id))
        order by array_position(array['creator', 'moderator', 'member'], m.role), lower(m.name), m.user_id) from public.circle_members m where m.circle_id = g.id),
    -- People the Circle heard from this week. Counted from posts, so a private check-in does not show here.
    'active', (select count(distinct x.author) from (select author from public.circle_posts where circle_id = g.id and created_at > now() - interval '7 days'
        union all select author from public.circle_comments where circle_id = g.id and created_at > now() - interval '7 days') x),
    'waiting', case when public.circle_role(g.id) = 'member' then 0 else (select count(*) from public.circle_requests r where r.circle_id = g.id and r.declined_at is null)
      + (select count(*) from public.circle_reports r where r.circle_id = g.id and r.closed_at is null and r.kind <> 'circle' and r.person is distinct from me) end,
    'challenges', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'kind', c.kind, 'title', c.title, 'description', c.description, 'category', c.category, 'frequency', c.frequency, 'times', c.times, 'weekdays', c.weekdays, 'target', c.target, 'unit', c.unit,
        'startsOn', c.starts_on, 'endsOn', c.ends_on, 'lateJoin', c.late_join, 'closed', c.closed_at is not null, 'by', c.created_by,
        'shared', (select coalesce(sum(s.shared), 0) from public.circle_shared(c.id) s),
        'outOf', case when c.kind = 'together' then c.target else public.circle_planned(c.id) * (select count(*) from public.circle_participants p where p.challenge_id = c.id and p.visibility = 'circle') end,
        'people', (select coalesce(jsonb_agg(jsonb_build_object('id', p.user_id, 'shared', coalesce(s.shared, 0)) order by p.joined_at), '[]') from public.circle_participants p left join public.circle_shared(c.id) s on s.user_id = p.user_id
          -- In a shared goal nobody joins, so taking part is known only once something was shared.
          where p.challenge_id = c.id and not public.circle_apart(me, p.user_id) and (c.kind = 'each' or p.user_id = me or s.shared > 0)),
        'mine', (select p.visibility from public.circle_participants p where p.challenge_id = c.id and p.user_id = me),
        'days', (select coalesce(jsonb_agg(jsonb_build_object('date', k.date, 'amount', k.amount, 'met', k.met, 'visibility', k.visibility, 'reflection', k.reflection,
            'message', coalesce((select o.body from public.circle_posts o where o.checkin_id = k.id), '')) order by k.date), '[]') from public.circle_checkins k where k.challenge_id = c.id and k.user_id = me)
      ) order by c.starts_on, c.created_at), '[]')
      from (select * from public.circle_challenges x where x.circle_id = g.id order by x.created_at desc limit 60) c))
    from public.circles g where g.id = p_circle);
end $$;

-- Words ----------------------------------------------------------------------

create function public.circle_feed(p_circle uuid, p_before timestamptz default null, p_kinds text[] default null, p_challenge uuid default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  perform public.circle_need(p_circle);
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'id', p.id, 'kind', p.kind, 'by', p.author, 'body', p.body, 'at', p.created_at, 'person', p.person, 'milestone', p.milestone,
      'challenge', (select jsonb_build_object('id', c.id, 'title', c.title, 'kind', c.kind, 'target', c.target, 'unit', c.unit) from public.circle_challenges c where c.id = p.challenge_id),
      'met', (select k.met from public.circle_checkins k where k.id = p.checkin_id),
      -- A general check-in has no challenge here, and then no amount either.
      'amount', case when p.challenge_id is not null then (select k.amount from public.circle_checkins k where k.id = p.checkin_id) end,
      'reactions', (select coalesce(jsonb_agg(jsonb_build_object('by', r.user_id, 'emoji', r.emoji) order by r.created_at), '[]') from public.circle_reactions r where r.post_id = p.id and not public.circle_apart(me, r.user_id)),
      'comments', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'by', o.author, 'body', o.body, 'at', o.created_at) order by o.created_at), '[]') from public.circle_comments o where o.post_id = p.id and not public.circle_apart(me, o.author))
    ) order by p.created_at desc, p.id), '[]')
    from (select * from public.circle_posts x where x.circle_id = p_circle and (p_before is null or x.created_at < p_before) and (p_kinds is null or x.kind = any (p_kinds)) and (p_challenge is null or x.challenge_id = p_challenge)
        and (x.author is null or not public.circle_apart(me, x.author)) and (x.person is null or not public.circle_apart(me, x.person))
      order by x.created_at desc, x.id limit 20) p);
end $$;

create function public.post_to_circle(p_circle uuid, p_kind text, p_body text, p_challenge uuid default null, p_person uuid default null) returns uuid language plpgsql security definer set search_path = '' as $$
declare made uuid; words text := trim(coalesce(p_body, ''));
begin
  perform public.circle_need(p_circle);
  if p_kind = 'announcement' then perform public.circle_need(p_circle, 'creator', 'moderator'); end if;
  if p_kind not in ('announcement', 'reflection', 'discussion', 'encouragement') or words = '' or (p_kind = 'encouragement') <> (p_person is not null) then perform public.circle_fail('empty'); end if;
  if p_challenge is not null and not exists (select from public.circle_challenges where id = p_challenge and circle_id = p_circle) then perform public.circle_fail('gone'); end if;
  if p_person is not null and (p_person = auth.uid() or public.circle_apart(auth.uid(), p_person) or not exists (select from public.circle_members where circle_id = p_circle and user_id = p_person)) then perform public.circle_fail('gone'); end if;
  if (select count(*) from public.circle_posts where circle_id = p_circle and author = auth.uid() and kind <> 'checkin' and created_at > now() - interval '1 day') >= 50 then perform public.circle_fail('slow-down'); end if;
  insert into public.circle_posts (circle_id, author, kind, body, challenge_id, person) values (p_circle, auth.uid(), p_kind, words, p_challenge, p_person) returning id into made;
  if p_kind = 'announcement' then perform public.circle_notify(p_circle, (select array_agg(user_id) from public.circle_members where circle_id = p_circle), 'announcements', 'announcement', 'post:' || made, made);
  elsif p_person is not null then perform public.circle_notify(p_circle, array[p_person], 'encouragement', 'encouraged', 'post:' || made, made); end if;
  return made;
end $$;

-- A post in a Circle of this person, from someone they have not blocked.
create function public.circle_open_post(p_post uuid) returns public.circle_posts language plpgsql stable set search_path = '' as $$
declare p public.circle_posts;
begin
  select * into p from public.circle_posts where id = p_post;
  perform public.circle_need(p.circle_id);
  if public.circle_apart(auth.uid(), p.author) then perform public.circle_fail('gone'); end if;
  return p;
end $$;
create function public.comment_in_circle(p_post uuid, p_body text) returns uuid language plpgsql security definer set search_path = '' as $$
declare p public.circle_posts := public.circle_open_post(p_post); made uuid;
begin
  if trim(coalesce(p_body, '')) = '' then perform public.circle_fail('empty'); end if;
  if (select count(*) from public.circle_comments where circle_id = p.circle_id and author = auth.uid() and created_at > now() - interval '1 day') >= 200 then perform public.circle_fail('slow-down'); end if;
  insert into public.circle_comments (post_id, circle_id, author, body) values (p_post, p.circle_id, auth.uid(), trim(p_body)) returning id into made;
  if p.author is not null then perform public.circle_notify(p.circle_id, array[p.author], 'encouragement', 'comment', 'comments:' || p_post, p_post); end if;
  return made;
end $$;
create function public.react_in_circle(p_post uuid, p_emoji text, p_on boolean) returns void language plpgsql security definer set search_path = '' as $$
declare p public.circle_posts := public.circle_open_post(p_post);
begin
  if not p_on then delete from public.circle_reactions where post_id = p_post and user_id = auth.uid() and emoji = p_emoji; return; end if;
  insert into public.circle_reactions (post_id, circle_id, user_id, emoji) values (p_post, p.circle_id, auth.uid(), p_emoji) on conflict do nothing;
  if found and p.author is not null then perform public.circle_notify(p.circle_id, array[p.author], 'encouragement', 'reaction', 'reactions:' || p_post, p_post); end if;
end $$;
-- Their own, or anyone's for a moderator. A shared check-in that goes from the feed becomes private.
create function public.delete_circle_post(p_post uuid) returns void language plpgsql security definer set search_path = '' as $$
declare p public.circle_posts;
begin
  select * into p from public.circle_posts where id = p_post;
  perform public.circle_need(p.circle_id);
  if p.author is distinct from auth.uid() then perform public.circle_need(p.circle_id, 'creator', 'moderator'); end if;
  update public.circle_checkins set visibility = 'private' where id = p.checkin_id;
  delete from public.circle_posts where id = p_post;
  if p.challenge_id is not null and p.checkin_id is not null then perform public.circle_mark_goal(p.challenge_id); end if;
end $$;
create function public.delete_circle_comment(p_comment uuid) returns void language plpgsql security definer set search_path = '' as $$
declare o public.circle_comments;
begin
  select * into o from public.circle_comments where id = p_comment;
  perform public.circle_need(o.circle_id);
  if o.author <> auth.uid() then perform public.circle_need(o.circle_id, 'creator', 'moderator'); end if;
  delete from public.circle_comments where id = p_comment;
end $$;

-- A milestone is private until the person shares it, and only one that they reached.
create function public.share_milestone(p_challenge uuid, p_count integer) returns void language plpgsql security definer set search_path = '' as $$
declare c public.circle_challenges;
begin
  select * into c from public.circle_challenges where id = p_challenge;
  perform public.circle_need(c.circle_id);
  if p_count not in (1, 7, 14, 30, 60, 100) or (select count(*) from public.circle_checkins where challenge_id = p_challenge and user_id = auth.uid() and met) < p_count then perform public.circle_fail('gone'); end if;
  insert into public.circle_posts (circle_id, author, kind, challenge_id, milestone) values (c.circle_id, auth.uid(), 'milestone', p_challenge, p_count) on conflict do nothing;
end $$;

-- Reports, notifications and leaving everything --------------------------------

-- False means that there were ten today already.
create function public.report_in_circle(p_circle uuid, p_kind text, p_target uuid, p_reason text, p_note text default '') returns boolean language plpgsql security definer set search_path = '' as $$
declare who uuid; said text := '';
begin
  perform public.circle_signed_in();
  -- A Circle that anyone can find can also be reported from outside.
  if public.circle_role(p_circle) is null and not (p_kind = 'circle' and exists (select from public.circles where id = p_circle and listed)) then perform public.circle_need(p_circle); end if;
  if (select count(*) from public.circle_reports where reporter = auth.uid() and created_at > now() - interval '1 day') >= 10 then return false; end if;
  case p_kind
    when 'post' then select author, body into who, said from public.circle_posts where id = p_target and circle_id = p_circle;
    when 'comment' then select author, body into who, said from public.circle_comments where id = p_target and circle_id = p_circle;
    when 'member' then select user_id, name into who, said from public.circle_members where user_id = p_target and circle_id = p_circle;
    else select m.user_id, c.name || E'\n' || c.description into who, said from public.circles c join public.circle_members m on m.circle_id = c.id and m.role = 'creator' where c.id = p_circle;
  end case;
  if who is null then perform public.circle_fail('gone'); end if;
  insert into public.circle_reports (circle_id, reporter, person, kind, target, words, reason, note) values (p_circle, auth.uid(), who, p_kind, p_target, said, p_reason, trim(coalesce(p_note, '')));
  return true;
end $$;
create function public.close_circle_report(p_report uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r public.circle_reports;
begin
  select * into r from public.circle_reports where id = p_report;
  perform public.circle_need(r.circle_id, 'creator', 'moderator');
  if r.person = auth.uid() or r.kind = 'circle' then perform public.circle_fail('gone'); end if;
  update public.circle_reports set closed_at = now() where id = p_report;
end $$;

create function public.circle_news() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := public.circle_signed_in();
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'kind', n.kind, 'what', n.what, 'circle', n.circle_id, 'circleName', c.name, 'who', coalesce(m.name, r.name), 'others', n.others,
      'challenge', h.title, 'at', n.created_at, 'read', n.read_at is not null) order by n.created_at desc), '[]')
    from (select * from public.circle_notices where user_id = me order by created_at desc limit 50) n
    join public.circles c on c.id = n.circle_id left join public.circle_members m on m.circle_id = n.circle_id and m.user_id = n.actor
    left join public.circle_requests r on r.circle_id = n.circle_id and r.user_id = n.actor left join public.circle_challenges h on h.id = n.challenge_id);
end $$;
create function public.read_circle_news() returns void language sql security definer set search_path = '' as $$
  update public.circle_notices set read_at = now() where user_id = auth.uid() and read_at is null;
$$;
create function public.set_circle_news(p_muted text[]) returns void language sql security definer set search_path = '' as $$
  insert into public.circle_prefs (user_id, muted) select auth.uid(), p_muted where auth.uid() is not null on conflict (user_id) do update set muted = excluded.muted;
$$;
create function public.my_blocked_people() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', blocked, 'name', name) order by created_at desc), '[]') from public.circle_blocks where user_id = auth.uid();
$$;
-- For "Erase my data" in Settings. Deleting the account does the same by itself.
create function public.erase_my_circles() returns void language sql security definer set search_path = '' as $$
  delete from public.circle_members where user_id = auth.uid();
  delete from public.circle_requests where user_id = auth.uid();
  delete from public.circle_blocks where user_id = auth.uid();
  delete from public.circle_notices where user_id = auth.uid();
  delete from public.circle_prefs where user_id = auth.uid();
$$;

-- Who may call what ------------------------------------------------------------

do $$
declare
  f regprocedure;
  -- Everything else that was made here is a helper, and closed to everyone.
  open text[] := array['save_circle', 'delete_circle', 'leave_circle', 'set_my_circle', 'circles_home', 'find_circles', 'create_circle_link', 'invite_to_circle', 'withdraw_circle_invite', 'open_circle_code', 'join_circle',
    'answer_circle_invitation', 'ask_to_join_circle', 'withdraw_circle_request', 'answer_circle_request', 'set_circle_role', 'remove_circle_member', 'let_back_into_circle', 'block_person', 'circle_desk', 'save_challenge',
    'close_challenge', 'delete_challenge', 'join_challenge', 'leave_challenge', 'check_in', 'undo_check_in', 'circle_view', 'circle_feed', 'post_to_circle', 'comment_in_circle', 'react_in_circle', 'delete_circle_post',
    'delete_circle_comment', 'share_milestone', 'report_in_circle', 'close_circle_report', 'circle_news', 'read_circle_news', 'set_circle_news', 'my_blocked_people', 'erase_my_circles'];
begin
  for f in select p.oid from pg_proc p where p.pronamespace = 'public'::regnamespace and (p.proname = any (open) or p.proname like 'circle\_%') loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
  end loop;
  for f in select p.oid from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = any (open) loop
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
