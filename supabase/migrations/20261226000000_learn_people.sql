-- The people of Deeper Understanding: what a reader keeps, who may review and publish, questions
-- to the assistant, and reports of mistakes. Run it after 20261225000000_learn.sql. See README.md.

-- What someone saved and how far they read. Theirs alone.
create table public.learn_reading (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  topic text not null check (topic ~ '^[a-z0-9-]{1,80}$'),
  saved boolean not null default false,
  level text not null default 'simple' check (level in ('simple', 'detailed', 'classical')),
  part text check (part ~ '^[a-z]{1,20}$'),
  finished boolean not null default false,
  at timestamptz not null default now(),
  primary key (user_id, topic)
);
alter table public.learn_reading enable row level security;
create policy "Users manage only their own rows" on public.learn_reading for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.learn_reading from anon, authenticated;
grant select, insert, update, delete on public.learn_reading to authenticated;

-- Who may do what. Only the owner adds people, in the SQL Editor. A reviewer's name and
-- qualifications are shown on every article they approve, so they are never typed by themselves.
create table public.learn_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (name <> ''), credentials text not null default '',
  roles text[] not null check (cardinality(roles) > 0 and roles <@ array['editor', 'reviewer', 'tester']),
  check (not 'reviewer' = any (roles) or credentials <> '')
);
-- How many questions an account asked today. Not what was asked.
create table public.learn_questions (user_id uuid primary key references auth.users (id) on delete cascade, day date not null, asked smallint not null);
create table public.learn_reports (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  topic text not null check (topic ~ '^[a-z0-9-]{1,80}$'), note text not null check (length(note) <= 1000),
  -- Only for a report on an answer: what the person chose to send with it.
  question text check (length(question) <= 600), answer text check (length(answer) <= 8000),
  check (answer is not null or note <> ''),
  created_at timestamptz not null default now(), closed_at timestamptz
);
create index on public.learn_reports (user_id, created_at);
alter table public.learn_members enable row level security;
alter table public.learn_questions enable row level security;
alter table public.learn_reports enable row level security;
revoke all on public.learn_members, public.learn_questions, public.learn_reports from anon, authenticated;

create function public.my_learn_roles() returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce((select roles from public.learn_members where user_id = auth.uid()), '{}');
$$;
create function public.learn_need(variadic wanted text[]) returns void language plpgsql stable set search_path = '' as $$
begin
  if not public.my_learn_roles() && wanted then raise exception 'this needs the role %', array_to_string(wanted, ' or ') using errcode = 'insufficient_privilege'; end if;
end $$;

-- Reading. The words that people search for are now listed too, and a review that was taken back is not shown.
create or replace function public.published_topics() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('slug', t.slug, 'title', v.body -> 'title', 'question', v.body -> 'question', 'summary', v.body -> 'summary', 'category', v.body -> 'category', 'terms', coalesce(v.body -> 'terms', '[]'), 'format', v.body -> 'format') order by t.published_at desc, t.slug), '[]')
  from public.learn_topics t join public.learn_versions v on v.topic = t.slug and v.number = t.published;
$$;
-- One version with everything it cites, in the shape of Article in src/lib/learn/types.ts.
create function public.learn_article(topic text, number smallint) returns jsonb language sql stable set search_path = '' as $$
  with shown as (
    select v.topic, v.number, v.body from public.learn_versions v where v.topic = $1 and v.number = $2
  ), passages as (
    select p.* from shown join public.learn_citations c using (topic, number) join public.learn_passages p on p.id = c.passage
  ), works as (
    select * from public.learn_works where id in (select work from passages)
  ), scholars as (
    select * from public.learn_scholars where id in (select author from works)
      or id in (select x #>> '{}' from shown, jsonb_path_query(body, 'strict $.**.scholar') x)
  )
  select jsonb_build_object(
    'topic', body,
    'passages', (select coalesce(jsonb_object_agg(id, to_jsonb(p)), '{}') from passages p),
    'works', (select coalesce(jsonb_object_agg(id, to_jsonb(w)), '{}') from works w),
    'scholars', (select coalesce(jsonb_object_agg(id, to_jsonb(s)), '{}') from scholars s),
    'related', (select coalesce(jsonb_agg(r), '[]') from jsonb_array_elements(public.published_topics()) r where body -> 'related' ? (r ->> 'slug')),
    'review', (select case when r.decision = 'approve' then jsonb_build_object('reviewer', r.reviewer, 'credentials', r.credentials, 'on', r.reviewed_at::date) end
      from public.learn_reviews r where r.topic = shown.topic and r.number = shown.number order by r.id desc limit 1))
  from shown;
$$;
create or replace function public.published_article(slug text) returns jsonb language sql stable security definer set search_path = '' as $$
  select public.learn_article(t.slug, t.published) from public.learn_topics t where t.slug = $1 and t.published is not null;
$$;

-- Reviewing. Always the newest version, so that nobody approves words that were already replaced.
create function public.review_list() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.learn_need('editor', 'reviewer');
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'slug', v.topic, 'title', v.body -> 'title', 'format', v.body -> 'format', 'number', v.number, 'published', t.published,
      'decision', r.decision, 'note', r.note, 'reviewer', r.reviewer,
      'cited', (select count(*) from public.learn_citations c where c.topic = v.topic and c.number = v.number),
      'checked', (select count(*) from public.learn_citations c join public.learn_passages p on p.id = c.passage where c.topic = v.topic and c.number = v.number and p.checked is not null)) order by v.topic), '[]')
    from public.learn_topics t
    join lateral (select * from public.learn_versions v where v.topic = t.slug order by v.number desc limit 1) v on true
    left join lateral (select * from public.learn_reviews r where r.topic = v.topic and r.number = v.number order by r.id desc limit 1) r on true);
end $$;
create function public.review_article(topic text, number smallint) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.learn_need('editor', 'reviewer');
  return public.learn_article($1, $2);
end $$;
-- The reviewer compared these exact words with a copy. Without a copy it takes the mark away again.
create function public.mark_checked(passage text, against text, arabic text, translation text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.learn_need('reviewer');
  if $2 = '' and exists (select from public.learn_citations c join public.learn_topics t on t.slug = c.topic and t.published = c.number join public.learn_reviews r on r.topic = c.topic and r.number = c.number where c.passage = $1) then
    raise exception 'an article on the site rests on this passage; return the article first' using errcode = 'check_violation';
  end if;
  update public.learn_passages p
    set checked = case when $2 <> '' then jsonb_build_object('by', (select name from public.learn_members where user_id = auth.uid()), 'on', current_date, 'against', left($2, 300)) end
    where p.id = $1 and p.arabic = $3 and p.translation is not distinct from $4;
  if not found then raise exception 'these words have changed since they were opened' using errcode = 'check_violation'; end if;
end $$;
create function public.review_version(topic text, number smallint, decision text, note text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.learn_need('reviewer');
  if $2 is distinct from (select max(v.number) from public.learn_versions v where v.topic = $1) then raise exception 'there is a newer version' using errcode = 'check_violation'; end if;
  if $3 = 'return' and trim($4) = '' then raise exception 'say what has to change' using errcode = 'check_violation'; end if;
  if $3 = 'approve' and exists (select from public.learn_citations c join public.learn_passages p on p.id = c.passage where c.topic = $1 and c.number = $2 and p.checked is null) then
    raise exception 'some passages have not been compared with the source' using errcode = 'check_violation';
  end if;
  insert into public.learn_reviews (topic, number, reviewer, credentials, decision, note)
    select $1, $2, m.name, m.credentials, $3, left($4, 4000) from public.learn_members m where m.user_id = auth.uid();
  -- Without its approval an article does not stay on the site.
  if $3 = 'return' then update public.learn_topics t set published = null, published_at = null where t.slug = $1 and t.published = $2; end if;
end $$;

-- Why a version is not a page of sources only, or null when it is one. Such a page holds verses and
-- hadith in published translations and nothing of our own, on a subject where they can stand
-- without an explanation. src/lib/learn/check.ts has the same rules.
create function public.learn_not_only_sources(topic text, number smallint) returns text language sql stable set search_path = '' as $$
  select case
    when v.body ->> 'format' is distinct from 'sources' then 'it explains'
    when v.body ->> 'category' is distinct from 'character' then 'its subject needs an explanation'
    when coalesce(v.body -> 'answer', 'null') <> 'null' or exists (select from jsonb_array_elements(v.body -> 'sections') s, jsonb_array_elements(s -> 'blocks') b where b ->> 'type' is distinct from 'quote' or b ? 'excerpt')
      then 'it holds more than whole passages'
    when not exists (select from public.learn_citations c where c.topic = $1 and c.number = $2) then 'it is empty'
    when exists (select from public.learn_citations c join public.learn_passages p on p.id = c.passage join public.learn_works w on w.id = p.work where c.topic = $1 and c.number = $2 and (
      w.kind not in ('quran', 'hadith') or p.translation is null or p.translator like 'NIYYAH%' or (w.kind = 'hadith' and p.gradings = '[]')
      or exists (select from jsonb_array_elements(p.gradings) g where g ->> 'grade' !~* '^(sahih|hasan)\M')))
      then 'a passage is not a verse or a sound hadith in a published translation'
  end from public.learn_versions v where v.topic = $1 and v.number = $2;
$$;
-- The only way an article becomes public. What explains needs a review and compared passages. A page
-- of sources needs neither, and tells its readers so, but a reviewer can still turn it down.
create or replace function public.publish_article(topic text, number smallint) returns void language plpgsql set search_path = '' as $$
declare missing text; decision text; sources boolean;
begin
  select r.decision into decision from public.learn_reviews r where r.topic = $1 and r.number = $2 order by r.id desc limit 1;
  sources := decision is null and exists (select from public.learn_versions v where v.topic = $1 and v.number = $2) and public.learn_not_only_sources($1, $2) is null;
  if decision is distinct from 'approve' and not sources then
    raise exception 'version % of % has no approving review', $2, $1 using errcode = 'check_violation';
  end if;
  select string_agg(p.id, ', ') into missing from public.learn_citations c join public.learn_passages p on p.id = c.passage join public.learn_works w on w.id = p.work
    where c.topic = $1 and c.number = $2 and ((p.checked is null and not sources) or w.rights not in ('cleared', 'quote'));
  if missing is not null then raise exception 'not yet checked, or not allowed to be shown: %', missing using errcode = 'check_violation'; end if;
  update public.learn_topics t set published = $2, published_at = now() where t.slug = $1;
end $$;
-- What is on the site keeps its words too, also when nobody reviewed it.
create or replace function public.learn_keep_cited() returns trigger language plpgsql set search_path = '' as $$
begin
  if to_jsonb(new) - 'checked' is distinct from to_jsonb(old) - 'checked' and (
    exists (select from public.learn_citations c join public.learn_reviews r using (topic, number) where c.passage = old.id)
    or exists (select from public.learn_citations c join public.learn_topics t on t.slug = c.topic and t.published = c.number where c.passage = old.id)) then
    raise exception 'passage % is cited by an article that was reviewed or is on the site; store the corrected words as a new passage', old.id using errcode = 'check_violation';
  end if;
  return new;
end $$;

-- Publishing by an editor. publish_article decides what can be, whoever asks.
create function public.release_article(topic text, number smallint) returns void language plpgsql security definer set search_path = '' as $$
begin perform public.learn_need('editor'); perform public.publish_article($1, $2); end $$;
create function public.take_down_article(topic text) returns void language plpgsql security definer set search_path = '' as $$
begin perform public.learn_need('editor', 'reviewer'); perform public.withdraw_article($1); end $$;

-- Adds what is new in the content files, and a new version of each article that changed. Never publishes.
create function public.learn_put(bundle jsonb) returns integer language plpgsql set search_path = '' as $$
declare article jsonb; added integer := 0; latest record;
begin
  insert into public.learn_scholars select * from jsonb_populate_recordset(null::public.learn_scholars, bundle -> 'scholars')
    on conflict (id) do update set name = excluded.name, arabic = excluded.arabic, died_ah = excluded.died_ah, died_ce = excluded.died_ce, school = excluded.school;
  insert into public.learn_works select * from jsonb_populate_recordset(null::public.learn_works, bundle -> 'works')
    on conflict (id) do update set title = excluded.title, arabic = excluded.arabic, kind = excluded.kind, author = excluded.author, edition = excluded.edition, url = excluded.url, licence = excluded.licence, rights = excluded.rights;
  insert into public.learn_passages as p select * from jsonb_populate_recordset(null::public.learn_passages, bundle -> 'passages')
    on conflict (id) do update set work = excluded.work, ref = excluded.ref, label = excluded.label, url = excluded.url, arabic = excluded.arabic, translation = excluded.translation, translator = excluded.translator, gradings = excluded.gradings,
      -- A comparison holds for as long as nothing about the passage changes.
      checked = case when to_jsonb(p) - 'checked' = to_jsonb(excluded) - 'checked' then coalesce(p.checked, excluded.checked) else excluded.checked end;
  for article in select * from jsonb_array_elements(bundle -> 'topics') loop
    insert into public.learn_topics (slug) values (article ->> 'slug') on conflict do nothing;
    select v.number, v.body into latest from public.learn_versions v where v.topic = article ->> 'slug' order by v.number desc limit 1;
    if latest.body is distinct from article then
      insert into public.learn_versions (topic, number, body) values (article ->> 'slug', coalesce(latest.number, 0) + 1, article);
      added := added + 1;
    end if;
  end loop;
  return added;
end $$;
-- The same for an editor, who cannot say that a passage was checked.
create function public.load_articles(bundle jsonb) returns integer language plpgsql security definer set search_path = '' as $$
begin
  perform public.learn_need('editor');
  return public.learn_put(jsonb_set($1, '{passages}', (select coalesce(jsonb_agg(p - 'checked'), '[]') from jsonb_array_elements($1 -> 'passages') p)));
end $$;

-- Counts one more question for today (UTC): ten for an account, two hundred for everyone together,
-- because each one costs money. False means that no more can be asked.
create function public.claim_question() returns boolean language sql security definer set search_path = '' as $$
  with today as (select (now() at time zone 'utc')::date as day),
  total as (select coalesce(sum(q.asked), 0) as asked from public.learn_questions q join today using (day))
  , mine as (
    insert into public.learn_questions as q (user_id, day, asked)
    select auth.uid(), day, 1 from today, total where auth.uid() is not null and total.asked < 200
    on conflict (user_id) do update set day = excluded.day, asked = case when q.day = excluded.day then q.asked + 1 else 1 end
      where q.day <> excluded.day or q.asked < 10
    returning 1
  ) select exists (select from mine);
$$;

-- Ten a day for an account. False means that there were more.
create function public.report_learn(topic text, note text, question text default null, answer text default null) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sign in first' using errcode = 'insufficient_privilege'; end if;
  if (select count(*) from public.learn_reports r where r.user_id = auth.uid() and r.created_at > now() - interval '1 day') >= 10 then return false; end if;
  insert into public.learn_reports (user_id, topic, note, question, answer) values (auth.uid(), $1, trim($2), $3, $4);
  return true;
end $$;
-- Without who sent them.
create function public.open_reports() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.learn_need('editor', 'reviewer');
  return (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'topic', r.topic, 'note', r.note, 'question', r.question, 'answer', r.answer, 'on', r.created_at::date) order by r.id), '[]')
    from (select * from public.learn_reports where closed_at is null order by id limit 100) r);
end $$;
create function public.close_report(id bigint) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.learn_need('editor', 'reviewer');
  update public.learn_reports r set closed_at = now() where r.id = $1 and r.closed_at is null;
end $$;

revoke execute on function public.my_learn_roles(), public.learn_need(text[]), public.learn_not_only_sources(text, smallint), public.learn_article(text, smallint), public.review_list(), public.review_article(text, smallint),
  public.mark_checked(text, text, text, text), public.review_version(text, smallint, text, text), public.release_article(text, smallint), public.take_down_article(text),
  public.learn_put(jsonb), public.load_articles(jsonb), public.claim_question(), public.report_learn(text, text, text, text), public.open_reports(), public.close_report(bigint) from public, anon, authenticated;
grant execute on function public.my_learn_roles(), public.review_list(), public.review_article(text, smallint), public.mark_checked(text, text, text, text), public.review_version(text, smallint, text, text),
  public.release_article(text, smallint), public.take_down_article(text), public.load_articles(jsonb), public.claim_question(), public.report_learn(text, text, text, text), public.open_reports(), public.close_report(bigint) to authenticated;
