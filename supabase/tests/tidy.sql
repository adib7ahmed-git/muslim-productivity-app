-- Proves that the daily tidy-up deletes what the privacy policy says it does, and nothing else.
reset role;
create temp table was as select (select count(*) from public.circle_invites) as invites, (select count(*) from public.circle_notices) as notices, (select count(*) from public.circle_reports) as reports, (select count(*) from public.learn_reports) as learn;
insert into auth.users values ('00000000-0000-0000-0000-0000000003aa', 'tidy@circle.test', now());
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000003aa', false);
create temp table mine as select public.save_circle(null, '{"name": "Tidy", "purpose": "general", "cover": "stone"}', 'Tidy') as circle;
insert into public.circle_invites (circle_id, invited_by, email, expires_at)
  select circle, '00000000-0000-0000-0000-0000000003aa', e, now() + d from mine, (values ('gone@tidy.test', interval '-1 minute'), ('open@tidy.test', interval '1 day')) v (e, d);
insert into public.circle_notices (user_id, circle_id, kind, what, key, created_at)
  select '00000000-0000-0000-0000-0000000003aa', circle, 'deadlines', 'ends', k, now() - d from mine, (values ('tidy-old', interval '61 days'), ('tidy-new', interval '59 days')) v (k, d);
insert into public.circle_reports (kind, target, reason, words, closed_at)
  select 'post', gen_random_uuid(), 'other', w, c from (values ('tidy-old', now() - interval '13 months'), ('tidy-new', now() - interval '11 months'), ('tidy-open', null)) v (w, c);
insert into public.learn_reports (user_id, topic, note, closed_at)
  select '00000000-0000-0000-0000-0000000003aa', 'light', w, c from (values ('tidy-old', now() - interval '13 months'), ('tidy-new', now() - interval '11 months'), ('tidy-open', null)) v (w, c);

select public.tidy_up();
do $$ begin
  if (select array_agg(email) from public.circle_invites where email like '%@tidy.test') is distinct from '{open@tidy.test}' then raise exception 'FAILED: only an expired invitation goes'; end if;
  if exists (select from public.circle_invites where expires_at < now()) then raise exception 'FAILED: every expired invitation goes'; end if;
  if (select array_agg(key) from public.circle_notices where key like 'tidy-%') is distinct from '{tidy-new}' then raise exception 'FAILED: only an old notification goes'; end if;
  if (select array_agg(words order by words) from public.circle_reports where words like 'tidy-%') is distinct from '{tidy-new,tidy-open}' then raise exception 'FAILED: a report goes 12 months after it was closed, and never while it is open'; end if;
  if (select array_agg(note order by note) from public.learn_reports where note like 'tidy-%') is distinct from '{tidy-new,tidy-open}' then raise exception 'FAILED: the same for a report in Learn'; end if;
  if (select count(*) from public.circle_reports) <> (select reports + 2 from was) or (select count(*) from public.learn_reports) <> (select learn + 2 from was) then raise exception 'FAILED: other reports stay'; end if;
end $$;
do $$ begin
  set local role authenticated;
  perform public.tidy_up();
  raise exception 'FAILED: nobody can call it from the app';
exception when insufficient_privilege then null;
end $$;
