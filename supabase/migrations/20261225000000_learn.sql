-- Deeper Understanding: a library of sources, and articles that rest on it.
--
-- Nobody can read or change these tables through the app. Visitors only ever get what the two
-- functions at the end return, which is published articles and what those cite.
-- Content comes from the files in content/learn (npm run learn:sql). See README.md.

create table public.learn_scholars (
  id text primary key, name text not null, arabic text not null,
  died_ah smallint not null, died_ce smallint not null,
  school text check (school in ('hanafi', 'maliki', 'shafii', 'hanbali'))
);
create table public.learn_works (
  id text primary key, title text not null, arabic text not null,
  kind text not null check (kind in ('quran', 'hadith', 'classical', 'study')),
  author text references public.learn_scholars (id), check (author is not null or kind = 'quran'),
  edition text not null, url text not null check (url like 'https://%'),
  licence text not null, rights text not null check (rights in ('cleared', 'quote', 'link', 'unknown'))
);
create table public.learn_passages (
  id text primary key, work text not null references public.learn_works (id),
  ref text not null, label text not null, url text not null check (url like 'https://%'),
  arabic text not null check (arabic <> ''), translation text, translator text, check (translation is null or translator is not null),
  gradings jsonb not null default '[]',
  -- Who compared these words with the source, when, and with which copy.
  checked jsonb check (checked is null or (checked ->> 'by' <> '' and checked ->> 'on' <> '' and checked ->> 'against' <> ''))
);
create table public.learn_topics (slug text primary key, published smallint, published_at timestamptz);
-- Every change to an article is a new version. The old ones stay.
create table public.learn_versions (
  topic text not null references public.learn_topics (slug), number smallint not null,
  body jsonb not null, created_at timestamptz not null default now(), primary key (topic, number)
);
alter table public.learn_topics add foreign key (slug, published) references public.learn_versions (topic, number);
create table public.learn_citations (
  topic text not null, number smallint not null, passage text not null references public.learn_passages (id),
  primary key (topic, number, passage), foreign key (topic, number) references public.learn_versions (topic, number)
);
create index on public.learn_citations (passage);
create table public.learn_reviews (
  id bigint generated always as identity primary key, topic text not null, number smallint not null,
  reviewer text not null check (reviewer <> ''), credentials text not null check (credentials <> ''),
  decision text not null check (decision in ('approve', 'return')), note text not null default '', reviewed_at timestamptz not null default now(),
  foreign key (topic, number) references public.learn_versions (topic, number)
);

alter table public.learn_scholars enable row level security;
alter table public.learn_works enable row level security;
alter table public.learn_passages enable row level security;
alter table public.learn_topics enable row level security;
alter table public.learn_versions enable row level security;
alter table public.learn_citations enable row level security;
alter table public.learn_reviews enable row level security;
revoke all on public.learn_scholars, public.learn_works, public.learn_passages, public.learn_topics, public.learn_versions, public.learn_citations, public.learn_reviews from anon, authenticated;

-- Records what a version cites, and refuses it when a quotation is not in the passage it names.
create function public.learn_read_version() returns trigger language plpgsql set search_path = '' as $$
declare q jsonb; p public.learn_passages;
begin
  if new.body ->> 'slug' is distinct from new.topic then raise exception 'the body belongs to another topic' using errcode = 'check_violation'; end if;
  insert into public.learn_citations (topic, number, passage)
    select new.topic, new.number, m[1] from regexp_matches(new.body::text, '\[\[([a-z0-9-]+)\]\]', 'g') m
    union select new.topic, new.number, x #>> '{}' from jsonb_path_query(new.body, 'strict $.**.passage') x;
  for q in select x from jsonb_path_query(new.body, 'strict $.** ? (exists (@.excerpt))') x loop
    select * into p from public.learn_passages where id = q ->> 'passage';
    if strpos(normalize(p.arabic), normalize(q #>> '{excerpt,arabic}')) = 0 or coalesce(strpos(normalize(p.translation), normalize(q #>> '{excerpt,translation}')), 0) = 0 then
      raise exception 'a quotation differs from passage %', p.id using errcode = 'check_violation';
    end if;
  end loop;
  return null;
end $$;
create trigger learn_read_version after insert on public.learn_versions for each row execute function public.learn_read_version();

create function public.learn_keep() returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'this is kept as it was; add a new one instead' using errcode = 'check_violation'; end $$;
create trigger learn_keep before update or delete on public.learn_versions for each row execute function public.learn_keep();
create trigger learn_keep before update or delete on public.learn_reviews for each row execute function public.learn_keep();
create trigger learn_keep before update or delete on public.learn_citations for each row execute function public.learn_keep();

-- What a reviewer has read cannot change underneath their approval. Only `checked` still can.
create function public.learn_keep_cited() returns trigger language plpgsql set search_path = '' as $$
begin
  if to_jsonb(new) - 'checked' is distinct from to_jsonb(old) - 'checked'
    and exists (select from public.learn_citations c join public.learn_reviews r using (topic, number) where c.passage = old.id) then
    raise exception 'passage % is cited by a reviewed article; store the corrected words as a new passage', old.id using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger learn_keep_cited before update on public.learn_passages for each row execute function public.learn_keep_cited();

-- The only way an article becomes public.
create function public.publish_article(topic text, number smallint) returns void language plpgsql set search_path = '' as $$
declare missing text;
begin
  if (select r.decision from public.learn_reviews r where r.topic = $1 and r.number = $2 order by r.id desc limit 1) is distinct from 'approve' then
    raise exception 'version % of % has no approving review', $2, $1 using errcode = 'check_violation';
  end if;
  select string_agg(p.id, ', ') into missing from public.learn_citations c join public.learn_passages p on p.id = c.passage join public.learn_works w on w.id = p.work
    where c.topic = $1 and c.number = $2 and (p.checked is null or w.rights not in ('cleared', 'quote'));
  if missing is not null then raise exception 'not yet checked, or not allowed to be shown: %', missing using errcode = 'check_violation'; end if;
  update public.learn_topics t set published = $2, published_at = now() where t.slug = $1;
end $$;
create function public.withdraw_article(topic text) returns void language sql set search_path = '' as $$
  update public.learn_topics set published = null, published_at = null where slug = $1;
$$;

create function public.published_topics() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('slug', t.slug, 'title', v.body -> 'title', 'question', v.body -> 'question', 'summary', v.body -> 'summary', 'category', v.body -> 'category') order by t.published_at desc, t.slug), '[]')
  from public.learn_topics t join public.learn_versions v on v.topic = t.slug and v.number = t.published;
$$;
-- The same shape as Article in src/lib/learn/types.ts.
create function public.published_article(slug text) returns jsonb language sql stable security definer set search_path = '' as $$
  with shown as (
    select v.topic, v.number, v.body from public.learn_topics t join public.learn_versions v on v.topic = t.slug and v.number = t.published where t.slug = $1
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
    'review', (select jsonb_build_object('reviewer', r.reviewer, 'credentials', r.credentials, 'on', r.reviewed_at::date)
      from public.learn_reviews r where r.topic = shown.topic and r.number = shown.number order by r.id desc limit 1))
  from shown;
$$;

-- Reading what is published is for everyone. Publishing is only for the owner, in the SQL Editor.
revoke execute on function public.publish_article(text, smallint), public.withdraw_article(text), public.published_topics(), public.published_article(text),
  public.learn_read_version(), public.learn_keep(), public.learn_keep_cited() from public, anon, authenticated;
grant execute on function public.published_topics(), public.published_article(text) to anon, authenticated;
