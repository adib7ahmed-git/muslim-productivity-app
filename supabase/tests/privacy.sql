-- Proves that accounts are separate. Any failed check stops the run with an error.
\set A '''00000000-0000-0000-0000-00000000000a'''
\set B '''00000000-0000-0000-0000-00000000000b'''

create function pg_temp.check_that(ok boolean, what text) returns void language plpgsql as $$
begin
  if ok is not true then raise exception 'FAILED: %', what; end if;
  raise notice 'ok: %', what;
end $$;
-- Runs a statement that must be refused.
create function pg_temp.refused(statement text, what text) returns void language plpgsql as $$
begin
  begin
    execute statement;
  exception when insufficient_privilege or foreign_key_violation or check_violation or unique_violation then
    raise notice 'ok: % (%)', what, sqlstate;
    return;
  end;
  raise exception 'FAILED: %', what;
end $$;

select pg_temp.check_that(
  (select count(*) = 17 and bool_and(relrowsecurity) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'),
  'all 17 tables have Row Level Security');

insert into auth.users values (:A), (:B);
select pg_temp.check_that((select count(*) = 2 from public.profiles), 'signing up creates a profile');

set role authenticated;
select set_config('request.jwt.claim.sub', :A, false);
update public.profiles set display_name = 'A';
insert into public.days (date, intention, exempt) values ('2027-02-08', 'Be patient', true);
insert into public.prayer_logs (date, prayer) values ('2027-02-08', 'fajr');
insert into public.habits (id, kind, key, name, weekdays, since) values ('10000000-0000-0000-0000-000000000000', 'sunnah', 'witr', 'Witr', '{1,4}', '2027-02-08');
insert into public.habit_logs (habit_id, date, amount, target) values ('10000000-0000-0000-0000-000000000000', '2027-02-08', 4, 4);
insert into public.goals (title, planned_date) values ('Call home', '2027-02-08');
insert into public.aims (title, target) values ('Read 12 books', 12);
insert into public.fasts (date, status) values ('2027-02-08', 'intended');
insert into public.ramadan_seasons (hijri_year, start_date) values (1448, '2027-02-08');
select pg_temp.check_that((select count(*) = 1 from public.goals), 'a user sees their own rows');
select pg_temp.refused($$insert into public.habits (kind, key, name, since) values ('sunnah', 'witr', 'Witr', '2027-02-08')$$, 'a suggested practice is held once');
select pg_temp.refused($$insert into public.habits (kind, name, since, weekdays) values ('personal', 'x', '2027-02-08', '{7}')$$, 'weekdays run from 0 to 6');
select pg_temp.refused($$insert into public.prayer_logs (date, prayer) values ('2027-02-08', 'brunch')$$, 'unknown prayers are refused');

select pg_temp.check_that((select array_agg(public.claim_note()) = '{t,t,t,f,f}' from generate_series(1, 5)), 'an account can claim three notes a day');
select pg_temp.refused('select * from public.note_claims', 'nobody can read the count of notes');
select pg_temp.refused('delete from public.note_claims', 'nobody can reset their count of notes');

select set_config('request.jwt.claim.sub', :B, false);
select pg_temp.check_that(public.claim_note(), 'the count is separate for each account');
select pg_temp.check_that(
  (select count(*) = 0 from (
    select user_id from public.days union all select user_id from public.prayer_logs union all select user_id from public.habits
    union all select user_id from public.habit_logs union all select user_id from public.goals union all select user_id from public.aims union all select user_id from public.fasts
    union all select user_id from public.ramadan_seasons union all select user_id from public.profiles where user_id = :A) x),
  'another user sees none of them, in any table');
with changed as (update public.goals set title = 'x' returning 1) select pg_temp.check_that((select count(*) = 0 from changed), 'another user cannot change them');
with gone as (delete from public.prayer_logs returning 1) select pg_temp.check_that((select count(*) = 0 from gone), 'another user cannot delete them');
select pg_temp.refused($$insert into public.goals (user_id, title, planned_date) values ('00000000-0000-0000-0000-00000000000a', 'x', '2027-02-08')$$, 'nobody can write as someone else');
select pg_temp.refused($$insert into public.habit_logs (habit_id, date, amount, target) values ('10000000-0000-0000-0000-000000000000', '2027-02-09', 1, 1)$$, 'nobody can log to another user''s habit');

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select pg_temp.refused('select * from public.' || t, 'signed-out visitors cannot read ' || t)
from unnest(array['profiles', 'days', 'prayer_logs', 'habits', 'habit_logs', 'goals', 'aims', 'fasts', 'ramadan_seasons']) t;
select pg_temp.refused('select public.claim_note()', 'signed-out visitors cannot claim notes');
select pg_temp.refused('select public.delete_my_account()', 'signed-out visitors cannot delete accounts');

set role authenticated;
select set_config('request.jwt.claim.sub', :A, false);
select public.delete_my_account();
reset role;
select pg_temp.check_that((select count(*) = 1 and min(id::text) = :B from auth.users), 'deleting an account removes only that account');
select pg_temp.check_that(
  (select count(*) = 0 from (select user_id from public.profiles where user_id = :A union all select user_id from public.goals
    union all select user_id from public.habit_logs union all select user_id from public.days) x),
  'and everything it stored');

-- Deeper Understanding: a wrong quotation is refused, and nothing is public before its review.
insert into public.learn_scholars values ('one', 'One', 'واحد', 100, 718, null);
insert into public.learn_works values ('book', 'A book', 'كتاب', 'classical', 'one', 'First', 'https://example.org', 'Public', 'quote'), ('linked', 'Another', 'آخر', 'classical', 'one', 'First', 'https://example.org', 'Not known', 'unknown');
insert into public.learn_passages (id, work, ref, label, url, arabic, translation, translator) values
  ('p-one', 'book', 'Page 1', 'One, 1', 'https://example.org/1', 'العلم نور', 'Knowledge is light.', 'Test'), ('p-two', 'linked', 'Page 2', 'One, 2', 'https://example.org/2', 'نور', null, null);
insert into public.learn_topics (slug) values ('light'), ('dark');
create function pg_temp.body(arabic text, extra text) returns jsonb language sql as $$
  select jsonb_build_object('slug', 'light', 'title', 'Light', 'question', '?', 'summary', '.', 'category', 'creed', 'related', '[]'::jsonb, 'answer', jsonb_build_object('text', 'x ' || extra),
    'sections', jsonb_build_array(jsonb_build_object('blocks', jsonb_build_array(jsonb_build_object('type', 'quote', 'passage', 'p-one', 'excerpt', jsonb_build_object('arabic', arabic, 'translation', 'Knowledge'))))))
$$;
select pg_temp.refused($$insert into public.learn_versions values ('light', 1, pg_temp.body('العلم نار', ''))$$, 'a quotation with a changed word is refused');
select pg_temp.refused($$insert into public.learn_versions values ('light', 1, pg_temp.body('العلم', '[[p-none]]'))$$, 'a reference to nothing is refused');
select pg_temp.refused($$insert into public.learn_versions values ('dark', 1, pg_temp.body('العلم', ''))$$, 'an article is stored under its own name');
insert into public.learn_versions values ('light', 1, pg_temp.body('العلم', '[[p-one]]')), ('light', 2, pg_temp.body('العلم', '[[p-two]]'));
select pg_temp.check_that((select count(*) = 3 from public.learn_citations), 'what an article cites is recorded');
select pg_temp.refused($$select public.publish_article('light', 1::smallint)$$, 'an article without a review cannot be published');
insert into public.learn_reviews (topic, number, reviewer, credentials, decision) values ('light', 1, 'R', 'Teacher', 'approve'), ('light', 2, 'R', 'Teacher', 'approve');
select pg_temp.refused($$select public.publish_article('light', 1::smallint)$$, 'nor with a passage that nobody has checked');
select pg_temp.refused($$update public.learn_passages set arabic = 'x' where id = 'p-one'$$, 'a passage that was reviewed cannot change');
select pg_temp.refused($$update public.learn_versions set body = '{}'$$, 'an article that was stored cannot change');
select pg_temp.refused($$update public.learn_reviews set decision = 'return'$$, 'a review cannot change');
update public.learn_passages set checked = '{"by": "R", "on": "2027-01-01", "against": "First"}';
select pg_temp.refused($$select public.publish_article('light', 2::smallint)$$, 'nor with words that may not be shown');

set role anon;
select pg_temp.check_that(public.published_topics() = '[]' and public.published_article('light') is null, 'a draft is not visible');
select pg_temp.refused('select * from public.' || t, 'visitors cannot read ' || t)
from unnest(array['learn_scholars', 'learn_works', 'learn_passages', 'learn_topics', 'learn_versions', 'learn_citations', 'learn_reviews']) t;
select pg_temp.refused($$select public.publish_article('light', 1::smallint)$$, 'visitors cannot publish');
set role authenticated;
select pg_temp.refused($$select public.publish_article('light', 1::smallint)$$, 'people with an account cannot publish');
select pg_temp.refused($$insert into public.learn_reviews (topic, number, reviewer, credentials, decision) values ('light', 1, 'x', 'x', 'approve')$$, 'or write a review');
reset role;

select public.publish_article('light', 1::smallint);
set role anon;
select pg_temp.check_that(public.published_topics() #>> '{0,slug}' = 'light', 'a published article is listed');
select pg_temp.check_that(a #>> '{passages,p-one,arabic}' = 'العلم نور' and not a -> 'passages' ? 'p-two' and a #>> '{works,book,title}' = 'A book' and a #>> '{scholars,one,name}' = 'One' and a #>> '{review,reviewer}' = 'R',
  'with its own sources and reviewer') from public.published_article('light') a;
reset role;
select public.withdraw_article('light');
select pg_temp.check_that(public.published_topics() = '[]', 'and can be withdrawn');
